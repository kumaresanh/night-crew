import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { builtinProof, parserMessage } from '../src/tools/builtins.js';
import { groupCounts } from '../src/real/commands.js';
import { LocalSonarJsSource } from '../src/real/local.js';
import { plan, safety, loadTarget } from '../src/real/target.js';
import { testDir } from './sample.js';

test('local rules are SonarJS suggestions; Cloud S2871 is a problem rule', () => {
  const plugin = createRequire(resolve('tools/sonar/package.json'))('eslint-plugin-sonarjs');
  const rules = Object.values<{ meta: { type: string; docs: { url: string } } }>(plugin.rules);
  const suggestions = rules.filter(r => r.meta.type === 'suggestion').map(r => r.meta.docs.url.match(/S\d+/)?.[0]);
  for (const rule of safety) assert.ok(suggestions.includes(rule), rule);
  for (const target of ['decimal', 'css-tree', 'fast-xml-parser']) {
    const config = loadTarget(target);
    for (const rule of config.localFallbackRules ?? config.allowedRules) assert.ok(safety.includes(rule));
    if (target === 'css-tree') {
      assert.deepEqual(config.allowedRules, ['S2871', 'S7773']);
      assert.ok(rules.some(r => r.meta.type === 'problem' && r.meta.docs.url.includes('S2871')));
    }
  }
});

test('css-tree selects S2871 only from Cloud and retains local fallback rules and scope', () => {
  const target = loadTarget('css-tree');
  const chosen = (source: 'local' | 'cloud', rule: string, file = 'lib/a.js') => {
    const issue = { id: 'key', file, line: 1, message: 'test', rule, severity: 'MAJOR', source };
    return plan([issue], target, { [file]: [1] }, 1)[0].chosen;
  };
  assert.ok(chosen('cloud', 'S2871'));
  assert.ok(!chosen('cloud', 'S2871', 'lib/__tests/exports.js'));
  assert.ok(!chosen('local', 'S2871'));
  for (const rule of ['S1488', 'S1066', 'S1854', 'S1871', 'S4624', 'S1121']) {
    assert.ok(chosen('local', rule));
    assert.ok(!chosen('cloud', rule));
  }
});

test('Cloud parser rule accepts only exact, unshadowed parseInt/parseFloat replacements', t => {
  const target = loadTarget('css-tree'), file = 'lib/a.js', root = testDir(t);
  const allowed = (name: string) => plan([{ id: 'k', file, rule: 'S7773', message: parserMessage(name), severity: 'MINOR', source: 'cloud', line: 1 }],
    target, { [file]: [1] }, 1)[0].chosen;
  for (const name of ['isNaN', 'isFinite']) assert.ok(!allowed(name));
  for (const name of ['parseInt', 'parseFloat']) {
    assert.ok(allowed(name));
    const before = `export function f(x) { return ${name}(x, 16); }`;
    const after = before.replace(name, `Number.${name}`);
    assert.ok(builtinProof(file, before, after, 'S7773'));
    assert.ok(!builtinProof(file, before, after.replace('16', '10'), 'S7773'));
    for (const shadow of [name, 'Number']) {
      const prefix = `const ${shadow} = custom;`;
      assert.ok(!builtinProof(file, prefix + before, prefix + after, 'S7773'));
    }
    const scan = (text: string) => {
      writeFileSync(join(root, 'a.js'), text);
      return new LocalSonarJsSource(root).scan('a.js', 'S7773').filter(f => f.rule === 'S7773');
    };
    assert.equal(scan(before)[0].message, parserMessage(name));
    assert.equal(scan(after).length, 0);
  }
});

test('Object.keys proof rejects locale, reversed order, shadowing and extra edits', () => {
  const before = 'function names(x) { return Object.keys(x).sort(); }';
  const compare = '(a, b) => { if (a < b) { return -1; } return a > b ? 1 : 0; }';
  const after = before.replace('sort()', `sort(${compare})`);
  assert.ok(builtinProof('a.js', before, after, 'S2871'));
  const direct = after.replace(compare, '(a, b) => Number(a > b) - Number(a < b)');
  assert.ok(builtinProof('a.js', before, direct, 'S2871'));
  assert.ok(!builtinProof('a.js', before.replace('(x)', '(x,Number)'), direct.replace('(x)', '(x,Number)'), 'S2871'));
  for (const bad of [after.replace('<', '>'), after.replace(compare, '(a,b) => a.localeCompare(b)'), after + 'f();']) {
    assert.ok(!builtinProof('a.js', before, bad, 'S2871'));
  }
  assert.ok(!builtinProof('a.js', before.replace('(x)', '(x,Object)'), after.replace('(x)', '(x,Object)'), 'S2871'));
});

test('severity override requires explicit consent and a supported proof path', () => {
  const target = loadTarget('css-tree');
  const issue = { id: 'key', file: 'lib/a.js', line: 1, message: 'sort', rule: 'S2871', severity: 'CRITICAL', source: 'cloud' as const };
  const coverage = { [issue.file]: [1] };
  for (const severity of ['CRITICAL', 'BLOCKER']) {
    const [decision] = plan([{ ...issue, severity }], target, coverage, 1);
    assert.ok(decision.chosen);
    assert.match(decision.reason, /severity override: explicitly allowed rule/);
  }
  const fallback = { ...issue, rule: 'S1488', source: 'local' as const };
  assert.equal(plan([fallback], target, coverage, 1)[0].reason, 'Severity requires human review');
  assert.ok(plan([fallback], { ...target, allowedRules: ['S1488'] }, coverage, 1)[0].chosen);
  assert.ok(!plan([{ ...issue, rule: 'S9999' }], { ...target, allowedRules: ['S9999'] }, coverage, 1)[0].chosen);
  assert.ok(!plan([issue], target, {}, 1)[0].chosen);
});

test('formatting comes last and cannot consume more than two slots', () => {
  const target = loadTarget('fast-xml-parser');
  const issues = ['S3723', 'S3723', 'S3723', 'S1066', 'S1854'].map((rule, i) => ({
    id: `id${i}`, file: `src/a${i}.js`, rule, message: 'test', severity: 'MINOR', source: 'local' as const, line: 1,
  }));
  const coverage = Object.fromEntries(issues.map(i => [i.file, [1]]));
  const decisions = plan(issues, target, coverage, 8);
  assert.deepEqual(decisions.filter(d => d.chosen).map(d => d.issue.rule), ['S1066', 'S1854', 'S3723', 'S3723']);
  assert.equal(decisions.at(-1)?.reason, 'Formatting cap');
});

test('assignment extraction is limited to the first argument in a direct return call', t => {
  const root = testDir(t);
  writeFileSync(join(root, 'a.js'), `function f(x) { return g(x = Number(x), x); }
function h(x) { return g(false, x = Number(x)); }`);
  const assignments = new LocalSonarJsSource(root).scan('a.js').filter(i => i.rule === 'S1121');
  assert.equal(assignments.length, 2);
  assert.ok(!assignments[0].unsafe && assignments[1].unsafe);
});

test('named group counts require a complete matching assertion inventory', () => {
  const stdout = ' Testing sqrt... 10 of 10 tests passed in 3 ms\n In total, 10 of 10 tests passed in 0.1 secs.\n';
  const result = { stdout, status: 0, stderr: '', coverage: {}, elapsedMs: 10 };
  assert.deepEqual(groupCounts(result).names, ['sqrt (10 assertions)']);
  assert.equal(groupCounts(result).ok, true);
  assert.equal(groupCounts({ ...result, stdout: stdout.replace('10 of', '9 of') }).ok, false);
  assert.equal(groupCounts({ ...result, stdout: stdout.split('\n')[1] }).ok, false);
});
