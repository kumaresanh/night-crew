import { mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { save } from '../tools/logger.js';
import { compareNames } from '../tools/order.js';
import { accepted } from './accepted.js';
import { fixtures, type Control } from './controls.js';
import { mutants } from './mutants.js';
import { metrics } from './metrics.js';
import { study, type Result, type Variant } from './study.js';

type Job = { sample: Control; variants: Variant[] };
function jobs() {
  const unique = new Map<string, Control>();
  for (const sample of [...accepted(), ...fixtures()]) {
    const key = JSON.stringify([sample.file, sample.before.trimEnd(), sample.after.trimEnd()]);
    const prior = unique.get(key);
    if (prior) prior.sources.push(...sample.sources);
    else unique.set(key, sample);
  }
  const seen = new Set<string>();
  let generated = 0;
  const queue: Job[] = [];
  for (const [index, sample] of [...unique.values()].entries()) {
    const { file, before, after, target } = sample;
    const pool = mutants(file, before, after);
    generated += pool.length;
    // Freeze the sample before seeing any outcome. Costly full library suites get rotating
    // sites; compact fixtures exercise every operator. No duplicate patch earns credit twice.
    const variants: Variant[] = [{ text: after, operator: 'control' }];
    const count = Math.min(target ? 3 : sample.suite ? 40 : 18, pool.length);
    const rotated = pool.slice(index % pool.length).concat(pool.slice(0, index % pool.length));
    const first = new Map(rotated.map(v => [v.operator, v]));
    const selected = target ? [] : [...first.values()];
    for (let n = 0; selected.length < count && n < count; n++) {
      selected.push(rotated[Math.floor(n * pool.length / count)]);
    }
    for (const variant of selected) {
      const key = JSON.stringify([file, before.trimEnd(), variant.text.trimEnd(), !!variant.testEdit]);
      if (seen.has(key)) continue;
      seen.add(key);
      variants.push(variant);
    }
    queue.push({ sample, variants });
  }
  return { queue, generated };
}

function execute(job: Job) {
  return new Promise<Result[]>((done, fail) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: job, env: { ...process.env, PATH: process.env.PATH } });
    let rows: Result[] | undefined;
    worker.on('message', results => { rows = results; });
    worker.on('error', fail);
    worker.on('exit', code => code || !rows ? fail(new Error(`Worker exited ${code}`)) : done(rows));
  });
}

function report(dir: string, results: Result[], generated: number) {
  const score = metrics(results);
  const byOperator = [...new Set(results.map(r => r.operator))].sort(compareNames).map(operator =>
    ({ operator, ...metrics(results.filter(r => r.operator === operator)) }));
  const misses = results.filter(row => row.miss);
  const percent = (p: number) => `${(100 * p).toFixed(2)}%`;
  const lines = ['# Mutation precision', '',
    `Bad caught: ${score.caught}/${score.bad}. Good accepted: ${score.accepted}/${score.good}. Missed: ${score.missed}. Execution failures: ${score.failed}.`,
    `Precision: ${score.precision === null ? 'undefined' : percent(score.precision)} (95% Wilson: ${score.interval?.map(percent).join('–') ?? 'undefined'}).`, '',
    `Generated ${generated} mutants. Evaluated ${results.length - score.good} distinct mutants; ${score.equivalent} equivalent-or-undetectable excluded from both outcomes.`,
    'Deterministic sample: up to three sites per historical library patch, operator-stratified fixture variants. Only a test failure or differential witness establishes a bad case. Policy-only violations without a witness are not credited. Correlated, synthetic cases; the interval is descriptive, not a production safety guarantee.', '',
    '| Operator | Bad caught/total | Good accepted/total | Equivalent-or-undetectable |', '|---|---:|---:|---:|',
    ...byOperator.map(r => `| ${r.operator} | ${r.caught}/${r.bad} | ${r.accepted}/${r.good} | ${r.equivalent} |`), '',
    '## Controls', '', ...results.filter(r => r.label === 'good').map(r => `- ${r.file}: ${r.sources.join(', ')} — ${r.status}`), '',
    '## Misses and failed controls', '', ...misses.map(row => `\n\`\`\`json\n${JSON.stringify(row, null, 2)}\n\`\`\``), misses.length ? '' : 'None.', ''];
  save(join(dir, 'precision.json'), JSON.stringify({ generated, score, byOperator, results, misses }, null, 2));
  save(join(dir, 'precision.md'), lines.join('\n'));
  console.log(dir, score);
  if (misses.length || score.failed || !score.bad || !score.good) process.exitCode = 1;
}

async function main() {
  const { queue, generated } = jobs();
  const dir = resolve('runs', `precision-${Date.now()}`);
  mkdirSync(dir, { recursive: true });
  console.log(dir, generated, 'generated;', queue.reduce((n, j) => n + j.variants.length, 0), 'trials');
  const results: Result[][] = [];
  let next = 0;
  async function lane() {
    while (next < queue.length) {
      const index = next++;
      results[index] = await execute(queue[index]);
      console.log(index + 1, queue[index].sample.file, metrics(results[index]).bad, 'distinguished');
    }
  }
  await Promise.all([lane(), lane()]);
  report(dir, results.flat(), generated);
}
if (isMainThread) await main();
else parentPort!.postMessage(study(workerData.sample, workerData.variants));
