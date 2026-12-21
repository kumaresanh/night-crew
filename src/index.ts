import { existsSync, lstatSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { loadLimits } from './config.js';
import { runQueue, startQueue, type Queue } from './real/queue.js';
import { load } from './real/prepare.js';
import { loadTarget, setting } from './real/target.js';
import { night } from './workflow/night.js';
import { restore } from './workflow/checkpoint.js';
import type { Run } from './types.js';

import { launchArgs, uuid } from './cli/preset.js';

function start(command: string, requested?: string, smoke?: string, once = false): Run | Queue | undefined {
  if (command === 'resume' && requested && uuid.test(requested) && !smoke) return;
  const id = crypto.randomUUID(), started = new Date().toISOString();
  if (command === 'demo' && !requested && !smoke) return { id, started, limits: loadLimits() };
  if (command === 'night' && requested && (!smoke || uuid.test(smoke))) {
    const mode = setting('FIXER') ?? 'tirion';
    if (mode === 'simulated') return { id, started, limits: loadLimits() };
    if (mode !== 'tirion') throw new Error('FIXER must be simulated or tirion');
    if (smoke) return startQueue(requested, smoke, once);
    return { id, started, limits: loadLimits(true), target: loadTarget(requested) };
  }
  throw new Error('Expected demo, night <target> [smoke-id], or resume <run-id>');
}

async function dispatchQueue(dir: string, id: string, run?: Run | Queue) {
  const queue = run && 'targets' in run ? run : load<Queue>(dir, 'queue.json');
  if (queue.id !== id) throw new Error('Mismatched queue');
  console.log(`Night Crew | REAL QUEUE | ${id}`);
  if (!existsSync(join(dir, 'finished.json'))) await runQueue(dir, queue);
  console.log(`Morning report: ${join(dir, 'morning-report.md')}`);
}

async function main() {
  const [command, requested, smoke, ...extra] = launchArgs(process.argv.slice(2));
  const once = command === 'night' && extra.length === 1 && extra[0] === '--once';
  if (extra.length && !once) throw new Error('Unexpected arguments');
  const run = start(command, requested, smoke, once);
  const id = run?.id ?? requested!;
  const dir = resolve('runs', id);
  if (run) {
    mkdirSync('runs', { recursive: true });
    mkdirSync(dir);
  } else if (!existsSync(dir) || lstatSync(dir).isSymbolicLink()) {
    throw new Error('Unknown or mismatched run');
  }
  if ((run && 'targets' in run) || existsSync(join(dir, 'queue.json'))) {
    return dispatchQueue(dir, id, run);
  }
  if (!run && restore(dir).run.id !== id) throw new Error('Mismatched run');
  const real = (run ?? restore(dir).run).target;
  console.log(`Night Crew | ${real ? 'REAL TARGET' : 'SIMULATION'} | ${command} ${id}`);
  const status = await night(dir, run);
  const path = join(dir, 'morning-report.md');
  if (status !== 'succeeded' || !existsSync(path)) throw new Error(`No complete report (${status})`);
  console.log(`Morning report: ${path}`);
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
