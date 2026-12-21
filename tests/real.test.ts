import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { LocalSonarJsSource } from '../src/real/local.js';
import { describeAttempt } from '../src/real/report.js';
import { accounting, classify, prompt } from '../src/real/tirion.js';
import { plan, type Target } from '../src/real/target.js';
import { scanProblem } from '../src/tools/proof.js';
import { hiding, patchLines, protectedPath } from '../src/tools/safety.js';
import { testDir } from './sample.js';

test('reviewer 00587a77 redacted result: distinguish subscription estimates, turn and whole session', () => {
  const data = JSON.parse(readFileSync('tests/fixtures/tirion-result.json', 'utf8'));
  const bill = accounting(data, 20846);
  assert.equal(bill.costUSD, 0.090686);
  assert.equal(bill.sessionUsage?.subscriptionMicros, 90686);
  assert.equal(bill.durationMs, 20846);
  const text = describeAttempt({ ...bill, session: 'stub', exit: 0, reason: 'done', limit: false, resultFile: 'stub.json' });
  assert.match(text, /gpt-6.3-astra; 3 steps; 20846 ms wall/);
  assert.match(text, /28805 input, 256 output, 17500 cached input/);
  assert.match(text, /0.090471 \(local estimate, covered by subscription\)/);
  delete data.usage.session;
  assert.equal(accounting(data, 1).costUSD, 0.090471);
  assert.equal(accounting({}, 1).costUSD, undefined);
});

const target: Target = { path: '.', revision: 'HEAD', install: ['node', '-v'], test: ['node', '--test'],
  reporter: 'node-tap', checks: {}, allowedRules: ['S1488', 'S3776'], diffBudget: 40 };

test('Local SonarJS scans real syntax and Planner excludes unsafe, duplicate and uncovered candidates', t => {
  const dir = testDir(t);
  const file = 'index.js';
  writeFileSync(join(dir, file), 'export function square(x) {\n  const y = x*x;\n  return y;\n}\n');
  const scanner = new LocalSonarJsSource(dir);
  const before = scanner.scan(file);
  const issue = before.find(f => f.rule === 'S1488')!;
  assert.equal(issue.source, 'local');
  const decisions = plan([issue, { ...issue, id: 'duplicate' }, { ...issue, file: 'test/index.js' },
    { ...issue, rule: 'S3776' }, { ...issue, file: 'other.js' }, { ...issue, unsafe: 'hotspot' }], target, { [file]: [issue.line] }, 4);
  assert.equal(decisions.filter(d => d.chosen).length, 1);
  assert.equal(new Set(decisions.map(d => d.reason)).size, 6);
  writeFileSync(join(dir, file), 'export function square(x) {\n  return x*x;\n}\n');
  const after = scanner.scan(file);
  const lines = { added: [2], removed: [2, 3] };
  assert.equal(scanProblem({ before, after, original: issue }, lines), undefined);
  assert.match(scanProblem({ before, after: before, original: issue }, lines)!, /remains/);
});

test('Tirion prompt and exit classification do not trust claims of success', () => {
  assert.match(prompt({ file: 'a.js', rule: 'S1488', message: 'Inline', line: 2 }), /do not stage, commit/i);
  assert.equal(classify(0, ''), 'done');
  assert.equal(classify(1, ''), 'Tirion failed (exit 1)');
  assert.equal(classify(75, ''), 'connection lost');
  assert.match(classify(143, ''), /timeout/);
  for (const text of ['usage limit', 'quota', 'authentication failed', 'Choose primary credentials', 'Unauthorized']) {
    assert.equal(classify(75, text), 'model limit reached');
  }
});

test('Patch checks reject protected paths, multiline hiding and count both sides of every hunk', () => {
  for (const file of ['../x.js', '.ci/x.js', 'a.test.js', 'test/x.js', 'vite.config.ts', 'config.js', 'vendor/x.js']) {
    assert.ok(protectedPath(file));
  }
  assert.deepEqual(patchLines('--- a/x\n+++ b/x\n@@ -2 +2 @@\n-abc\n+def\n@@ -8 +8 @@\n-x\n+y'),
    { added: [2, 8], removed: [2, 8] });
  for (const text of ['process.exit(0)', '// fn();', 'try {} catch {\n return false;\n}', 'x as any', 't.skip()', '/* @ts-expect-error */']) {
    assert.ok(hiding(text, 'x.ts', [1]));
  }
});
