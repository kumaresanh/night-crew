import { existsSync, lstatSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { loadLimits } from './config.js';
import { loadTarget, setting } from './real/target.js';
import { night } from './workflow/night.js';
import { restore } from './workflow/checkpoint.js';
import type { Run } from './types.js';

const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/;
function start(command: string, requested?: string, smoke?: string): Run | undefined {
  if (command === 'resume' && requested && uuid.test(requested) && !smoke) return;
  const id = crypto.randomUUID(), started = new Date().toISOString();
  if (command === 'demo' && !requested && !smoke) return { id, started, limits: loadLimits() };
  if (command === 'night' && requested && (!smoke || uuid.test(smoke))) {
    const mode = setting('FIXER') ?? 'tirion';
    if (mode === 'simulated') return { id, started, limits: loadLimits() };
    if (mode !== 'tirion') throw new Error('FIXER must be simulated or tirion');
    return { id, started, limits: loadLimits(true), target: loadTarget(requested), smoke };
  }
  throw new Error('Expected demo, night <target> [smoke-id], or resume <run-id>');
}

async function main() {
  const [command, requested, smoke, ...extra] = process.argv.slice(2);
  if (extra.length) throw new Error('Unexpected arguments');
  const run = start(command, requested, smoke);
  const id = run?.id ?? requested!;
  const dir = resolve('runs', id);
  if (run) {
    mkdirSync('runs', { recursive: true });
    mkdirSync(dir);
  } else if (!existsSync(dir) || lstatSync(dir).isSymbolicLink() || restore(dir).run.id !== id) {
    throw new Error('Unknown or mismatched run');
  }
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
