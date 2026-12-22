import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { loadLimits } from '../config.js';
import { git } from '../tools/git.js';
import { compareNames } from '../tools/order.js';
import { log } from '../tools/logger.js';
import type { Run, Summary } from '../types.js';
import { restore } from '../workflow/checkpoint.js';
import { night } from '../workflow/night.js';
import { deadline, load, prepareTarget, record, type Plan } from './prepare.js';
import { tally, traps } from './sentinels.js';
import { refreshPending } from './review.js';
import { morning, queueReport } from './report.js';
import { allocate, watch } from './schedule.js';
import { loadTarget, type Target } from './target.js';

export type Batch = { name: string; id: string; revision: string; completed?: Summary[]; stop?: string };
type Round = { batches: Batch[]; pacing?: { anchor: number; slots: number }; allocated?: boolean; finished?: boolean };
export type Queue = Run & { targets: { name: string; target: Target }[]; rounds: Round[]; once: boolean };
export const batchDir = (dir: string, batch: Batch) => join(dir, 'batches', batch.id);

export function startQueue(names: string, smoke: string, once: boolean): Queue {
  const list = names === 'all' ? readdirSync('targets').filter(f => f.endsWith('.json')).sort(compareNames).map(f => f.slice(0, -5)) : names.split(',');
  const targets = list.map(name => ({ name, target: loadTarget(name) }));
  const paths = new Set(targets.map(t => t.target.path.toLowerCase()));
  if (!targets.length || paths.size !== list.length) throw new Error('Expected distinct configured targets');
  return { id: crypto.randomUUID(), started: new Date().toISOString(), limits: loadLimits(true), targets, rounds: [], smoke, once };
}

function spent(queue: Queue) {
  return queue.rounds.flatMap(round => round.batches.flatMap(batch => batch.completed ?? []));
}

function stopReason(queue: Queue) {
  const done = spent(queue);
  if (done.some(s => s.reason === 'model limit reached')) return 'model limit reached';
  if (queue.once && done.length >= queue.limits.maxIssues) return 'Night issue cap';
  if (queue.once && done.filter(s => s.status === 'accepted').length >= queue.limits.maxFixes) return 'Fix limit reached';
  if (Date.now() >= deadline(queue)) return 'Night time limit reached';
}

function child(queue: Queue, batch: Batch): Run {
  const target = queue.targets.find(t => t.name === batch.name)!.target;
  const accepted = spent(queue).filter(s => s.status === 'accepted').length;
  return { id: batch.id, target: { ...target, revision: batch.revision }, started: queue.started, smoke: queue.smoke,
    limits: { ...queue.limits, maxFixes: queue.limits.maxFixes - accepted } };
}

function newRound(queue: Queue): Round {
  // Watch local HEAD, never fetch or execute an unapproved revision. Only a newly pinned
  // config for the same checkout can advance it; command changes require a new night.
  return { batches: queue.targets.map(({ name, target }) => {
    const pin = queue.rounds.length ? loadTarget(name) : target;
    if (resolve(pin.path) !== target.path) throw new Error(`Target path changed: ${name}`);
    return { name, revision: pin.revision, id: crypto.randomUUID() };
  }) };
}

async function scan(dir: string, queue: Queue, round: Round) {
  const entries = [];
  for (const batch of round.batches) {
    const path = batchDir(dir, batch);
    const run = child(queue, batch);
    mkdirSync(join(path, 'evidence'), { recursive: true });
    record(path, 'target.json', run.target);
    let head: string;
    try { head = git(run.target!.path, 'rev-parse', 'HEAD'); }
    catch { head = 'unavailable'; }
    log(dir, 'rescan', { name: batch.name, head, revision: batch.revision, batch: batch.id });
    await prepareTarget(path, run);
    const plan = load<Plan>(path, 'plan.json');
    const block = `flaky-${batch.name}.json`;
    if (plan.stop === 'needs-human: flaky baseline') {
      record(dir, block, { names: plan.flaky });
      log(dir, 'flaky-baseline', { name: batch.name, warning: plan.stop, names: plan.flaky });
    }
    if (existsSync(join(dir, block))) plan.stop = 'needs-human: flaky baseline';
    entries.push({ name: batch.name, path, plan });
  }
  const history = queue.rounds.flatMap(r => r.batches.flatMap(batch => (batch.completed ?? []).map(s => {
    const { issue } = load<import('./operations.js').Evidence>(batchDir(dir, batch), `evidence/${s.id}.json`);
    return { name: batch.name, key: issue.context?.key, file: issue.file, rule: issue.rule, status: s.status };
  })));
  const accepted = history.filter(item => item.status === 'accepted').length;
  allocate(entries, history, accepted >= queue.limits.maxFixes ? 0 : queue.limits.maxIssues);
  for (const entry of entries) record(entry.path, 'plan.json', entry.plan);
  // Rejections spend issue slots but not fix slots. Keep every allocated attempt before the deadline.
  const slots = entries.reduce((n, e) => n + e.plan.decisions.filter(d => d.chosen).length, 0);
  if (!queue.once && slots > 0) round.pacing = { anchor: Date.now(), slots };
  round.allocated = true;
  record(dir, 'queue.json', queue);
}

export async function refreshQueue(dir: string, queue: Queue) {
  for (const batch of queue.rounds.flatMap(r => r.batches)) {
    if (!batch.completed?.some(s => s.gate === 'gate pending' || s.integrationGate === 'gate pending')) continue;
    const path = batchDir(dir, batch);
    const { run } = restore(path);
    if (await refreshPending(path, run, batch.completed)) {
      morning(path, run, { phase: 'report', base: batch.revision, completed: batch.completed, stop: batch.stop }, load(path, 'plan.json'));
      record(dir, 'queue.json', queue);
    }
  }
}

async function sweep(dir: string, queue: Queue) {
  await refreshQueue(dir, queue);
  let round = queue.rounds.at(-1);
  if (!round || round.finished) {
    round = newRound(queue);
    queue.rounds.push(round);
    record(dir, 'queue.json', queue);
  }
  if (!round.allocated) await scan(dir, queue, round);
  for (const batch of round.batches) {
    if (batch.completed) continue;
    const stop = stopReason(queue);
    if (stop) return stop;
    const path = batchDir(dir, batch);
    const start = existsSync(join(path, 'checkpoint.json')) ? undefined : child(queue, batch);
    if (start && round.pacing) {
      const offset = round.batches.reduce((n, b) => n + (b.completed?.length ?? 0), 0);
      start.pacing = { ...round.pacing, offset };
    }
    if (await night(path, start, undefined, () => refreshQueue(dir, queue)) !== 'succeeded') throw new Error(`Incomplete batch: ${batch.id}`);
    const result = load<{ completed: Summary[]; stop?: string }>(path, 'summary.json');
    batch.completed = result.completed;
    batch.stop = result.stop;
    record(dir, 'queue.json', queue);
    if (batch.stop?.includes('model limit') || batch.stop?.startsWith('Smoke failed')) return batch.stop;
  }
  round.finished = true;
  record(dir, 'queue.json', queue);
  return stopReason(queue) ?? (queue.once ? 'Single batch complete' : undefined);
}

export async function runQueue(dir: string, queue: Queue) {
  record(dir, 'target.json', queue.targets);
  log(dir, 'night-limits', { limits: queue.limits });
  record(dir, 'queue.json', queue);
  const stop = await watch(Date.parse(queue.started), deadline(queue), () => sweep(dir, queue),
    async () => {
      log(dir, 'heartbeat', { rounds: queue.rounds.length, attempted: spent(queue).length });
      await refreshQueue(dir, queue);
    });
  queueReport(dir, queue, stop);
  log(dir, 'queue-finished', { stop, canaries: tally(traps(dir)) });
  record(dir, 'finished.json', { stop });
}
