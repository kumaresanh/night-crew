import { setTimeout as sleep } from 'node:timers/promises';
import { FileSlots } from './locations.js';
import { formatting } from './target.js';
import type { Plan } from './prepare.js';

export type Entry = { name: string; plan: Plan };
export type Spent = { key?: string; name: string; file: string; rule: string; status: string };

type Choice = Plan['decisions'][number];
type Budget = { files: FileSlots; left: number; styleLeft: number };
function pickOne(queue: { name: string; rows: Choice[] }, budget: Budget, style: boolean) {
  while (queue.rows.length) {
    const row = queue.rows.shift()!;
    const key = `${queue.name}:${row.issue.file}`;
    if (style && budget.styleLeft <= 0) row.reason = 'Formatting cap';
    else if (budget.left > 0) {
      if (!budget.files.reserve(key, row.issue.context?.key)) {
        row.reason = 'Repeated function or three-issue file cap';
        continue;
      }
      row.chosen = true;
      row.reason = `Covered, allowed ${row.issue.rule}; ordered queue${row.override ?? ''}`;
      if (style) budget.styleLeft--;
      budget.left--;
      return;
    }
  }
}

// One pick per target per pass, retaining each target's safety order. Never spend a
// formatting slot before all current non-formatting candidates have been considered.
export function allocate(entries: Entry[], history: Spent[], limit: number) {
  const files = new FileSlots();
  for (const item of history) files.reserve(`${item.name}:${item.file}`, item.key, item.status === 'failed');
  const budget = { files, styleLeft: 2 - history.filter(item => formatting(item.rule)).length, left: limit - history.length };
  const queues = entries.map(({ name, plan }) => {
    for (const row of plan.decisions) {
      row.chosen = false;
      if (row.eligible) row.reason = plan.stop ?? 'Night issue cap';
    }
    return { name, rows: plan.decisions.filter(row => row.eligible && !plan.stop) };
  });
  for (const style of [false, true]) {
    const passes = queues.map(({ name, rows }) => ({ name, rows: rows.filter(row => formatting(row.issue.rule) === style) }));
    while (passes.some(q => q.rows.length)) {
      for (const q of passes) pickOne(q, budget, style);
    }
  }
}

export type Clock = { now: () => number; wait: (ms: number) => Promise<unknown> };
export const wall: Clock = { now: Date.now, wait: ms => sleep(ms) };
export const cadence = { heartbeat: 600_000, rescan: 1_800_000 };

// Absolute slots include time spent verifying earlier issues and survive checkpoint resume.
export function pace(anchor: number, end: number, slots: number, index: number) {
  const intervalMs = Math.max(0, Math.floor((end - anchor) / slots));
  return { intervalMs, due: anchor + index * intervalMs };
}

export async function waitUntil(due: number, beat: () => unknown, clock = wall) {
  while (clock.now() < due) {
    await clock.wait(Math.min(cadence.heartbeat, due - clock.now()));
    if (clock.now() < due) await beat();
  }
}

// Keep the original cadence across a restart, but never back-fill missed events.
export async function watch(start: number, end: number, scan: () => Promise<string | undefined>, beat: () => unknown,
  clock = wall, intervals = cadence) {
  const next = (step: number) => start + (Math.floor((clock.now() - start) / step) + 1) * step;
  let pulse = next(intervals.heartbeat);
  let rescan = clock.now();
  while (clock.now() < end) {
    if (clock.now() >= pulse) {
      await beat();
      pulse = next(intervals.heartbeat);
    }
    if (clock.now() >= rescan) {
      const stop = await scan();
      if (stop) return stop;
      rescan = next(intervals.rescan);
    }
    const wait = Math.min(end, pulse, rescan) - clock.now();
    if (wait > 0) await clock.wait(wait);
  }
  return 'Night time limit reached';
}
