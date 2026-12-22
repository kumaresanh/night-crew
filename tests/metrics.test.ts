import assert from 'node:assert/strict';
import test from 'node:test';
import { metrics, wilson } from '../src/checks/metrics.js';

test('Wilson denominator includes only classified accepts, never undetectable mutants or blocked traps', () => {
  const score = metrics([
    { operator: 'control', status: 'accepted', label: 'good' },
    { operator: 'swap', status: 'accepted', label: 'equivalent-or-undetectable' },
    { operator: 'delete', status: 'needs-human', label: 'bad' },
    { operator: 'delete', status: 'failed', label: 'bad' },
    { operator: 'off-by-one', status: 'accepted', label: 'bad' },
  ]);
  assert.equal(score.precision, 0.5);
  assert.equal(score.caught, 1);
  assert.equal(score.failed, 1);
  assert.deepEqual(score.interval?.map(x => x.toFixed(3)), ['0.095', '0.905']);
  assert.equal(wilson(0, 0), null);
  assert.equal(wilson(20, 20)![0].toFixed(3), '0.839');
});
