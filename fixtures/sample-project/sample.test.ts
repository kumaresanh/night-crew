import assert from 'node:assert/strict';
import test from 'node:test';
import { isActive } from './active.ts';
import { admitted } from './admission.ts';
import { greet } from './greeting.ts';

test('active preserves both boolean values', () => {
  assert.equal(isActive(true), true);
  assert.equal(isActive(false), false);
});
test('admission includes age 18', () => assert.equal(admitted(18), true));
test('admission rejects minors', () => assert.equal(admitted(17), false));
test('admission includes adults', () => {
  for (const age of [19, 30, 50, 80, 100]) assert.equal(admitted(age), true);
});
test('greeting includes the name', () => {
  for (const name of ['Ada', '', 'Grace', '李']) assert.equal(greet(name), `Hello, ${name}`);
});
