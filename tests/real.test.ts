import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { LocalSonarJsSource } from '../src/real/local.js';
import { describeAttempt } from '../src/real/report.js';
import { accounting, classify, prompt } from '../src/real/tirion.js';
import { plan, type Target } from '../src/real/target.js';
import { git } from '../src/tools/git.js';
import { behaviour } from '../src/tools/behaviour.js';
import { reviewPatch, scanProblem } from '../src/tools/proof.js';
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

test('installed SonarJS reproduces S2871 on Object.keys and clears it only after a comparator', t => {
  const root = testDir(t), file = 'sort.js';
  const scan = (comparator: string) => {
    writeFileSync(join(root, file), `export function keys(types) { return Object.keys(types).sort(${comparator}); }`);
    return new LocalSonarJsSource(root).scan(file, 'S2871');
  };
  const before = scan('');
  const original = before.find(i => i.rule === 'S2871');
  assert.ok(original, JSON.stringify(before));
  const lines = { removed: [1], added: [1] };
  assert.match(scanProblem({ original, before, after: before }, lines)!, /remains/);
  const after = scan('(a, b) => { if (a < b) { return -1; } return a > b ? 1 : 0; }');
  assert.equal(scanProblem({ original, before, after }, lines), undefined);
});

test('unreproduced Cloud findings cannot hide new local issues', () => {
  const original = { source: 'cloud' as const, rule: 'S2871', line: 1, message: 'Cloud diagnosis' };
  const check = (after: typeof original[]) => scanProblem({ original, before: [], after }, { removed: [1], added: [1] });
  assert.match(check([])!, /not reproduced locally/);
  assert.match(check([original])!, /remains/);
  assert.match(check([{ ...original, rule: 'S1481' }])!, /New issue/);
});

test('S1066 rescan allows lower complexity only at the same mapped declaration', () => {
  const original = { rule: 'S1066', line: 222, message: 'Merge this if statement.' };
  const complexity = (score: number, line = 92) => ({ rule: 'S3776', line,
    message: `Refactor this function to reduce its Cognitive Complexity from ${score} to the 15 allowed.` });
  const check = (before: ReturnType<typeof complexity>[], after: ReturnType<typeof complexity>[]) =>
    scanProblem({ original, before: [original, ...before], after }, { removed: [222, 223], added: [222] });
  assert.equal(check([complexity(167)], [complexity(163)]), undefined);
  assert.equal(check([complexity(163, 240)], [complexity(163, 239)]), undefined);
  assert.match(check([complexity(163)], [complexity(167)])!, /New issue: S3776/);
  assert.match(check([], [complexity(163)])!, /New issue: S3776/);
  assert.match(check([complexity(167)], [complexity(163, 93)])!, /New issue: S3776/);
});

test('S1128: removing one unused binding preserves its same-line neighbour and module effects', t => {
  const root = testDir(t), file = 'OptionsBuilder.js';
  const source = `import { COMMON_HTML, CURRENCY } from '@nodable/entities';\n`;
  const patch = source.replace('COMMON_HTML, ', '');
  git(root, 'init', '-b', 'main');
  writeFileSync(join(root, file), source);
  git(root, 'add', '.');
  git(root, 'commit', '-m', 'Imports');
  const scanner = new LocalSonarJsSource(root);
  const before = scanner.scan(file);
  const original = before.find(f => f.message.includes('COMMON_HTML'))!;
  writeFileSync(join(root, file), patch);
  const after = scanner.scan(file);
  assert.ok(after.some(f => f.message.includes('CURRENCY')));
  const suite = { elapsedMs: 10, passed: 1, names: ['fixture'], failed: [], ok: true, coverage: { [file]: [1] } };
  const result = reviewPatch({ root, file, base: 'HEAD', budget: 2, before: suite, tests: () => suite,
    scope: () => undefined, commands: () => [], scan: () => ({ before: [...before].reverse(), original, after }) });
  assert.equal(result.status, 'accepted', result.reason);
  for (const extra of [original, after[0], { ...original, message: 'another unused import' }]) {
    assert.ok(scanProblem({ before, original, after: [...after, extra] }, { added: [1], removed: [1] }));
  }
  const use = 'export const data = { COMMON_HTML };';
  assert.match(behaviour(file, source + use, patch + use, suite, 'S1128').difference!, /referenced/);
  assert.match(behaviour(file, `import 'effects';`, '', suite, 'S1128').reason!, /not proven/);
});

test('S2871 prompt preserves default sort semantics rather than locale or numeric order', () => {
  const issue = { file: 'a.js', rule: 'S2871', message: 'Use localeCompare', line: 1 };
  const text = prompt(issue);
  for (const instruction of ['UTF-16 code units', 'undefined last', 'Never use localeCompare', 'For string arrays',
    'a < b ? -1 : a > b ? 1 : 0', 'Only when elements may not be strings', 'String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0']) {
    assert.ok(text.includes(instruction), instruction);
  }
  assert.doesNotMatch(prompt({ ...issue, rule: 'S1488' }), /localeCompare/);
});

test('Fixer prompt covers cascading smells without expanding scope', () => {
  const instructions = prompt({ file: 'a.js', rule: 'S1854', message: 'Dead store', line: 4 });
  assert.match(instructions, /does not trigger the same rule on nearby code/);
  assert.match(instructions, /Remove the chain of dead stores, unused variables or unused imports/);
  assert.match(instructions, /single file and the diff budget/);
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
