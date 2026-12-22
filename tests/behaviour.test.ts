import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { deserialize, serialize } from 'node:v8';
import { baseline } from '../src/agents/verifier.js';
import { targetTests } from '../src/real/commands.js';
import type { Target } from '../src/real/target.js';
import { behaviour } from '../src/tools/behaviour.js';
import { observedBaseline, type TestSummary } from '../src/tools/tests.js';
import { sample, testDir } from './sample.js';

function evidence(file: string, calls: Record<string, unknown[][]>): TestSummary {
  const observations = Object.fromEntries(Object.entries(calls).map(([key, rows]) =>
    [JSON.stringify([file, key]), rows.map(args => serialize(args).toString('base64'))]));
  return { passed: 1, names: ['example'], failed: [], ok: true, observations };
}

test('structural proof inlines only single-use adjacent returns, even with module dependencies', () => {
  const init = `Object.assign(createCustomError('SyntaxError', message), { source, offset,
    formattedMessage() { return sourceFragment(source); } })`;
  const wrap = (body: string) => `import { createCustomError } from './error.js';
    export function SyntaxError(message, source, offset) { ${body} }`;
  const compare = (body: string, value = init) => behaviour('error.js', wrap(body), wrap(`return ${value};`), evidence('', {}), 'S1488');
  assert.match(compare(`const error = ${init};\n\n return error;`).proof!, /structural: inline const return/);
  for (const body of [`const error = ${init}; use(error); return error;`, `const error = ${init}; offset++; return error;`,
    `const error = ${init}; return error || error;`, `const error = ${init}; return error; function capture(){ return error; }`]) {
    assert.equal(compare(body).proof, undefined);
  }
  assert.equal(compare('const error = () => 1; return error;', '() => 1').proof, undefined);
});

test('structural rules guard boolean types, NaN, evaluation order and optional chain boundaries', () => {
  const proof = (a: string, b: string, type = 'boolean') => {
    const wrap = (body: string) => `function f(a: ${type}, b: ${type}) { ${body} }`;
    return behaviour('input.ts', wrap(a), wrap(b), evidence('', {}), 'S1').proof;
  };
  assert.match(proof('return (a);', 'return a;')!, /parentheses/);
  assert.match(proof('return a ? true : false;', 'return a;')!, /boolean ternary/);
  assert.match(proof('return a ? false : true;', 'return !a;')!, /boolean ternary/);
  for (const type of ['any', 'number', 'boolean | undefined']) assert.equal(proof('return a ? true : false;', 'return a;', type), undefined);
  assert.match(proof('if (a) { if (b) return 1; }', 'if (a && b) return 1;')!, /merge nested if/);
  assert.match(proof('return a > b;', 'return b < a;', 'number')!, /swap comparison/);
  assert.match(proof('return !(a > b);', 'return a <= b;', 'string')!, /negated comparison/);
  assert.equal(proof('return !(a > b);', 'return a <= b;', 'number'), undefined);
  assert.equal(proof('return a() > b();', 'return b() < a();', '() => number'), undefined);
  assert.equal(proof('return (a?.x).y;', 'return a?.x.y;', 'any'), undefined);
});

test('fixture baseline records actual inputs and adjacent fractions reveal a test-passing regression', async t => {
  const { dir, base } = await sample(t);
  const before = await baseline(dir, base, 10000);
  const file = 'admission.ts';
  const calls = before.observations![JSON.stringify([file, 'admitted'])];
  assert.deepEqual(calls.map(v => deserialize(Buffer.from(v, 'base64'))), [[18], [17], [19], [30], [50], [80], [100]]);
  const source = 'export function admitted(age: number) { return (age >= 18); }';
  const result = behaviour(file, source, source.replace('(age >= 18)', 'Math.round(age) >= 18'), before, 'return-parentheses');
  assert.match(result.difference!, /behaviour changed for input .*17\.5.*before .*false.*after .*true/);
});

test('CommonJS arrow and ESM export are captured before mutation, with a bounded number of distinct samples', t => {
  const root = testDir(t);
  const target: Target = { path: root, revision: 'HEAD', install: [], checks: {}, allowedRules: [], diffBudget: 5,
    reporter: 'node-tap', test: ['node', '--test', '--test-reporter=tap', 'check.mjs'] };
  const cjs = 'exports.bump = a => ++a.count;';
  const esm = 'export default function(x) { return x; }';
  writeFileSync(join(root, 'a.cjs'), cjs);
  writeFileSync(join(root, 'b.mjs'), esm);
  writeFileSync(join(root, 'check.mjs'), `import test from 'node:test'; import b from './b.mjs'; import a from './a.cjs';
    test('values', () => { for (let count=0; count<80; count++) b(a.bump({count})); });`);
  const before = observedBaseline(['a.cjs', 'b.mjs'], capture => targetTests(root, target, 15000, capture));
  const calls = before.observations?.[JSON.stringify(['a.cjs', 'exports.bump'])];
  assert.equal(calls?.length, 24, before.captureError);
  assert.deepEqual(deserialize(Buffer.from(calls![0], 'base64')), [{ count: 0 }]);
  assert.match(behaviour('a.cjs', cjs, cjs.replace('++a.count', 'a.count + 1'), before, 'S1').difference!, /count/);
  assert.match(behaviour('b.mjs', esm, esm.replace('return x;', 'return x === 13 ? 7 : x;'), before, 'S1').difference!, /13/);
});

test('numeric guard needs declared receiver contract, stable own values and the NaN arm', t => {
  const path = testDir(t), file = 'quantity.js';
  const original = `const P = {}; P.sqrt = function () { var x = this; if (!(x.s > 0)) return NaN; return 1; }; export default P;`;
  const after = original.replace('!(x.s > 0)', 'x.s <= 0 || !x.s');
  writeFileSync(join(path, file), original);
  const target: Target = { path, revision: 'HEAD', install: [], checks: {}, allowedRules: [], diffBudget: 5,
    reporter: 'node-tap', test: ['node', '--test', '--test-reporter=tap', 'check.mjs'] };
  const attempt = (extra: string) => {
    writeFileSync(join(path, 'check.mjs'), `import test from 'node:test'; import P from './quantity.js';
      test('values', () => { for (const s of [NaN, -0, 1]) P.sqrt.call({ s }); ${extra} });`);
    return observedBaseline([file], capture => targetTests(path, target, 15000, capture));
  };
  assert.ok(!behaviour(file, original, after, attempt(''), 'S1940').proof);
  writeFileSync(join(path, 'quantity.d.ts'), 'export declare class Quantity { readonly s: number; sqrt(): number; }');
  const data = attempt('');
  assert.match(behaviour(file, original, after, data, 'S1940').proof!, /numeric guard/);
  for (const invalid of [after.replace(' || !x.s', ''), after.replace('return 1', 'return 0')]) {
    assert.ok(behaviour(file, original, invalid, data, 'S1940').reason);
  }
  assert.ok(!behaviour(file, original, after, attempt('P.sqrt.call({ get s() { return 2; } });'), 'S1940').proof);
});

test('signed zero, non-finite, nullish, empty containers, unicode and long strings are exercised', () => {
  const source = 'function f(x) { return false; }';
  for (const [value, condition] of [[2, 'Object.is(x, -0)'], [3, 'Number.isNaN(x)'], [4, 'x === -Infinity'],
    [2, 'x === Infinity'], [4, 'x === null'], [3, 'x === undefined'], [[1], 'Array.isArray(x) && x.length === 0'],
    [{ a: 2 }, 'x != null && Object.keys(x).length === 0'], ['a', 'typeof x === "string" && x.length > 9000'],
    ['a', 'typeof x === "string" && x !== x.trim()'], ['a', 'typeof x === "string" && /[^a-z ]/.test(x)']] as const) {
    const result = behaviour('f.js', source, source.replace('false', condition), evidence('f.js', { f: [[value]] }), 'S1');
    assert.ok(result.difference, `${condition}: ${result.reason}`);
  }
});

test('compare errors by type and message, normal returns, mutation on throw, and every changed function', () => {
  const original = 'function f(a){ throw new Error("bad"); } function g(a){ return a; }';
  const data = evidence('a.js', { f: [[{ x: 0 }]], g: [[1]] });
  for (const next of ['throw new TypeError("bad")', 'throw new Error("other")', 'return "bad"', 'a.x++; throw new Error("bad")']) {
    assert.match(behaviour('a.js', original, original.replace('throw new Error("bad")', next), data, 'S1').difference!, /before .*after/);
  }
  const result = behaviour('a.js', original, original.replace('throw ', ' throw ').replace('return a;', 'return a + 1;'), data, 'S1');
  assert.match(result.difference!, /\(g\)/);
});

test('unobserved, stateful, dependent and timed-out functions fail closed; only syntax-only S3723 is exempt', () => {
  const data = evidence('f.js', { f: [[1]] });
  for (const original of ['class A { f(a){return a;} }', 'function f(a){return read(a);}', 'function absent(a){return a;}',
    'function f(a){return this.a;}', 'async function f(a){return a;}']) {
    assert.match(behaviour('f.js', original, original.replace('return ', 'return !'), data, 'S3723').reason!, /not proven/);
  }
  const source = 'function f(a){return a;}';
  assert.match(behaviour('f.js', source, source.replace('return a;', 'while(true){}'), data, 'S1', 300).reason!, /not proven/);
  assert.equal(behaviour('a.js', 'const a = [1];', 'const a = [1,];', data, 'S3723').reason, undefined);
  assert.match(behaviour('a.js', 'const a = [1];', 'const a = [1,,];', data, 'S3723').reason!, /not proven/);
});
