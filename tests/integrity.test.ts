import assert from 'node:assert/strict';
import { mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { git, repo } from '../src/tools/git.js';
import { guardedTests, slowdown, TestIntegrityError } from '../src/tools/integrity.js';
import { sample, testDir } from './sample.js';

function write(root: string, file: string, text: string) {
  const path = join(root, file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
}

function rejectsChange(root: string, action: () => void) {
  assert.throws(() => guardedTests(root, action), error =>
    error instanceof TestIntegrityError && /tests or config modified while running/.test(error.message));
}

test('guard compares against the installed, already dirty worktree, not HEAD', async t => {
  const { dir } = await sample(t);
  const root = repo(dir);
  write(root, '.gitignore', 'node_modules/\n');
  write(root, 'greeting.ts', 'candidate');
  write(root, 'sample.test.ts', 'already modified');
  write(root, 'node_modules/lib/package.json', '{}');
  const result = { ok: true };
  assert.equal(guardedTests(root, () => {
    write(root, 'node_modules/lib/package.json', '{"private":true}');
    return result;
  }), result);
  const failure = new Error('test runner failed');
  assert.throws(() => guardedTests(root, () => { throw failure; }), error => error === failure);
  rejectsChange(root, () => write(root, 'sample.test.ts', 'modified again'));
  rejectsChange(root, () => git(root, 'add', 'greeting.ts'));
  rejectsChange(root, () => write(root, 'unexpected.txt', 'new file'));
});

test('guard hashes ignored suite helpers, fixtures, colocated tests, configs and manifests', t => {
  const root = testDir(t);
  git(root, 'init');
  write(root, '.gitignore', '*\n');
  for (const file of ['lib/__tests/helpers/setup.js', 'spec/parserSpec.js', 'test/methods/abs.js',
    'tests/data/input.xml', 'src/__tests__/case.js', 'src/unit.test.ts', 'src/unit.spec.mjs',
    '.mocharc.json', 'spec/support/jasmine.json', 'vitest.config.ts', 'tsconfig.build.json',
    '.env', 'config/options.json', 'package.json', 'packages/lib/package.json']) {
    write(root, file, 'before');
    rejectsChange(root, () => write(root, file, 'after!'));
  }
  assert.equal(git(root, 'status', '--porcelain'), '');
});

test('ignored additions, renames and deletions are detected even on runner failure', t => {
  const root = testDir(t);
  git(root, 'init');
  write(root, '.gitignore', 'spec/\n');
  rejectsChange(root, () => write(root, 'spec/a.js', 'case'));
  rejectsChange(root, () => renameSync(join(root, 'spec/a.js'), join(root, 'spec/b.js')));
  const failure = new Error('runner crashed');
  assert.throws(() => guardedTests(root, () => {
    rmSync(join(root, 'spec/b.js'));
    throw failure;
  }), error => error instanceof TestIntegrityError && error.cause === failure);
});

test('slowdown requires both strict thresholds relative to the baseline median in ms', () => {
  const times = [9000, 100, 3000];
  assert.equal(slowdown(times, 6000), undefined);
  assert.match(slowdown(times, 6001)!, /6001 ms.*3000 ms/);
  assert.deepEqual(times, [9000, 100, 3000]);
  assert.equal(slowdown([1500, 500], 3000), undefined);
  assert.match(slowdown([1500, 500], 3001)!, /3001 ms.*1000 ms/);
  assert.equal(slowdown([], 9000), undefined);
});
