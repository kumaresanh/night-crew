import { mkdirSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { loadLimits } from '../config.js';
import { load, prepareTarget, record, type Plan } from '../real/prepare.js';
import { formatting, loadTarget } from '../real/target.js';
import { compareNames } from '../tools/order.js';
import type { Check } from '../tools/proof.js';
import type { TestSummary } from '../tools/tests.js';

// Standalone qualification: no smoke, no Fixer, no edits. Preserve aggregate receipts, not upstream source or test data.
const id = crypto.randomUUID();
const dir = resolve('runs', id);
mkdirSync(dir, { recursive: true });
console.log('Qualification:', id);
for (const file of readdirSync('targets').filter(f => f.endsWith('.json')).sort(compareNames)) {
  const name = file.slice(0, -5);
  const target = loadTarget(name);
  const work = resolve('.night/qualification', id, name);
  mkdirSync(join(work, 'evidence'), { recursive: true });
  const started = new Date().toISOString();
  await prepareTarget(work, { id: `${id}-${name}`, started, target, limits: loadLimits(true) });
  const { decisions, source, stop } = load<Plan>(work, 'plan.json');
  if (stop !== 'No supervised smoke receipt') throw new Error(`${name}: ${stop}`);
  const { passed, names, pending, failed, elapsedMs } = load<TestSummary & { elapsedMs: number }>(work, 'baseline.json');
  const checks = load<Check[]>(work, 'baseline-checks.json').map(({ name, detail }) => ({ name, detail }));
  const eligible = decisions.filter(d => d.eligible).map(({ issue: { id, rule, file, line } }) => ({ id, rule, file, line }));
  const meaningful = eligible.filter(i => !formatting(i.rule));
  const rules: Record<string, number> = {};
  for (const issue of eligible) rules[issue.rule] = (rules[issue.rule] ?? 0) + 1;
  const summary = { name, revision: target.revision, started, source, elapsedMs, passed, groups: names.length,
    pending: pending?.length ?? 0, failed: failed.length, checks, rules, nonFormatting: meaningful.length,
    distinctFiles: new Set(meaningful.map(i => i.file)).size };
  record(dir, file, { ...summary, eligible });
  console.log(JSON.stringify(summary));
  if (elapsedMs >= 90000 || meaningful.length < 10 && eligible.length < 10) process.exitCode = 1;
}
