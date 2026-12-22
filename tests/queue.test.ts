import assert from 'node:assert/strict';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { loadLimits } from '../src/config.js';
import { launchArgs } from '../src/cli/preset.js';
import { runQueue, startQueue, type Queue } from '../src/real/queue.js';
import { allocate, pace, waitUntil, watch, type Entry } from '../src/real/schedule.js';
import { LocalSonarJsSource } from '../src/real/local.js';
import { locations } from '../src/real/locations.js';
import { scratch } from '../src/real/worktree.js';
import { git } from '../src/tools/git.js';
import { testDir } from './sample.js';

test('process limits override file values, then defaults, without bypassing validation', () => {
  const file = { NIGHT_TIMEOUT_MS: '600000', MAX_RETRIES: '0' };
  const limits = loadLimits(true, { NIGHT_TIMEOUT_MS: '21600000' }, file);
  assert.equal(limits.nightTimeout, 21600000);
  assert.equal(limits.maxRetries, 0);
  assert.equal(limits.sources?.NIGHT_TIMEOUT_MS, 'process.env');
  assert.equal(limits.sources?.MAX_RETRIES, '.env');
  assert.equal(limits.sources?.TEST_TIMEOUT_MS, 'default');
  for (const value of ['', '0', '1.5', '2147483648']) {
    assert.throws(() => loadLimits(true, { NIGHT_TIMEOUT_MS: value }, file), /Invalid NIGHT_TIMEOUT_MS/);
  }
});

test('real budgets default to four and allow forty; demo stays capped at three', () => {
  for (const [name, key] of [['MAX_ISSUES', 'maxIssues'], ['MAX_FIXES', 'maxFixes']] as const) {
    assert.equal(loadLimits(true, {}, {})[key], 4);
    assert.equal(loadLimits(true, { [name]: '40' }, {})[key], 40);
    assert.throws(() => loadLimits(true, {}, { [name]: '41' }), /Invalid MAX_/);
    assert.equal(loadLimits(false, {}, {})[key], 3);
    assert.throws(() => loadLimits(false, { [name]: '4' }, {}), /Invalid MAX_/);
  }
});

test('presets require exactly one smoke UUID and override only queue settings', () => {
  const id = crypto.randomUUID();
  for (const [command, duration, count] of [['night:6h', '21600000', '40'], ['night:30m', '1800000', '6']]) {
    const env = { FIXER: 'simulated', MAX_RETRIES: '1' };
    for (const args of [[], ['bad'], [id, '--once']]) assert.throws(() => launchArgs([command, ...args], env), /smoke-uuid/);
    assert.deepEqual(launchArgs([command, id], env), ['night', 'all', id]);
    assert.deepEqual(env, { FIXER: 'tirion', MAX_RETRIES: '1', NIGHT_TIMEOUT_MS: duration, MAX_ISSUES: count, MAX_FIXES: count });
  }
});

test('absolute slots spread six hours across batches with heartbeats and no catch-up delay', async () => {
  let time = 0;
  const clock = { now: () => time, wait: async (ms: number) => { time += ms; } };
  const beats: number[] = [];
  assert.deepEqual(pace(0, 21600000, 40, 39), { intervalMs: 540000, due: 21060000 });
  for (let i = 0; i < 24; i++) {
    const slot = pace(0, 21600000, 24, i);
    assert.equal(slot.intervalMs, 900000);
    await waitUntil(slot.due, () => beats.push(time), clock);
    assert.equal(time, i * 900000);
    time += 60000;
  }
  assert.equal(beats.length, 23);
  assert.equal(beats[0], 660000);
  await waitUntil(0, () => assert.fail(), clock);
  assert.equal(time, 20760000);
  assert.deepEqual(pace(60000, 1800000, 6, 5), { intervalMs: 290000, due: 1510000 });
});

function entry(name: string): Entry {
  const decisions = ['S1066', 'S1066', 'S3723', 'S3723'].map((rule, i) => ({
    eligible: true, chosen: false, reason: '', issue: { id: `id${i}`, rule, file: `${i}.js`, line: 1,
      source: 'local' as const, message: 'test', severity: 'MAJOR' },
  }));
  return { name, plan: { source: 'test', decisions } };
}

test('queue budgets and prior file use are global across passes and rescans', () => {
  const entries = ['one', 'two', 'three'].map(entry);
  const chosen = () => entries.flatMap(e => e.plan.decisions.filter(d => d.chosen).map(d => `${e.name}:${d.issue.file}`));
  allocate(entries, [], 4);
  assert.deepEqual(chosen(), ['one:0.js', 'one:1.js', 'two:0.js', 'three:0.js']);
  allocate(entries, [{ name: 'one', file: '0.js', rule: 'S1066', status: 'rejected' }], 20);
  assert.equal(chosen().length, 7);
  assert.ok(!chosen().includes('one:0.js'));
  allocate(entries, [{ name: 'two', file: '2.js', rule: 'S3723', status: 'accepted' }], 20);
  assert.equal(chosen().filter(s => s.endsWith('2.js') || s.endsWith('3.js')).length, 1);
  assert.throws(() => startQueue('decimal,decimal', 'unused', true), /distinct/);
  assert.deepEqual(startQueue('all', 'unused', true).targets.map(t => t.name), ['css-tree', 'decimal', 'fast-xml-parser']);
});

test('three distinct functions per file survive allocation and completed history across rescans', () => {
  const file = 'main.js';
  const locate = locations(file, ['a', 'b', 'c', 'd'].map(name => `function ${name}() { return 1; }`).join('\n'));
  const target = entry('project');
  target.plan.decisions = [1, 1, 2, 3, 4].map((line, i) => ({ chosen: false, eligible: true, reason: '',
    issue: { id: `key${i}`, file, line, rule: 'S1488', severity: 'MINOR', message: '', source: 'local', context: locate(line) } }));
  const chosen = () => target.plan.decisions.filter(d => d.chosen).map(d => d.issue.line);
  allocate([target], [], 40);
  assert.deepEqual(chosen(), [1, 2, 3]);
  const prior = { name: 'project', file, key: 'a', status: 'needs-human', rule: 'S1488' };
  allocate([target], [prior], 40);
  assert.deepEqual(chosen(), [2, 3]);
  allocate([target], [{ ...prior, status: 'failed' }], 40);
  assert.deepEqual(chosen(), []);
});

test('empty queue heartbeats, rescans and waits to deadline; model stop ends immediately', async () => {
  let time = 0;
  const clock = { now: () => time, wait: async (ms: number) => { time += ms; } };
  const beats: number[] = [], scans: number[] = [];
  const steps = { heartbeat: 10, rescan: 30 };
  const stop = await watch(0, 65, async () => { scans.push(time); return undefined; }, () => beats.push(time), clock, steps);
  assert.equal(stop, 'Night time limit reached');
  assert.deepEqual(scans, [0, 30, 60]);
  assert.deepEqual(beats, [10, 20, 30, 40, 50, 60]);
  assert.equal(time, 65);
  assert.equal(await watch(65, 100, async () => 'model limit reached', () => assert.fail(), clock, steps), 'model limit reached');
  assert.equal(time, 65);
});

test('two disposable target scans produce one ordered report without a smoke or provider', async t => {
  const dir = testDir(t);
  const targets = ['first', 'second'].map(name => {
    const path = testDir(t);
    git(path, 'init', '-b', 'main');
    writeFileSync(join(path, 'a.js'), 'export function f(x) { const y = x + 1; return y; }\n');
    writeFileSync(join(path, 'a.test.mjs'), `import test from 'node:test'; import { f } from './a.js'; test('adds', () => f(2));\n`);
    git(path, 'add', '.');
    git(path, 'commit', '-m', 'Fixture');
    return { name, target: { path, revision: git(path, 'rev-parse', 'HEAD'), install: ['node', '--version'],
      test: ['node', '--test', '--test-reporter=tap', 'a.test.mjs'], reporter: 'node-tap' as const,
      checks: {}, allowedRules: ['S1488'], diffBudget: 40 } };
  });
  for (const { name, target } of targets) {
    const issue = new LocalSonarJsSource(target.path).scan('a.js').find(f => f.rule === 'S1488')!;
    git(target.path, 'switch', '-c', `night-crew/${issue.id}`);
    writeFileSync(join(target.path, name === 'first' ? 'a.js' : 'other.js'), 'export function f(x) { return x + 1; }\n');
    git(target.path, 'add', '.');
    git(target.path, 'commit', '-m', 'Earlier night');
    git(target.path, 'switch', 'main');
  }
  const queue: Queue = { targets, id: crypto.randomUUID(), started: new Date().toISOString(), limits: loadLimits(true, { MAX_ISSUES: '40' }, { MAX_FIXES: '6' }), once: true, rounds: [] };
  t.after(() => {
    for (const batch of queue.rounds.flatMap(r => r.batches)) rmSync(scratch(batch.id, ''), { recursive: true, force: true });
  });
  await runQueue(dir, queue);
  const summary = readFileSync(join(dir, 'morning-report.md'), 'utf8');
  assert.match(summary, /MAX_ISSUES=40 \(process.env\).*MAX_FIXES=6 \(.env\).*MAX_RETRIES=2 \(default\)/);
  const first = JSON.parse(readFileSync(join(dir, 'events.jsonl'), 'utf8').split('\n')[0]);
  assert.equal(first.kind, 'night-limits');
  assert.deepEqual(first.limits, queue.limits);
  assert.match(summary, /first · Local SonarJS.*No supervised smoke receipt\nsecond · Local SonarJS/);
  assert.match(summary, /Attempted 0 .*Already-fixed 1 · Branch needs-human 1/);
  assert.match(summary, /already-fixed: night-crew\/local-\w+ [a-f0-9]{40}/);
  for (const batch of queue.rounds[0].batches) {
    const path = join(dir, 'batches', batch.id);
    const plan = JSON.parse(readFileSync(join(path, 'plan.json'), 'utf8'));
    assert.equal(plan.decisions.some((d: { chosen: boolean }) => d.chosen), false);
    assert.doesNotMatch(readFileSync(join(path, 'events.jsonl'), 'utf8'), /tirion-start/);
  }
  assert.deepEqual(queue.rounds[0].batches.map(b => b.completed), [[], []]);
});
