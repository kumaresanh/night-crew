import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { TemporaryFailure } from '../src/agents/fixer.js';
import { defaults } from '../src/config.js';
import { branch, git, repo } from '../src/tools/git.js';
import { issues } from '../src/simulation/issues.js';
import { night } from '../src/workflow/night.js';
import { loadMemory } from '../src/workflow/memory.js';
import { withRetries } from '../src/workflow/operations.js';
import { sample, testDir } from './sample.js';

test('Omega hands off all three issues, rejects the boundary regression and continues', async t => {
  const dir = testDir(t);
  await night(dir, { id: 'full', started: new Date().toISOString(), limits: defaults });
  const evidence = issues.map(issue => JSON.parse(readFileSync(join(dir, 'evidence', `${issue.id}.json`), 'utf8')));
  assert.deepEqual(evidence.map(item => item.status), ['accepted', 'rejected', 'accepted']);
  assert.deepEqual(evidence.map(item => item.before.passed), [5, 5, 5]);
  assert.deepEqual(evidence.map(item => item.after.passed), [5, 4, 5]);
  assert.deepEqual(evidence[1].after.failed, ['admission includes age 18']);
  assert.equal((await (await loadMemory(dir)).list()).length, 3);
  const events = readFileSync(join(dir, 'events.jsonl'), 'utf8').trim().split('\n').map(line => JSON.parse(line));
  assert.equal(events.filter(event => event.kind === 'handoff').length, 12);
  const finished = events.filter(e => e.kind === 'workflow.step.finished').map(e => e.nodeId);
  assert.deepEqual(events.filter(e => e.kind === 'checkpoint' && e.phase === 'after_superstep').map(e => e.completed), finished);
  assert.match(readFileSync(join(dir, 'morning-report.md'), 'utf8'), /Post-fix tests failed or incomplete: admission includes age 18/);
});

test('resume after baseline: a branch conflict fails only its own issue', async t => {
  const { dir, base } = await sample(t);
  git(repo(dir), 'branch', branch(issues[0]), base);
  const limits = { ...defaults, maxFixes: 1 };
  await night(dir, { id: 'conflict', started: new Date().toISOString(), limits }, 'baseline1');
  await night(dir);
  const report = readFileSync(join(dir, 'morning-report.md'), 'utf8');
  assert.match(report, /Unexpected branch/);
  assert.match(report, /NC-003.*5\/5/);
});

test('the accepted-fix cap routes straight to the Reporter', async t => {
  const dir = testDir(t);
  const limits = { ...defaults, maxFixes: 1 };
  await night(dir, { id: 'cap', started: new Date().toISOString(), limits });
  const report = readFileSync(join(dir, 'morning-report.md'), 'utf8');
  assert.match(report, /Issues attempted: 1/);
  assert.match(report, /Fix limit reached/);
  assert.doesNotMatch(report, /NC-002/);
});

test('only temporary failures retry, with two retries and a night deadline', async t => {
  const dir = testDir(t);
  mkdirSync(join(dir, 'evidence'));
  const run = { id: 'retry', limits: defaults, started: new Date().toISOString() };
  let attempts = 0;
  await assert.rejects(withRetries(dir, run, 'probe', async () => {
    attempts++;
    throw new TemporaryFailure('test timeout');
  }), TemporaryFailure);
  assert.equal(attempts, 3);
  let resumedAttempts = 0;
  await assert.rejects(withRetries(dir, run, 'probe', async () => {
    resumedAttempts++;
    throw new TemporaryFailure('still unavailable');
  }), TemporaryFailure);
  assert.equal(resumedAttempts, 1);
  await assert.rejects(withRetries(dir, run, 'permanent', async () => {
    attempts++;
    throw new Error('unsafe');
  }), /unsafe/);
  assert.equal(attempts, 4);
  await assert.rejects(withRetries(dir, { ...run, limits: { ...defaults, nightTimeout: 0 } }, 'expired', async () => ++attempts), /time limit/);
  assert.equal(attempts, 4);
});
