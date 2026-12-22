import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runFixer, TemporaryFailure } from '../agents/fixer.js';
import { pickIssue } from '../agents/planner.js';
import { report } from '../agents/reporter.js';
import { baseline, verify, type Outcome } from '../agents/verifier.js';
import { repairDrill, canaryDrill } from '../simulation/drill.js';
import { issueById } from '../simulation/issues.js';
import { branch, prepareTree } from '../tools/git.js';
import { log, save } from '../tools/logger.js';
import type { Packet, Run, Summary } from '../types.js';
import { remember } from './memory.js';

export async function withRetries<T>(dir: string, run: Run, key: string, operation: (remaining: number) => Promise<T>) {
  // A restart during a transient retry must not replenish the retry allowance.
  const budget = join(dir, 'evidence', `${key.replace(':', '-')}-retries.json`);
  const used = existsSync(budget) ? JSON.parse(readFileSync(budget, 'utf8')).retries : 0;
  for (let attempt = used + 1; ; attempt++) {
    const remaining = Date.parse(run.started) + run.limits.nightTimeout - Date.now();
    if (remaining <= 0) throw new Error('Night time limit reached');
    try {
      return await operation(remaining);
    } catch (error) {
      const transient = error instanceof TemporaryFailure || ['EBUSY', 'ETIMEDOUT', 'EAGAIN'].includes((error as NodeJS.ErrnoException).code ?? '');
      if (!transient || attempt > run.limits.maxRetries) throw error;
      save(budget, JSON.stringify({ retries: attempt }));
      log(dir, 'retry', { key, attempt, reason: String(error) });
    }
  }
}

async function finish(dir: string, run: Run, packet: Packet, outcome: Outcome): Promise<Packet> {
  const issue = issueById(packet.issue!);
  const summary: Summary = { id: issue.id, branch: branch(issue), status: outcome.status, reason: outcome.reason };
  const evidence = { simulation: true, ...summary, title: issue.title, base: packet.base,
    worktree: `worktrees/${issue.id}`, session: packet.session, action: packet.action,
    before: packet.before, after: outcome.after, diff: outcome.diff, checks: outcome.checks };
  save(join(dir, 'evidence', `${issue.id}.json`), JSON.stringify(evidence, null, 2) + '\n');
  await remember(dir, summary);
  log(dir, 'verdict', summary);
  console.log(`${issue.id} ${summary.status}: ${summary.reason}`);
  const completed = [...packet.completed, summary];
  return { base: packet.base, completed, phase: completed.length >= run.limits.maxIssues ? 'report' : 'plan' };
}

// One invocation per Omega agent tool call. Only the checkpointed packet travels to the next agent.
export async function perform(dir: string, run: Run, p: Packet): Promise<Packet> {
  const { limits } = run;
  if (p.phase === 'plan') {
    const accepted = p.completed.filter(item => item.status === 'accepted').length;
    const issue = pickIssue(p.completed.map(item => item.id), accepted, limits.maxFixes);
    if (!issue) return { ...p, phase: 'report', stop: 'Fix limit reached' };
    if (Date.now() >= Date.parse(run.started) + limits.nightTimeout) {
      return { ...p, phase: 'report', stop: 'Night time limit reached' };
    }
    return { ...p, phase: 'baseline', issue: issue.id };
  }
  if (p.phase === 'report') {
    report(dir, run, p);
    return p;
  }
  const issue = issueById(p.issue!);
  const key = `${issue.id}:${p.phase}`;
  log(dir, 'operation', { key, issue: issue.id, phase: p.phase });
  if (p.failure) return finish(dir, run, p, { status: 'failed', reason: p.failure });
  let result: Outcome | Packet;
  try {
    result = await withRetries<Packet | Outcome>(dir, run, key, async remaining => {
      const testMs = Math.min(limits.testTimeout, remaining);
      switch (p.phase) {
        case 'baseline': {
          const before = baseline(dir, p.base, testMs);
          save(join(dir, 'evidence', `${issue.id}-baseline.json`), JSON.stringify(before, null, 2));
          if (!before.ok) return { status: 'needs-human', reason: 'Baseline tests failed or incomplete' };
          return { ...p, phase: 'worktree', before };
        }
        case 'worktree':
          prepareTree(dir, issue, p.base);
          return { ...p, phase: 'fix' };
        case 'fix': {
          const edit = await runFixer(dir, issue, p.base, Math.min(limits.fixerTimeout, remaining));
          log(dir, 'fixer', { issue: issue.id, ...edit });
          return { ...p, phase: 'canary', ...edit };
        }
        case 'canary':
        case 'probe':
          await canaryDrill(dir, issue, p, testMs);
          return { ...p, phase: p.phase === 'canary' ? 'verify' : 'recheck' };
        case 'repair': {
          const edit = await repairDrill(dir, issue, Math.min(limits.fixerTimeout, remaining));
          return { ...p, phase: 'probe', session: edit.session, action: edit.action };
        }
        case 'recheck': {
          const retry = await repairDrill(dir, issue, testMs);
          return verify(retry.root, issue, retry.base, p.before!, testMs);
        }
        case 'verify': {
          const outcome = verify(dir, issue, p.base, p.before!, testMs);
          if (limits.maxRetries && outcome.checks?.some(c => !c.ok && c.detail.startsWith('behaviour changed for input'))) {
            save(join(dir, 'evidence', `${issue.id}-first.json`), JSON.stringify(outcome));
            return { ...p, phase: 'repair' };
          }
          if (outcome.status !== 'accepted') return outcome;
          save(join(dir, 'evidence', `${issue.id}-proof.json`), JSON.stringify(outcome));
          return { ...p, phase: 'push' };
        }
        case 'push':
        case 'gate':
        case 'merge': {
          // Offline demo only: exercise both recovery boundaries without publishing or claiming a Cloud result.
          const receipt = join(dir, 'evidence', `${issue.id}-${p.phase}.json`);
          if (!existsSync(receipt)) {
            save(receipt, JSON.stringify({ simulation: true, branch: branch(issue), phase: p.phase }));
            log(dir, 'simulation-effect', { issue: issue.id, phase: p.phase });
          }
          if (p.phase === 'push') return { ...p, phase: 'gate' };
          if (p.phase === 'gate') return { ...p, phase: 'merge' };
          return JSON.parse(readFileSync(join(dir, 'evidence', `${issue.id}-proof.json`), 'utf8')) as Outcome;
        }
        default: throw new Error('Unexpected operation');
      }
    });
  } catch (error) {
    const reason = `${p.phase}: ${error instanceof Error ? error.message : String(error)}`;
    if (p.phase === 'worktree') return { ...p, phase: 'fix', failure: reason };
    result = { status: 'failed', reason };
  }
  return 'phase' in result ? result : finish(dir, run, p, result);
}
