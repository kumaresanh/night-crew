import assert from 'node:assert/strict';
import test from 'node:test';
import { runFixer, TemporaryFailure } from '../src/agents/fixer.js';
import { pickIssue } from '../src/agents/planner.js';
import { git, prepareTree, repo } from '../src/tools/git.js';
import { sample } from './sample.js';

test('Planner respects completed issues and the accepted-fix cap', () => {
  assert.equal(pickIssue(['NC-001'], 0, 3)?.id, 'NC-002');
  assert.equal(pickIssue(['NC-001'], 1, 1), undefined);
});

test('supervised simulated edit is safe to retry and leaves baseline clean', async t => {
  const { dir, base } = await sample(t);
  const issue = pickIssue([], 0, 3)!;
  const worktree = prepareTree(dir, issue, base);
  const first = await runFixer(dir, issue, base, 10000);
  assert.equal(first.action, 'simulated edit applied');
  const diff = git(worktree, 'diff');
  assert.match(diff, /\+  return enabled === true;/);
  const second = await runFixer(dir, issue, base, 10000);
  assert.equal(second.action, 'simulated edit already present');
  assert.equal(git(worktree, 'diff'), diff);
  assert.equal(git(repo(dir), 'status', '--porcelain'), '');
  await assert.rejects(runFixer(dir, issue, base, 1), TemporaryFailure);
});
