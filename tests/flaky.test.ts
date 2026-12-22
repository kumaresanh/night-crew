import assert from 'node:assert/strict';
import test from 'node:test';
import { compareBaselines, identities, observedBaseline, type TestSummary } from '../src/tools/tests.js';

function suite(count: number): TestSummary {
  return { ok: true, failed: [], names: Array.from({ length: count }, (_, i) => `case${i}`), passed: count, elapsedMs: 17 };
}

test('only unstable names are excluded, at exactly 2% the stable suite remains required', () => {
  const first = suite(50), other = { ...suite(49), pending: ['case49'] };
  const baseline = compareBaselines(first, other);
  assert.deepEqual(baseline.flaky, ['case49']);
  assert.ok(baseline.ok);
  assert.equal(identities(first, baseline.flaky), identities(other, baseline.flaky));
  assert.notEqual(identities(first, baseline.flaky), identities(suite(48), baseline.flaky));
  assert.ok(!compareBaselines(first, { ...other, ok: false, failed: ['case49'] }).ok);
  assert.ok(!compareBaselines(first, { ...first, ok: false }).ok);
});

test('two pristine runs detect failures, disappearing tests and >2% flakes before capture', () => {
  let runs = 0;
  const baseline = observedBaseline(['a.js'], () => suite(++runs === 1 ? 49 : 48));
  assert.equal(runs, 2);
  assert.equal(baseline.ok, false);
  assert.equal(baseline.flakyHold, true);
  assert.deepEqual(baseline.flaky, ['case48']);
  const duplicate = compareBaselines(suite(2), { ...suite(2), names: ['case0', 'case0'] });
  assert.deepEqual(duplicate.flaky, ['case0', 'case1']);
  const failure = compareBaselines(suite(2), { ...suite(2), ok: false, failed: ['case1'] });
  assert.deepEqual(failure.flaky, ['case1']);
});
