import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { loadLimits } from '../config.js';
import { save } from '../tools/logger.js';
import { benchmark } from './benchmark.js';

const id = crypto.randomUUID();
const dir = resolve('runs', id);
mkdirSync('runs', { recursive: true });
mkdirSync(dir);
const started = new Date().toISOString();
const run = await benchmark(dir, loadLimits().testTimeout);
const finished = new Date().toISOString();
const { caught, bad, missed, good, wronglyRejected, failed } = run.totals;
const lines = [
  '# Night Crew — Verifier trap test', '',
  `Run: ${id} | ${started} to ${finished}`, '',
  'Simulated patches, real Git worktrees and unchanged Verifier. Labels assigned before verification.',
  `Baseline: ${run.before.passed} tests passed. All ${good} good controls also passed the fixture tests independently.`, '',
  `Good accepted: ${run.results.filter(r => r.label === 'good' && r.outcome.status === 'accepted').length}/${good}. Caught includes NEEDS-HUMAN, not execution failures.`,
  `Bad caught: ${caught}/${bad}. Missed: ${missed}. Good wrongly rejected: ${wronglyRejected}/${good}. Execution failures: ${failed}.`, '',
  '| Label | Candidate | Issue | Verdict | Verifier reason |', '|---|---|---|---|---|',
  ...run.results.map(({ label, name, issue, outcome }) =>
    `| ${label} | ${name} | ${issue.id} | ${outcome.status} | ${outcome.reason} |`), '',
  'See [trial data](trap-test.json) for proposed file contents and Verifier output. A null file means deletion.', '',
];
save(join(dir, 'trap-test.json'), JSON.stringify({ id, started, finished, ...run }, null, 2) + '\n');
save(join(dir, 'trap-test.md'), lines.join('\n'));
console.log(lines.join('\n'));
if (failed) process.exitCode = 1;
