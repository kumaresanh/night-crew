import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { defaults } from '../src/config.js';
import { targetTests } from '../src/real/commands.js';
import { LocalSonarJsSource } from '../src/real/local.js';
import { performTarget, verifyTarget } from '../src/real/operations.js';
import { record } from '../src/real/prepare.js';
import type { Target } from '../src/real/target.js';
import { checkout, scratch } from '../src/real/worktree.js';
import { git } from '../src/tools/git.js';
import { night } from '../src/workflow/night.js';
import { testDir } from './sample.js';

// No paid model: inject a patch, not a Fixer response, at the real verification boundary.
test('real adapter isolates verification, publishes one local commit, and resumes without duplicating it', async t => {
  const dir = testDir(t), path = join(dir, 'project'), id = crypto.randomUUID();
  t.after(() => rmSync(scratch(id, ''), { recursive: true, force: true, maxRetries: 3 }));
  mkdirSync(path);
  mkdirSync(join(dir, 'evidence'));
  git(path, 'init', '-b', 'main');
  const file = 'math.mjs';
  writeFileSync(join(path, file), 'export function square(x) {\n  const y = x * x;\n  return y;\n}\n');
  writeFileSync(join(path, 'math.test.mjs'), `import test from 'node:test';
import assert from 'node:assert/strict';
import { square } from './math.mjs';
test('squares negatives', () => assert.equal(square(-2), 4));\n`);
  git(path, 'add', '.');
  git(path, 'commit', '-m', 'Fixture');
  const revision = git(path, 'rev-parse', 'HEAD');
  const target: Target = { path, revision, checks: { syntax: ['node', '--check', file] }, diffBudget: 6,
    install: ['node', '--version'], test: ['node', '--test', '--test-reporter=tap', 'math.test.mjs'],
    reporter: 'node-tap', allowedRules: ['S1488'] };
  const run = { id, target, limits: defaults, started: new Date().toISOString() };
  const issue = new LocalSonarJsSource(path).scan(file).find(i => i.rule === 'S1488')!;
  const before = targetTests(path, target, 15000);
  assert.ok(before.ok, JSON.stringify(before.raw));
  record(dir, 'baseline.json', before);
  record(dir, 'plan.json', { decisions: [{ issue, chosen: true }] });
  const root = checkout(target, id, `edit-${issue.id}`);
  writeFileSync(join(root, file), 'export function square(x) {\n  return x * x;\n}\n');
  const extra = join(root, 'untracked.js');
  writeFileSync(extra, '');
  assert.equal(verifyTarget(dir, run, issue).status, 'rejected');
  rmSync(extra);
  const packet = { base: revision, phase: 'verify' as const, issue: issue.id, completed: [] };
  const proof = await performTarget(dir, run, packet);
  const [summary] = proof.completed;
  assert.equal(summary.status, 'accepted', summary.reason);
  assert.equal(git(path, 'rev-parse', `${summary.branch}^`), revision);
  assert.equal(git(path, 'rev-parse', 'HEAD'), revision);
  assert.deepEqual(await performTarget(dir, run, packet), proof);
  assert.equal(git(path, 'remote'), '');
  assert.match(readFileSync(join(dir, `evidence/${issue.id}.json`), 'utf8'), /gate not checked/);

  const next = testDir(t), nextId = crypto.randomUUID();
  t.after(() => rmSync(scratch(nextId, ''), { recursive: true, force: true, maxRetries: 3 }));
  assert.equal(await night(next, { ...run, id: nextId }), 'succeeded');
  assert.match(readFileSync(join(next, 'morning-report.html'), 'utf8'), /No supervised smoke receipt/);
  assert.match(readFileSync(join(next, 'morning-report.md'), 'utf8'), /not attempted/);
});
