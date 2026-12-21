import { mkdtempSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import type { TestContext } from 'node:test';
import { prepareRepo } from '../src/tools/git.js';

export function sample(t: TestContext) {
  const dir = mkdtempSync(resolve('night test '));
  t.after(() => rmSync(dir, { recursive: true, maxRetries: 3 }));
  return { dir, base: prepareRepo(dir) };
}
