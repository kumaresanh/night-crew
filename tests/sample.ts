import { mkdtempSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import type { TestContext } from 'node:test';
import { prepareRepo } from '../src/tools/git.js';

export function testDir(t: TestContext) {
  const dir = mkdtempSync(resolve('night test '));
  t.after(() => rmSync(dir, { recursive: true, maxRetries: 3 }));
  return dir;
}

export async function sample(t: TestContext) {
  const dir = testDir(t);
  return { dir, base: await prepareRepo(dir) };
}
