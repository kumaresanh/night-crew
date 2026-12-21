import assert from 'node:assert/strict';
import { appendFileSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { baseline, verify } from '../src/agents/verifier.js';
import { issues } from '../src/simulation/issues.js';
import { prepareTree, repo } from '../src/tools/git.js';
import { runTests } from '../src/tools/tests.js';
import { sample } from './sample.js';

test('Verifier independently checks real tests, exact scope and missing evidence', async t => {
  const { dir, base } = await sample(t);
  const issue = issues[2];
  const before = baseline(dir, base, 10000);
  assert.equal(before.passed, 5);
  const path = prepareTree(dir, issue, base);
  const check = () => verify(dir, issue, base, before, 10000);
  assert.equal(check().status, 'rejected');
  const file = join(path, issue.file);
  const good = readFileSync(file, 'utf8').replace('let ', 'const ');
  writeFileSync(file, good);
  assert.equal(check().status, 'accepted');
  assert.equal(verify(dir, issue, base, { ...before, ok: false }, 10000).status, 'needs-human');
  appendFileSync(file, '\ntry {} catch {}');
  assert.match(check().reason, /hidden errors/);
  writeFileSync(file, good);
  const extra = join(path, 'other.ts');
  writeFileSync(extra, '');
  assert.match(check().reason, /unrelated/);
  rmSync(extra);
  const tests = join(path, 'sample.test.ts');
  const original = readFileSync(tests, 'utf8');
  for (const edit of [original.replace('test(', 'test.skip('), original.replace('isActive(true)', 'true')]) {
    writeFileSync(tests, edit);
    assert.match(check().reason, /Protected test/);
  }
  rmSync(tests);
  assert.match(check().reason, /Deleted/);
  assert.throws(() => runTests(repo(dir), 1), /ETIMEDOUT/);
});
