import assert from 'node:assert/strict';
import test from 'node:test';
import { auditExecution, steps } from '../src/checks/audit.js';

// Synthetic event sequences for the checker only; never saved as run evidence.
test('kill audit distinguishes interrupted work from replaying a saved step', () => {
  const start = (nodeId: string) => ({ kind: 'workflow.step.started', nodeId });
  const finish = (nodeId: string) => ({ kind: 'workflow.step.finished', nodeId });
  const resume = { kind: 'resume' };
  const first = [start('input'), resume, start('input'), finish('input')];
  auditExecution([...first, start('setup')], ['input'], 'setup');
  const partial = [...first, start('setup'), resume];
  auditExecution([...partial, start('setup'), finish('setup')], ['input', 'setup']);
  for (const invalid of [
    [...partial, start('input'), finish('input'), start('setup'), finish('setup')],
    [...partial, finish('setup')],
    [...partial, start('setup'), finish('setup'), finish('setup')],
    [...first, start('setup'), finish('setup')],
  ]) assert.throws(() => auditExecution(invalid, ['input', 'setup']), /unexpected replay/);
});

test('kill schedule has one target for every demo node, including both boundaries', () => {
  assert.equal(steps.length, 31);
  for (const step of ['canary1', 'repair2', 'probe2', 'recheck2', 'merge3']) assert.ok(steps.includes(step));
  assert.equal(new Set(steps).size, steps.length);
  assert.deepEqual(steps.slice(0, 2), ['input', 'setup']);
  assert.deepEqual(steps.slice(-2), ['report', 'final']);
});
