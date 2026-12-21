import { measure, type Coverage } from './coverage.js';

export type TestSummary = {
  passed: number;
  names: string[];
  failed: string[];
  pending?: string[];
  ok: boolean;
  coverage?: Coverage;
  elapsedMs?: number;
  baselineMs?: number[];
  raw?: { stdout: string; stderr: string; status: number | null };
};

// Use our own command, not scripts, arguments or results supplied by the Fixer.
export function runTests(cwd: string, timeout: number): TestSummary {
  return tapSummary(measure(cwd, [process.execPath,
    '--test', '--test-isolation=none', '--test-reporter=tap', 'sample.test.ts'], timeout));
}

export function tapSummary({ coverage, elapsedMs, ...run }: ReturnType<typeof measure>): TestSummary {
  const tap = run.stdout;
  const names = Array.from(tap.matchAll(/^(?:not )?ok \d+ - (.+)$/gm), match => match[1]);
  const failed = Array.from(tap.matchAll(/^not ok \d+ - (.+)$/gm), match => match[1]);
  const count = (key: string) => Number(tap.match(new RegExp(`^# ${key} (\\d+)$`, 'm'))?.[1]);
  const passed = count('pass');
  const ok = run.status === 0 && !run.stderr && names.length > 0 && passed === names.length &&
    passed === count('tests') && !failed.length && ['fail', 'skipped', 'cancelled', 'todo'].every(k => count(k) === 0);
  return { elapsedMs, coverage, raw: run, names, passed: Number.isFinite(passed) ? passed : 0, failed, ok };
}
