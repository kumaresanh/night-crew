import { existsSync, lstatSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { loadLimits } from './config.js';
import { night } from './workflow/night.js';
import { restore } from './workflow/checkpoint.js';

async function main() {
  const [command, requested, ...extra] = process.argv.slice(2);
  const starting = command === 'demo' && requested === undefined;
  if (!starting && (command !== 'resume' || !requested || extra.length ||
      !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/.test(requested))) {
    throw new Error('Use npm.cmd run demo or npm.cmd run resume -- <run-id>');
  }
  const id = requested ?? crypto.randomUUID();
  const dir = resolve('runs', id);
  const run = starting ? { id, started: new Date().toISOString(), limits: loadLimits() } : undefined;
  if (run) {
    mkdirSync('runs', { recursive: true });
    mkdirSync(dir);
  } else if (!existsSync(dir) || lstatSync(dir).isSymbolicLink() || restore(dir).run.id !== id) {
    throw new Error('Unknown or mismatched run');
  }
  console.log(`Night Crew | SIMULATION | ${command} ${id}`);
  const status = await night(dir, run);
  const path = join(dir, 'morning-report.md');
  if (status !== 'succeeded' || !existsSync(path)) throw new Error(`No complete report (${status})`);
  console.log(`Morning report: ${path}`);
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
