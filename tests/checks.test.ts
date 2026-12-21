import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import test from 'node:test';
import { compilerOutput, lintOutput, relativeCheck } from '../src/real/checks.js';

const failure = { name: 'lint', ok: false, detail: 'exit 1' };
const success = { ...failure, ok: true, detail: 'pass' };
const file = 'src/a.js';

test('pre-existing lint errors compare as multisets per file, without storing source or fixes', () => {
  const row = { filePath: resolve(file), errorCount: 1, source: 'private code', messages: [
    { severity: 2, ruleId: 'unused', message: 'unused x', fix: { text: 'private code' } },
  ] };
  const { files, evidence } = lintOutput(process.cwd(), JSON.stringify([row]));
  assert.doesNotMatch(JSON.stringify(evidence), /private code/);
  const prior = { ...failure, diagnostics: files };
  const unchanged = relativeCheck(prior, prior, file);
  assert.equal(unchanged.ok, true);
  assert.match(unchanged.detail, /pre-existing failure/);
  const added = relativeCheck(prior, { ...failure, diagnostics: { [file]: [...files[file]!, ...files[file]!] } }, file);
  assert.equal(added.ok, false);
  assert.match(added.detail, /new errors/);
  assert.equal(relativeCheck(prior, success, file).ok, true);
  assert.equal(relativeCheck(success, failure, file).ok, false);
});

test('unmatched globs, build failures, missing inventory and unparseable files require human review', () => {
  const cases: (Record<string, null> | undefined)[] = [undefined, {}, { [file]: null }];
  for (const diagnostics of cases) {
    const check = { ...failure, diagnostics };
    const compared = relativeCheck(check, check, file);
    assert.equal(compared.human, true);
    assert.equal(compared.ok, false);
    assert.match(compared.detail, /no comparable/);
  }
  assert.equal(relativeCheck(undefined, success, file).human, true);
  assert.throws(() => lintOutput('.', '[]'), /inventory/);
  assert.deepEqual(compilerOutput('.', 'src/a.js(1,2): error TS123: unknown')?.[file], ['TS123: unknown']);
  assert.equal(compilerOutput('.', 'src/a.js(1,2): error TS123: unknown\nfailed build'), undefined);
});
