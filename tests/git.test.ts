import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test, { type TestContext } from 'node:test';
import { sample } from './sample.js';
import { issues } from '../src/simulation/issues.js';
import { branch, git, prepareRepo, prepareTree, repo, tree } from '../src/tools/git.js';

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

const issue = issues[1];

async function ownedBranch(t: TestContext) {
  const { dir, base } = await sample(t);
  const path = tree(dir, issue);
  mkdirSync(path, { recursive: true });
  writeFileSync(`${path}.owner`, base);
  git(repo(dir), 'branch', branch(issue), base);
  return { dir, base, path };
}

async function brokenAdd(t: TestContext, lock = 'initializing') {
  const state = await ownedBranch(t);
  const { dir, path } = state;
  const admin = join(repo(dir), '.git', 'worktrees', issue.id);
  mkdirSync(join(admin, 'refs'), { recursive: true });
  writeFileSync(join(admin, 'commondir'), '../..\n');
  writeFileSync(join(admin, 'gitdir'), `${join(path, '.git')}\n`);
  writeFileSync(join(admin, 'locked'), `${lock}\n`);
  writeFileSync(join(path, '.git'), `gitdir: ${admin}\n`);
  return { ...state, admin };
}

test('prepareTree recreates an initializing worktree without HEAD or index', async t => {
  const { dir, base, path } = await brokenAdd(t);
  assert.equal(prepareTree(dir, issue, base), path);
  assert.equal(git(path, 'rev-parse', 'HEAD'), base);
  assert.equal(git(path, 'branch', '--show-current'), branch(issue));
});

test('prepareTree recovers when only the initializing admin directory remains', async t => {
  const { dir, base, path } = await brokenAdd(t);
  rmSync(path, { recursive: true });
  assert.equal(prepareTree(dir, issue, base), path);
});

test('prepareTree replaces a partial checkout while Git is initializing', async t => {
  const { dir, base } = await sample(t);
  const path = prepareTree(dir, issue, base);
  writeFileSync(join(repo(dir), '.git', 'worktrees', issue.id, 'locked'), 'initializing\n');
  rmSync(join(path, issue.file));
  assert.equal(prepareTree(dir, issue, base), path);
  assert.equal(git(path, 'status', '--porcelain'), '');
  assert.equal(readFileSync(join(path, issue.file), 'utf8'), readFileSync(join(repo(dir), issue.file), 'utf8'));
});

test('prepareTree preserves a broken worktree locked for another reason', async t => {
  const { dir, base, path, admin } = await brokenAdd(t, 'maintenance');
  assert.throws(() => prepareTree(dir, issue, base));
  assert.equal(readFileSync(join(path, '.git'), 'utf8'), `gitdir: ${admin}\n`);
  assert.equal(readFileSync(join(admin, 'locked'), 'utf8'), 'maintenance\n');
});

test('prepareTree preserves a foreign non-empty directory', async t => {
  const { dir, base, path } = await ownedBranch(t);
  const file = join(path, 'foreign');
  writeFileSync(file, 'keep');
  assert.throws(() => prepareTree(dir, issue, base));
  assert.equal(readFileSync(file, 'utf8'), 'keep');
});

test('prepareTree recovers an empty directory without admin metadata', async t => {
  const { dir, base, path } = await ownedBranch(t);
  assert.equal(prepareTree(dir, issue, base), path);
});

test('prepareTree preserves both directories when gitdir points elsewhere', async t => {
  const { dir, base, path, admin } = await brokenAdd(t);
  writeFileSync(join(admin, 'gitdir'), join(repo(dir), '.git'));
  assert.throws(() => prepareTree(dir, issue, base), /Mismatched worktree gitdir/);
  assert.equal(readFileSync(join(path, '.git'), 'utf8'), `gitdir: ${admin}\n`);
  assert.equal(readFileSync(join(admin, 'locked'), 'utf8'), 'initializing\n');
});
