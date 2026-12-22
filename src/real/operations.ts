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
import { integrate, type Integration } from './integration.js';
import { challenge } from './canary.js';
import { feedback } from './repair.js';
import { morning } from './report.js';

export type Evidence = Outcome & { issue: Issue; repaired?: boolean; branch?: string; commit?: string; attempts?: Attempt[];
  integration?: Integration; gate?: Gate; ruleProof?: string; hash?: string };

// Reproduce and run the proposed file in a second, verifier-owned checkout. No Fixer artifacts or dependencies cross over.
export function verifyTarget(dir: string, run: Run, issue: Issue, key = `edit-${issue.id}`): Evidence {
  const target = run.target!;
  const root = scratch(run.id, key);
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
  return { ...outcome, issue, hash, ruleProof: rescan?.ok ? rescan.detail : 'not proven' };
}

async function finalize(dir: string, run: Run, item: Evidence) {
  const { issue } = item;
  const target = run.target!;
  if (item.status !== 'accepted') return proveExisting(dir, run, item);
  const root = scratch(run.id, `${item.repaired ? 'repair' : 'edit'}-${issue.id}`);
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

function planFile(dir: string, id: string) {
  return load<Evidence>(dir, `evidence/${id}.json`).issue.file;
}

function retry(dir: string, run: Run, issue: Issue) {
  const path = `evidence/${issue.id}-attempts.json`;
  const first = existsSync(join(dir, path)) ? load<Attempt[]>(dir, path) : [];
  const repair = feedback(load(dir, `evidence/${issue.id}-proof.json`), first, run.limits.maxRetries);
  return { first, repair };
}

async function operate(dir: string, run: Run, p: Packet, issue: Issue, fixer: typeof tirion, beat?: () => Promise<void>): Promise<Packet | Evidence> {
  const target = run.target!;
  const repaired = p.phase === 'repair' || p.phase === 'recheck';
  const key = `${repaired ? 'repair' : 'edit'}-${issue.id}`;
  if (p.phase === 'merge') {
    const accepted = load<Evidence>(dir, `evidence/${issue.id}-approved.json`);
    if (accepted.issue.id !== issue.id) throw new Error('Wrong merge candidate');
    await integrate(dir, run, accepted);
    return accepted;
  }
  if (p.phase === 'push' || p.phase === 'gate') return reviewStep(dir, run, p);
  if (p.phase === 'canary' || p.phase === 'probe') {
    try {
      challenge(dir, run, issue, p.phase === 'probe', verifyTarget);
    } catch (error) {
      log(dir, 'canary-error', { issue: issue.id, reason: String(error) });
      return { ...p, phase: p.phase === 'probe' ? 'recheck' : 'verify', failure: 'Canary verification failed' };
    }
    return { ...p, phase: p.phase === 'probe' ? 'recheck' : 'verify' };
  }
  const failed = `evidence/${issue.id}-failed.json`;
  if ((p.phase === 'verify' || p.phase === 'recheck') && existsSync(join(dir, failed))) return load<Evidence>(dir, failed);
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
    if (git(target.path, 'rev-parse', 'HEAD') !== target.revision) throw new Error('Target HEAD moved after planning');
    if (p.completed.some(s => s.status === 'failed' && planFile(dir, s.id) === issue.file)) throw new Error('Previous issue in file did not finish safely');
    if (!baselineEvidence(dir).ok) return { issue, status: 'needs-human', reason: 'Baseline failed' };
    return { ...p, phase: 'worktree' };
  }
  if ((p.phase === 'worktree' || p.phase === 'fix' || p.phase === 'repair') && git(target.path, 'branch', '--list', `night-crew/${issue.id}`)) {
    return { issue, status: 'needs-human', reason: 'Branch appeared after planning' };
  }
  if (p.phase === 'worktree') {
    const root = checkout(target, run.id, key);
    if (git(root, 'status', '--porcelain', '--ignored')) throw new Error('Unexpected worktree contents');
    return { ...p, phase: 'fix' };
  }
  if (p.phase === 'fix' || p.phase === 'repair') {
    const root = checkout(target, run.id, key);
    const { repair } = repaired ? retry(dir, run, issue) : { repair: undefined };
    if (repaired && !repair) throw new Error('Repair not authorized');
    const attempts = await fixer(dir, root, { ...issue, repair }, repaired ? 0 : run.limits.maxRetries, deadline(run));
    record(dir, `evidence/${issue.id}-${repaired ? 'repair-' : ''}attempts.json`, attempts);
    const last = attempts.at(-1)!;
    if (last.reason !== 'done') {
      record(dir, `evidence/${issue.id}-failed.json`, { issue, attempts, status: 'failed', reason: last.reason,
        diff: git(root, 'diff', '--no-ext-diff', '--no-textconv', target.revision) });
    }
    return { ...p, phase: repaired ? 'probe' : 'canary', session: last.session };
  }
  const proof = `evidence/${issue.id}-${repaired ? 'repair-' : ''}proof.json`;
  if (existsSync(join(dir, proof))) return load<Evidence>(dir, proof);
  const item = verifyTarget(dir, run, issue, key);
  if (repaired) item.repaired = true;
  record(dir, proof, item);
  return item;
}

export async function performTarget(dir: string, run: Run, p: Packet, beat?: () => Promise<void>, fixer = tirion): Promise<Packet> {
  const plan = load<Plan>(dir, 'plan.json');
  if (p.phase === 'plan') return next(run, p, plan);
  if (p.phase === 'report') { morning(dir, run, p, plan); return p; }
  const issue = plan.decisions.find(d => d.chosen && d.issue.id === p.issue)!.issue;
  let result: Evidence | Packet;
  try {
    result = await operate(dir, run, p, issue, fixer, beat);
    if ('phase' in result) return result;
    if (p.phase === 'verify' && result.status !== 'failed' && deadline(run) - Date.now() >= 1000 && retry(dir, run, issue).repair) {
      return { ...p, phase: 'repair' };
    }
    const verified = p.phase === 'verify' || p.phase === 'recheck';
    if (verified) await finalize(dir, run, result);
    if (verified && run.target!.cloud && result.status === 'accepted' && result.gate?.status === 'gate passed') {
      record(dir, `evidence/${issue.id}-verified.json`, result);
      return { ...p, phase: 'push' };
    }
    if (p.phase === 'gate' && result.status === 'accepted' && result.gate?.status === 'gate passed') {
      record(dir, `evidence/${issue.id}-approved.json`, result);
      return { ...p, phase: 'merge' };
    }
    if (verified && result.status === 'accepted' && run.target!.cloud && !result.gate) {
      record(dir, `evidence/${issue.id}-verified.json`, result);
      return { ...p, phase: 'push' };
    }
  } catch (error) {
    if (p.phase === 'worktree') return { ...p, phase: 'fix', failure: String(error) };
    result = { issue, status: 'failed', reason: `${p.phase}: ${String(error)}` };
  }
  const attempts = `evidence/${issue.id}-attempts.json`;
  if (existsSync(join(dir, attempts))) result.attempts = load(dir, attempts);
  const second = `evidence/${issue.id}-repair-attempts.json`;
  if (existsSync(join(dir, second))) result.attempts = [...result.attempts ?? [], ...load<Attempt[]>(dir, second)];
  record(dir, `evidence/${issue.id}.json`, result);
  const summary: Summary = { id: issue.id, integrationGate: result.integration?.gate?.status, ...(result.repaired && { repaired: true }), gate: result.gate?.status, branch: result.branch ?? '', status: result.status, reason: result.reason };
  log(dir, 'verdict', summary);
  await remember(dir, summary, false);
  const completed = [...p.completed, summary];
  return { base: p.base, completed, phase: completed.length === run.limits.maxIssues ? 'report' : 'plan' };
}
