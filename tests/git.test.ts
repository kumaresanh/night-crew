import assert from 'node:assert/strict';
import test from 'node:test';
import { sample } from './sample.js';
import { issues } from '../src/simulation/issues.js';
import { branch, git, prepareRepo, prepareTree, repo } from '../src/tools/git.js';

test('Git reuses only owned worktrees on fixed branches from the original commit', async t => {
  const { dir, base } = await sample(t);
  const first = prepareTree(dir, issues[0], base);
  assert.equal(prepareTree(dir, issues[0], base), first);
  assert.notEqual(prepareTree(dir, issues[1], base), first);
  git(repo(dir), 'branch', branch(issues[2]), base);
  assert.throws(() => prepareTree(dir, issues[2], base), /Unexpected branch/);
  assert.equal(await prepareRepo(dir), base);
  assert.equal(git(repo(dir), 'remote'), '');
});
