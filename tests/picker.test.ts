import assert from 'node:assert/strict';
import test from 'node:test';
import { fit, predict } from '../src/real/picker.js';
import { loadTarget, plan } from '../src/real/target.js';

test('fixed evidence: weak prior, shrunk feature lift, and value-weighted ranking without eligibility changes', () => {
  const model = fit([
    { rule: 'S1066', accepted: true, features: ['small', 'standalone'] },
    { rule: 'S1066', accepted: true, features: ['small'] },
    { rule: 'S1488', accepted: false, features: ['large'] },
  ]);
  assert.equal(model.trials, 3);
  assert.equal(predict(model, 'S1066', []).probability, 0.75);
  assert.equal(predict(model, 'unknown', []).probability, 0.5);
  assert.ok(predict(model, 'S1066', ['small']).score > 0.75);
  assert.ok(predict(model, 'S3723', []).score < 0.1);
  const target = loadTarget('fast-xml-parser');
  const issues = ['S1488', 'S1066', 'S1066', 'S1066'].map((rule, i) => ({ id: `id${i}`, rule, file: `src/${i}.js`,
    line: 1, message: 'test', severity: 'MAJOR', source: 'local' as const, unsafe: i === 3 ? 'unsafe' : undefined }));
  const predictions = new Map(issues.map(i => [i.id, predict(model, i.rule, [])]));
  const rows = plan(issues, target, { 'src/0.js': [1], 'src/1.js': [1], 'src/3.js': [1] }, 1, undefined, predictions);
  assert.deepEqual(rows.filter(d => d.chosen).map(d => d.issue.id), ['id1']);
  assert.deepEqual(rows.filter(d => d.eligible).map(d => d.issue.id), ['id1', 'id0']);
});
