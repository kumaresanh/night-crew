import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { defaults } from '../src/config.js';
import { record } from '../src/real/prepare.js';
import { morning } from '../src/real/report.js';
import { register } from '../src/real/sentinels.js';
import { loadTarget } from '../src/real/target.js';
import { testDir } from './sample.js';

test('both morning views lead with a canary alert, actions, failures, numbers and exact merge links', t => {
  const dir = testDir(t), target = loadTarget('css-tree');
  mkdirSync(join(dir, 'evidence'));
  const run = { id: 'report', started: new Date().toISOString(), limits: defaults, target };
  const issue = { id: 'abc', file: 'lib/a.js', message: 'sort', rule: 'S2871', line: 5, source: 'cloud' as const, severity: 'CRITICAL' };
  const row = { id: issue.id, branch: 'night-crew/abc', repaired: true, status: 'accepted' as const, reason: 'verified', gate: 'gate passed', integrationGate: 'gate passed' };
  const merge = 'a'.repeat(40);
  register(dir, { id: 'canary-1', status: 'accepted', reason: 'miss' });
  record(dir, 'evidence/abc.json', { ...row, issue, gate: { status: row.gate, pullRequest: 2 }, integration: { pushed: true, pullRequest: 3, merge, gate: { status: row.integrationGate } } });
  morning(dir, run, { base: target.revision, phase: 'report', completed: [row] }, { source: 'cloud', flaky: ['unstable <case>'],
    decisions: [{ issue, chosen: true, eligible: true, reason: 'chosen' }] });
  for (const ext of ['md', 'html']) {
    const text = readFileSync(join(dir, `morning-report.${ext}`), 'utf8');
    assert.match(text, /RED ALERT.*Needs you.*What went wrong.*Numbers.*first try 0 · Accepted on retry 1.*Merged after the gate 1/s);
    for (const s of [`/commit/${merge}`, '/pull/2', '/pull/3', 'pullRequest=2', 'pullRequest=3', 'never merges the PR itself', '/tree/night-crew/integration', 'flaky baseline tests: unstable']) assert.ok(text.includes(s), s);
    if (ext === 'html') assert.ok(!text.includes('unstable <case>'));
  }
});
