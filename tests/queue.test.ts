import assert from 'node:assert/strict';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { defaults } from '../src/config.js';
import { runQueue, startQueue, type Queue } from '../src/real/queue.js';
import { allocate, watch, type Entry } from '../src/real/schedule.js';
import { LocalSonarJsSource } from '../src/real/local.js';
import { scratch } from '../src/real/worktree.js';
import { git } from '../src/tools/git.js';
import { testDir } from './sample.js';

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
  const queue: Queue = { targets, id: crypto.randomUUID(), started: new Date().toISOString(), limits: defaults, once: true, rounds: [] };
  t.after(() => {
    for (const batch of queue.rounds.flatMap(r => r.batches)) rmSync(scratch(batch.id, ''), { recursive: true, force: true });
  });
  await runQueue(dir, queue);
  const summary = readFileSync(join(dir, 'morning-report.md'), 'utf8');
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
