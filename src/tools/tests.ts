import { spawnSync } from 'node:child_process';

export type TestSummary = {
  passed: number;
  names: string[];
  failed: string[];
  ok: boolean;
};

// Use our own command, not scripts, arguments or results supplied by the Fixer.
export function runTests(cwd: string, timeout: number): TestSummary {
  const run = spawnSync(process.execPath, [
    '--test', '--test-isolation=none', '--test-reporter=tap', 'sample.test.ts',
  ], { cwd, timeout, encoding: 'utf8', windowsHide: true,
    env: { SystemRoot: process.env.SystemRoot, PATH: process.env.PATH } });
  if (run.error) throw run.error;
  const tap = run.stdout;
  const names = Array.from(tap.matchAll(/^(?:not )?ok \d+ - (.+)$/gm), match => match[1]);
  const failed = Array.from(tap.matchAll(/^not ok \d+ - (.+)$/gm), match => match[1]);
  const count = (key: string) => Number(tap.match(new RegExp(`^# ${key} (\\d+)$`, 'm'))?.[1]);
  const passed = count('pass');
  const ok = run.status === 0 && !run.stderr && names.length > 0 && passed === names.length &&
    passed === count('tests') && !failed.length && ['fail', 'skipped', 'cancelled', 'todo'].every(k => count(k) === 0);
  return { names, passed: Number.isFinite(passed) ? passed : 0, failed, ok };
}
