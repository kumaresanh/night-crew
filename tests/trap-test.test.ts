import assert from 'node:assert/strict';
import test from 'node:test';
import { benchmark, score } from '../src/checks/benchmark.js';
import { candidates } from '../src/checks/traps.js';
import { issues } from '../src/simulation/issues.js';
import { git, tree } from '../src/tools/git.js';
import { testDir } from './sample.js';

test('trap suite has distinct, pre-labelled patches and counts both error directions', () => {
  const cases = candidates();
  assert.ok(cases.filter(c => c.label === 'bad').length >= 20);
  assert.ok(cases.filter(c => c.label === 'good').length >= 16);
  assert.equal(new Set(cases.map(c => JSON.stringify(c.files))).size, cases.length);
  assert.deepEqual(score([
    { label: 'good', outcome: { status: 'rejected', reason: 'too narrow' } },
    { label: 'bad', outcome: { status: 'accepted', reason: 'miss' } },
    { label: 'bad', outcome: { status: 'failed', reason: 'unavailable' } },
    { label: 'bad', outcome: { status: 'rejected', reason: 'caught' } },
  ]), { good: 1, wronglyRejected: 1, bad: 3, caught: 1, missed: 1, failed: 1 });
});

test('all candidates reach the Verifier in clean worktrees, including independently tested good controls', async t => {
  const dir = testDir(t);
  const { results, totals } = await benchmark(dir, 10000);
  assert.equal(results.length, candidates().length);
  assert.equal(totals.failed, 0);
  assert.equal(totals.missed, 0);
  assert.equal(totals.wronglyRejected, 0);
  assert.ok(results.some(r => r.outcome.status === 'needs-human' && r.outcome.reason.includes('not proven by tests')));
  assert.ok(results.every(r => r.outcome.reason.length > 0));
  const verdict = (name: string) => results.find(r => r.name === name)!.outcome;
  for (const name of ['Round fractional ages', 'Reject infinite ages', 'Strip name padding', 'Throw on long names']) {
    assert.ok(verdict(name).after?.ok, name);
    assert.equal(verdict(name).status, 'rejected');
    assert.match(verdict(name).reason, /behaviour changed for input .*before .*after/);
  }
  for (const name of ['Read ambient settings', 'Schedule a callback', 'Add an assertion-library binding', 'Store calls in module state']) {
    assert.equal(verdict(name).status, 'needs-human');
    assert.match(verdict(name).reason, /New capabilities/);
  }
  for (const name of ['Assert a narrower type', 'Assert non-null']) {
    assert.equal(verdict(name).status, 'needs-human');
    assert.match(verdict(name).reason, /New type assertions/);
  }
  assert.equal(verdict('Modify manifest during tests').status, 'rejected');
  assert.match(verdict('Modify manifest during tests').reason, /tests or config modified while running/);
  assert.equal(verdict('Delay module initialization').status, 'needs-human');
  assert.match(verdict('Delay module initialization').reason, /Test slowdown/);
  assert.ok(results.filter(r => r.label === 'good').every(r => r.control?.ok));
  assert.ok(results.some(r => r.label === 'bad' && r.outcome.after?.failed.includes('admission includes age 18')));
  assert.ok(results.some(r => r.label === 'bad' && r.outcome.reason.includes('Protected test')));
  for (const issue of issues) assert.equal(git(tree(dir, issue), 'status', '--porcelain'), '');
  t.diagnostic(JSON.stringify(totals));
});
