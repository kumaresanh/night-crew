import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

export const defaults = {
  maxIssues: 3, maxFixes: 3, maxRetries: 2,
  fixerTimeout: 60000, testTimeout: 60000, nightTimeout: 600000,
};
type Sources = Record<string, 'process.env' | '.env' | 'default'>;
export type Limits = typeof defaults & { sources?: Sources };
const names = {
  maxIssues: 'MAX_ISSUES', maxFixes: 'MAX_FIXES', maxRetries: 'MAX_RETRIES',
  fixerTimeout: 'FIXER_TIMEOUT_MS', testTimeout: 'TEST_TIMEOUT_MS', nightTimeout: 'NIGHT_TIMEOUT_MS',
};

export function describeLimits(limits: Limits) {
  return 'Limits: ' + (Object.keys(names) as (keyof typeof names)[]).map(key => {
    const name = names[key];
    return `${name}=${limits[key]} (${limits.sources?.[name] ?? 'unrecorded'})`;
  }).join(' · ');
}

export function loadLimits(real = false, env = process.env,
  file: NodeJS.ProcessEnv = existsSync('.env') ? parseEnv(readFileSync('.env', 'utf8')) : {}): Limits {
  const sources: Sources = {};
  function limit(name: string, fallback: number, min = 1, max = 2147483647) {
    const raw = env[name] ?? file[name];
    sources[name] = env[name] !== undefined ? 'process.env' : raw !== undefined ? '.env' : 'default';
    if (raw === undefined) return fallback;
    const n = Number(raw);
    if (!/^\d+$/.test(raw) || !Number.isSafeInteger(n) || n < min || n > max) {
      throw new Error(`Invalid ${name}: expected an integer from ${min} to ${max}`);
    }
    return n;
  }
  return {
    sources,
    maxIssues: limit('MAX_ISSUES', real ? 4 : defaults.maxIssues, 1, real ? 40 : 3),
    maxFixes: limit('MAX_FIXES', real ? 4 : defaults.maxFixes, 1, real ? 40 : 3),
    maxRetries: limit('MAX_RETRIES', defaults.maxRetries, 0, 9),
    fixerTimeout: limit('FIXER_TIMEOUT_MS', defaults.fixerTimeout),
    testTimeout: limit('TEST_TIMEOUT_MS', real ? 90000 : defaults.testTimeout),
    nightTimeout: limit('NIGHT_TIMEOUT_MS', real ? 3600000 : defaults.nightTimeout),
  };
}
