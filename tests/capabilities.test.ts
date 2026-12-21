import assert from 'node:assert/strict';
import test from 'node:test';
import { capabilityDiff } from '../src/tools/capabilities.js';

function diff(before: string, after: string, file = 'lib/example.ts') {
  const range = (s: string) => s.split('\n').map((_, i) => i + 1);
  return capabilityDiff(file, before, after, { removed: range(before), added: range(after) });
}
const clean = { capabilities: [], assertions: [] };

test('new static, dynamic and CommonJS loads include arbitrary modules and added bindings', () => {
  for (const code of ["import './side-effect'", "import {x} from 'anything'", "export * from 'other'",
    "import foo = require('foo')", "await import(\n  './lazy.js'\n)", 'require(name)', "module.require('x')"]) {
    assert.ok(diff('', code).capabilities.length, code);
  }
  const one = "import { a } from './a'", two = "import { a, b } from './a'";
  assert.match(diff(one, two).capabilities.join(), /import: .\/a/);
  assert.deepEqual(diff(two, one), clean);
  assert.deepEqual(diff(one, ''), clean);
});

test('access to ambient capabilities and already imported IO is held even without a new import', () => {
  for (const code of ['process.env.FLAG', 'globalThis["x"]', 'global.foo', 'window.location', 'new Function(s)',
    '(0, eval)(s)', 'setTimeout(fn, 0)', 'clearInterval(n)', 'setImmediate(fn)', 'fetch(url)',
    'new WebSocket(url)', 'new XMLHttpRequest()', 'const o = { process }', 'const f = Function']) {
    assert.ok(diff('', code, 'src/index.js').capabilities.length, code);
  }
  for (const [load, use] of [
    ["import {readFile as read} from 'node:fs/promises';", 'read(file)'],
    ["import * as net from 'https';", "net['request'](url)"],
    ["const {exec: run} = require('child_process');", 'run(command)'],
    ["const fs = require('fs'); const save = fs.writeFileSync;", 'save(file, data)'],
    ["const t = await import('node:timers');", 't.setTimeout(fn)'],
    ['const env = process.env;', 'env.TOKEN'],
  ]) assert.ok(diff(load, `${load}\n${use}`, 'src/example.mjs').capabilities.length, use);
});

test('module and global writes include updates, property mutation, aliases and destructuring', () => {
  const prefix = 'let count = 0; const memo = {}; const list = []; function change(input) { ';
  for (const code of ['count++', '++count', 'count ||= 1', 'memo.nested[i] = 1', 'delete memo.x', 'undeclared = 1',
    'Array.prototype.foo = input', 'Object.defineProperty(memo, key, input)', 'Reflect.set(memo, key, 0)', 'list.push(input)',
    'const alias = memo; alias.n = 1', '({x: count} = input)', '[count] = input', 'for (count of input) {}']) {
    assert.match(diff(`${prefix}}`, `${prefix}${code} }`).capabilities.join(), /write/, code);
  }
  assert.match(diff('let x; x = 1', 'let x; x = 2', 'src/f.js').capabilities.join(), /write/);
  assert.match(diff('', 'let calls = 0;').capabilities.join(), /module state write/);
  assert.match(diff('function fn() {}', 'function fn() {} fn.memo = {};').capabilities.join(), /write/);
});

test('ordinary locals, shadowing, property names, comments and strings do not confer capabilities', () => {
  const code = `let state = {}; function local(process, fetch, window) {
    let state = {}; let i = 0; let list = []; let copy = process;
    i++; state.x = 1; list.push(i); copy = window; process.n++; fetch();
    const x = { process: 'eval()', globalThis: 'window', setTimeout() {}, require: 0 };
    x.setTimeout(); x.process; Object.assign(state, {n: i});
    // globalThis.x = 1; require('fs'); x as string; foo!
    return 'import("fs"); process.exit(0)';
  }`;
  assert.deepEqual(diff('let state = {};', code), clean);
  assert.deepEqual(diff('', 'function f(a) { let value; return () => { value = a; }; }'), clean);
  assert.deepEqual(diff('', 'class X { set(n: number) { this.value = n } }'), clean);
  assert.deepEqual(diff('', 'for (let i = 0; i < 10; i++) {} type E = typeof process.env;'), clean);
  assert.deepEqual(diff('', 'function f() { const obj = { require(x) {} }; obj.require(1) }'), clean);
});

test('test and assertion library bindings are protected in both directions, including aliases', () => {
  for (const [load, call] of [
    ["import check from 'node:assert/strict';", 'check.equal(n, 1)'],
    ["import * as suite from 'node:test';", "suite.test('case', () => check(n))"],
    ["import {expect as verify} from 'vitest';", 'verify(n).toBe(1)'],
    ["const {assert: check} = require('chai');", 'check.isTrue(n)'],
    ["const fw = require('@jest/globals'); const examine = fw.expect;", 'examine(n).toBeTruthy()'],
    ["const ok = require('assert').ok;", 'ok(n)'],
  ]) {
    const old = `${load}\n${call}`;
    assert.match(diff(old, old.replace('(n', '(true')).capabilities.join(), /test framework/, call);
    assert.match(diff(old, load).capabilities.join(), /removed test framework/, call);
    assert.match(diff(load, '').capabilities.join(), /removed test framework/, load);
  }
  const load = "import { expect as verify } from 'vitest';";
  assert.deepEqual(diff(load, `${load} function f(verify) { verify(false) }`), clean);
});

test('only new type assertions are listed; negation, JSX, types and import aliases are not assertions', () => {
  const result = diff('const a = v as string;', 'const a = v as string; const b = x as unknown as T; foo!.bar; <T>v;');
  assert.equal(result.assertions.length, 4);
  assert.match(result.assertions.join(), /angle-bracket/);
  assert.match(result.assertions.join(), /non-null/);
  assert.deepEqual(result.capabilities, []);
  assert.deepEqual(diff('', 'const x = !a && !!b; type K = Function; const v = <T />;', 'a.tsx'), clean);
  assert.deepEqual(diff('const v = x!;', 'const v = x;'), clean);
});

test('compare complete operations across edits; subtract unchanged occurrences with multiplicity', () => {
  const old = `const x = process.env.KEY; fetch('x'); let value = input as string;`;
  const next = `const x = process. /* same */ env.KEY; fetch("x"); const value = input as string;`;
  assert.deepEqual(diff(old, `\n${next}`), clean);
  assert.ok(diff(old, old.replace('KEY', 'OTHER')).capabilities.length);
  assert.deepEqual(diff('const s = (process.env);', 'const s = process.env;'), clean);
  assert.ok(diff("require('fs').readFile(f)", "require('fs').writeFile(f)").capabilities.length);
  assert.ok(diff('const { env } = process;', 'const { argv } = process;').capabilities.length);
  const duplicate = capabilityDiff('x.ts', 'fetch(url)', 'fetch(url)\nfetch(url)', { added: [1], removed: [] });
  assert.deepEqual(duplicate.capabilities, ['access: fetch at line 1']);
  const hidden = capabilityDiff('x.ts', 'const fetch = local;\nfetch(url)', 'fetch(url)', { removed: [1], added: [] });
  assert.match(hidden.capabilities.join(), /fetch at line 1/);
});
