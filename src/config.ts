import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

export const defaults = {
  maxIssues: 3, maxFixes: 3, maxRetries: 2,
  fixerTimeout: 60000, testTimeout: 60000, nightTimeout: 600000,
};
export type Limits = typeof defaults;

export function loadLimits(real = false): Limits {
  const env = existsSync('.env') ? parseEnv(readFileSync('.env', 'utf8')) : {};
  function limit(name: string, fallback: number, min = 1, max = 2147483647) {
    const raw = env[name];
    if (raw === undefined) return fallback;
    const n = Number(raw);
    if (!/^\d+$/.test(raw) || !Number.isSafeInteger(n) || n < min || n > max) {
      throw new Error(`Invalid ${name}: expected an integer from ${min} to ${max}`);
    }
    return n;
  }
  return {
    maxIssues: limit('MAX_ISSUES', real ? 4 : defaults.maxIssues, 1, real ? 40 : 3),
    maxFixes: limit('MAX_FIXES', real ? 4 : defaults.maxFixes, 1, real ? 40 : 3),
    maxRetries: limit('MAX_RETRIES', defaults.maxRetries, 0, 9),
    fixerTimeout: limit('FIXER_TIMEOUT_MS', defaults.fixerTimeout),
    testTimeout: limit('TEST_TIMEOUT_MS', real ? 90000 : defaults.testTimeout),
    nightTimeout: limit('NIGHT_TIMEOUT_MS', real ? 3600000 : defaults.nightTimeout),
  };
}
