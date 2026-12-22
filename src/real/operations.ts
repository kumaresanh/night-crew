import { copyFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { guardedTests } from '../tools/integrity.js';
import { git } from '../tools/git.js';
import { log } from '../tools/logger.js';
import { relativeCheck } from './checks.js';
import { reviewPatch, type Check, type Outcome } from '../tools/proof.js';
import type { Packet, Run, Summary } from '../types.js';
import { remember } from '../workflow/memory.js';
import { proveExisting, refreshPending, reviewStep } from './review.js';
import { qualityGate, type Issue, type Gate } from './cloud.js';
import { command, targetTests } from './commands.js';
import { LocalSonarJsSource } from './local.js';
import { baselineEvidence, deadline, install, load, record, remaining, type Plan } from './prepare.js';
import { pace, waitUntil } from './schedule.js';
import { setting } from './target.js';
import { tirion, type Attempt } from './tirion.js';
import { assertOwned, checkout, digest, publishLocal, scope, scratch } from './worktree.js';
import { morning } from './report.js';

export type Evidence = Outcome & { issue: Issue; branch?: string; commit?: string; attempts?: Attempt[];
  gate?: Gate; ruleProof?: string; hash?: string };

// Reproduce and run the proposed file in a second, verifier-owned checkout. No Fixer artifacts or dependencies cross over.
export function verifyTarget(dir: string, run: Run, issue: Issue): Evidence {
  const target = run.target!;
  const root = scratch(run.id, `edit-${issue.id}`);
  assertOwned(target, root);
  const file = issue.file;
  let hash: string | undefined;
  let clean: Issue[] = [];
  let testRoot = '';
  const outcome = reviewPatch({ root, base: target.revision, file, budget: target.diffBudget,
    allowed: target.allowedFiles, before: baselineEvidence(dir), scope: () => scope(target, root, file),
    tests() {
      hash = digest(root, file);
      testRoot = checkout(target, run.id, `proof-${issue.id}-${crypto.randomUUID()}`);
      install(dir, testRoot, run, issue.id);
      clean = new LocalSonarJsSource(testRoot).scan(file, issue.rule);
      copyFileSync(join(root, file), join(testRoot, file));
      if (digest(testRoot, file) !== hash) throw new Error('Unstable patch');
      return guardedTests(testRoot, () => targetTests(testRoot, target, remaining(run)));
    },
    commands() {
      const before = load<Check[]>(dir, 'baseline-checks.json');
      return Object.entries(target.checks).map(([key, argv]) => relativeCheck(before.find(c => c.name === key),
        command(testRoot, key, argv, remaining(run)), file));
    },
    scan() {
      if (digest(testRoot, file) !== hash || digest(root, file) !== hash) throw new Error('Source changed during checks');
      return { before: clean, after: new LocalSonarJsSource(testRoot).scan(file, issue.rule), original: issue };
    },
  });
  const rescan = outcome.checks?.find(c => c.name === 'Rule rescan');
  return { ...outcome, issue, hash, ruleProof: rescan?.ok ? 'local SonarJS' : 'not proven' };
}

async function finalize(dir: string, run: Run, item: Evidence) {
  const { issue } = item;
  const target = run.target!;
  if (item.status !== 'accepted') return proveExisting(dir, run, item);
  const root = scratch(run.id, `edit-${issue.id}`);
  try {
    item.commit = publishLocal(target, root, issue, item.reason, item.hash!, dir);
  } catch (error) {
    item.status = 'needs-human';
    item.reason = `Local publication requires review: ${String(error)}`;
    return;
  }
  item.branch = `night-crew/${issue.id}`;
  if (target.cloud) return;
  try {
    item.gate = await qualityGate(target.project, setting('SONAR_TOKEN'), { branch: item.branch });
  } catch (error) {
    item.gate = { status: 'gate not checked', raw: String(error) };
  }
}

function next(run: Run, p: Packet, plan: Plan): Packet {
  const issue = plan.decisions.filter(d => d.chosen)[p.completed.length]?.issue;
  const limit = p.completed.some(s => s.reason === 'model limit reached');
  const stop = plan.stop ?? (limit ? 'model limit reached' : undefined);
  if (stop || !issue) return { ...p, phase: 'report', stop };
  if (Date.now() >= deadline(run)) return { ...p, phase: 'report', stop: 'Night time limit reached' };
  if (p.completed.filter(s => s.status === 'accepted').length >= run.limits.maxFixes) return { ...p, phase: 'report', stop: 'Fix limit reached' };
  return { ...p, phase: 'baseline', issue: issue.id };
}

async function operate(dir: string, run: Run, p: Packet, issue: Issue, beat?: () => Promise<void>): Promise<Packet | Evidence> {
  const target = run.target!;
  const key = `edit-${issue.id}`;
  if (p.phase === 'push' || p.phase === 'gate') return reviewStep(dir, run, p);
  if (p.failure) throw new Error(p.failure);
  if (p.phase === 'worktree' && run.pacing) {
    const { anchor, slots, offset } = run.pacing;
    const index = offset + p.completed.length;
    const { due, intervalMs } = pace(anchor, deadline(run), slots, index);
    const queueDir = join(dir, '..', '..');
    log(queueDir, 'pacing', { issue: issue.id, index, slots, intervalMs, due, waitMs: Math.max(0, due - Date.now()) });
    await waitUntil(due, async () => {
      log(queueDir, 'heartbeat', { waitingFor: issue.id, due });
      await refreshPending(dir, run, p.completed);
      await beat?.();
    });
  }
  remaining(run);
  if (p.phase === 'baseline') {
    if (!baselineEvidence(dir).ok) return { issue, status: 'needs-human', reason: 'Baseline failed' };
    return { ...p, phase: 'worktree' };
  }
  if ((p.phase === 'worktree' || p.phase === 'fix') && git(target.path, 'branch', '--list', `night-crew/${issue.id}`)) {
    return { issue, status: 'needs-human', reason: 'Branch appeared after planning' };
  }
  if (p.phase === 'worktree') {
    const root = checkout(target, run.id, key);
    if (git(root, 'status', '--porcelain', '--ignored')) throw new Error('Unexpected worktree contents');
    return { ...p, phase: 'fix' };
  }
  if (p.phase === 'fix') {
    const root = checkout(target, run.id, key);
    const attempts = await tirion(dir, root, issue, run.limits.maxRetries, deadline(run));
    record(dir, `evidence/${issue.id}-attempts.json`, attempts);
    const last = attempts.at(-1)!;
    if (last.reason !== 'done') return { issue, attempts, status: 'failed', reason: last.reason,
      diff: git(root, 'diff', '--no-ext-diff', '--no-textconv', target.revision) };
    return { ...p, phase: 'verify', session: last.session };
  }
  const proof = `evidence/${issue.id}-proof.json`;
  if (existsSync(join(dir, proof))) return load<Evidence>(dir, proof);
  const item = verifyTarget(dir, run, issue);
  record(dir, proof, item);
  return item;
}

export async function performTarget(dir: string, run: Run, p: Packet, beat?: () => Promise<void>): Promise<Packet> {
  const plan = load<Plan>(dir, 'plan.json');
  if (p.phase === 'plan') return next(run, p, plan);
  if (p.phase === 'report') { morning(dir, run, p, plan); return p; }
  const issue = plan.decisions.find(d => d.chosen && d.issue.id === p.issue)!.issue;
  let result: Evidence | Packet;
  try {
    result = await operate(dir, run, p, issue, beat);
    if ('phase' in result) return result;
    if (p.phase === 'verify') await finalize(dir, run, result);
    if (p.phase === 'verify' && result.status === 'accepted' && run.target!.cloud && !result.gate) {
      record(dir, `evidence/${issue.id}-verified.json`, result);
      return { ...p, phase: 'push' };
    }
  } catch (error) {
    if (p.phase === 'worktree') return { ...p, phase: 'fix', failure: String(error) };
    result = { issue, status: 'failed', reason: `${p.phase}: ${String(error)}` };
  }
  const attempts = `evidence/${issue.id}-attempts.json`;
  if (existsSync(join(dir, attempts))) result.attempts = load(dir, attempts);
  record(dir, `evidence/${issue.id}.json`, result);
  const summary: Summary = { id: issue.id, gate: result.gate?.status, branch: result.branch ?? '', status: result.status, reason: result.reason };
  log(dir, 'verdict', summary);
  await remember(dir, summary, false);
  const completed = [...p.completed, summary];
  return { base: p.base, completed, phase: completed.length === run.limits.maxIssues ? 'report' : 'plan' };
}
