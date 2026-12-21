import assert from 'node:assert/strict';
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { baseline, verify } from '../src/agents/verifier.js';
import { issues } from '../src/simulation/issues.js';
import { prepareTree, repo } from '../src/tools/git.js';
import { runTests } from '../src/tools/tests.js';
import { sample } from './sample.js';
import { fileURLToPath } from 'node:url';
import { tirion } from '../src/real/tirion.js';

test('Omega stub: empty runtime directories are recorded; files are retained for human review', async t => {
  const { dir, base } = await sample(t);
  const issue = issues[2];
  const before = baseline(dir, base, 10000);
  const root = prepareTree(dir, issue, base);
  mkdirSync(join(dir, 'evidence'));
  const [attempt] = await tirion(dir, root, { ...issue, rule: 'simulated', message: issue.title, line: 2 }, 0,
    Date.now() + 30000, [process.execPath, fileURLToPath(new URL('stub-fixer.js', import.meta.url))]);
  assert.equal(attempt.reason, 'done');
  const check = () => verify(dir, issue, base, before, 10000);
  const accepted = check();
  assert.equal(accepted.status, 'accepted');
  assert.deepEqual(accepted.checks?.find(c => c.name === 'Fixer artifacts')?.raw, { files: [], removed: ['.agents', '.tirion'] });
  for (const name of ['.tirion/log.txt', '.agents/hidden/source.ts']) {
    const path = join(root, name);
    mkdirSync(join(path, '..'), { recursive: true });
    writeFileSync(path, 'review me');
    const held = check();
    assert.equal(held.status, 'needs-human');
    assert.ok(held.reason.includes(name));
    assert.ok(existsSync(path));
  }
});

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
