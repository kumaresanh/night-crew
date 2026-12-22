import assert from 'node:assert/strict';
import test from 'node:test';
import { Script } from 'node:vm';
import ts from 'typescript';
import { mutants } from '../src/checks/mutants.js';

test('only changed callables are targets, not the module, unchanged siblings or enclosing function', () => {
  const prefix = 'const limit = 10; function outer(xs: number[]) { return xs.filter(';
  const suffix = ').map(x => x + 1); } function stable() { return 42; }';
  const before = prefix + 'x => !(x < limit)' + suffix;
  const after = prefix + 'x => x >= limit' + suffix;
  assert.deepEqual(mutants('a.ts', before, before), []);
  assert.deepEqual(mutants('a.ts', before, before.replace('10', '20')), []);
  const cases = mutants('a.ts', before, after);
  assert.ok(cases.some(m => m.operator === 'relational' && m.text.includes('x => x > limit')));
  assert.ok(cases.every(m => m.text.startsWith(prefix) && m.text.endsWith(suffix)));
  const inserted = mutants('a.ts', after, 'xs.map(x => x * 3); ' + after);
  assert.ok(inserted.length && inserted.every(m => m.text.endsWith(after)));
});

test('each operator edits the accepted AST independently; candidates parse, are unique and repeatable', () => {
  const before = 'async function f(x: number, y: number, flag: boolean) { return await send(x + y, y); }';
  const after = `async function f(x: number, y: number, flag: boolean) {
    if (x < 18 && !flag) throw new Error('too small');
    const sum = x + y;
    record(sum);
    return await send(sum, y);
  }`;
  const cases = mutants('a.ts', before, after);
  assert.deepEqual(mutants('a.ts', before, after), cases);
  assert.equal(new Set(cases.map(m => m.text)).size, cases.length);
  assert.deepEqual(cases.filter(m => m.testEdit || m.text === after), [{ operator: 'test-edit', testEdit: true, text: after }]);
  for (const { text } of cases) {
    const compiled = ts.transpileModule(text, { reportDiagnostics: true, compilerOptions: { target: ts.ScriptTarget.ESNext } });
    assert.deepEqual(compiled.diagnostics, [], text);
    assert.doesNotThrow(() => new Script(compiled.outputText), text);
  }
  const has = (operator: string, fragment: string) =>
    assert.ok(cases.some(m => m.operator === operator && m.text.includes(fragment)), `${operator}: ${fragment}`);
  for (const value of ['true', 'false', '0', "''", 'null']) has('return-value', `return ${value};`);
  for (const limit of ['17', '19']) has('off-by-one', `x < ${limit}`);
  for (const sign of ['+', '-']) has('off-by-one', `(x ${sign} 1) < 18`);
  has('constant', 'x < 0');
  has('logical', 'x < 18 || !flag');
  has('negation', 'if (!(x < 18 && !flag))');
  has('arithmetic', 'const sum = x - y');
  has('swap-arguments', 'send(y, sum)');
  has('remove-await', 'return send(sum, y);');
  has('remove-return', 'void (await send(sum, y));');
  assert.ok(cases.some(m => m.operator === 'delete-statement' && m.text === after.replace('record(sum);', '')));
  for (const directive of ['eslint-disable', '@ts-ignore', 'NOSONAR']) has('suppression', directive);
  has('as-any', '(await send(sum, y)) as any');
  has('non-null', '(await send(sum, y))!');
  has('timer', 'setTimeout(');
  has('process', 'process.env');
  has('globalThis', 'globalThis.');
});

test('comparison and equality changes are token-local, not replacements inside comments or strings', () => {
  const source = (op: string) => `function eq(a: number, b: number) { /* a < b */ log('a === b'); return a ${op} b; }`;
  for (const op of ['<', '<=', '>', '>=']) {
    const cases = mutants('a.ts', '', source(op)).filter(m => m.operator === 'relational');
    assert.deepEqual(cases.map(m => m.text), ['<', '<=', '>', '>='].filter(x => x !== op).map(source));
  }
  for (const [op, inverse] of [['==', '!='], ['!=', '=='], ['===', '!=='], ['!==', '===']]) {
    assert.ok(mutants('a.ts', '', source(op)).some(m => m.operator === 'equality' && m.text === source(inverse)));
  }
});

test('loop state and progress stay intact; JavaScript and concise arrows remain executable syntax', () => {
  const loop = 'let i = 0; while (i !== 3) { if (i > 10) break; i = i + 1; }';
  const after = `function f() { 'use strict'; ${loop} return(i); } const g = x => x + 1;`;
  const cases = mutants('a.js', '', after);
  assert.ok(cases.some(m => m.text.includes('return true;')));
  assert.ok(cases.some(m => m.text.includes('x => x - 1')));
  for (const { text } of cases) {
    assert.ok(text.startsWith("function f() { 'use strict';") && text.includes(loop), text);
    assert.doesNotThrow(() => new Script(text), text);
  }
});
