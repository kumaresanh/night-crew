import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { compareNames } from './order.js';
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
  observations?: Record<string, string[]>;
  numericFields?: Record<string, boolean>;
  flaky?: string[];
  flakyHold?: boolean;
  captureError?: string;
  raw?: { stdout: string; stderr: string; status: number | null };
};

export function identities(t: TestSummary, excluded: string[] = []) {
  const stable = (names: string[]) => names.filter(n => !excluded.includes(n)).sort(compareNames);
  return JSON.stringify([stable(t.names), stable(t.pending ?? [])]);
}

function inventory(t: TestSummary) {
  const counts = new Map<string, number[]>();
  for (const [status, names] of [t.names, t.pending ?? [], t.failed].entries()) {
    for (const name of names) {
      const row = counts.get(name) ?? [0, 0, 0];
      row[status]++;
      counts.set(name, row);
    }
  }
  return counts;
}

export function compareBaselines(first: TestSummary, second: TestSummary): TestSummary {
  const a = inventory(first), b = inventory(second);
  const names = new Set([...a.keys(), ...b.keys()]);
  const flaky = [...names].filter(n => a.get(n)?.join() !== b.get(n)?.join()).sort(compareNames);
  const flakyHold = flaky.length * 50 > names.size;
  const clean = first.ok ? second.ok ? first : second : first;
  return { ...clean, flaky, flakyHold, ok: first.ok && second.ok && !flakyHold,
    baselineMs: [first.elapsedMs, second.elapsedMs].filter((v): v is number => v !== undefined) };
}

// Preserve the clean run for coverage. Require the recording run to reproduce its test inventory.
export function observedBaseline(files: string[], run: (capture?: string) => TestSummary) {
  const clean = compareBaselines(run(), run());
  if (!clean.ok || !files.length) return clean;
  const dir = mkdtempSync(join(tmpdir(), 'night-inputs-'));
  try {
    writeFileSync(join(dir, 'files'), JSON.stringify([...new Set(files)]));
    const observed = run(dir);
    if (!observed.ok || identities(clean, clean.flaky) !== identities(observed, clean.flaky)) throw new Error('Instrumented test suite differed');
    if (observed.elapsedMs !== undefined) clean.baselineMs!.push(observed.elapsedMs);
    const calls: Record<string, string[]> = Object.create(null);
    for (const name of readdirSync(dir).filter(name => name.endsWith('.calls'))) {
      for (const [key, values] of JSON.parse(readFileSync(join(dir, name), 'utf8'))) {
        calls[key] = [...new Set([...(calls[key] ?? []), ...values])].slice(0, 24);
      }
    }
    const fields: Record<string, boolean> = Object.create(null);
    for (const name of readdirSync(dir).filter(name => name.endsWith('.fields'))) {
      for (const [key, value] of JSON.parse(readFileSync(join(dir, name), 'utf8'))) fields[key] = fields[key] !== false && value === true;
    }
    clean.numericFields = fields;
    clean.observations = calls;
  } catch (e) {
    clean.captureError = String(e);
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  }
  return clean;
}

// Use our own command, not scripts, arguments or results supplied by the Fixer.
export function runTests(cwd: string, timeout: number, capture?: string): TestSummary {
  return tapSummary(measure(cwd, [process.execPath,
    '--test', '--test-isolation=none', '--test-reporter=tap', 'sample.test.ts'], timeout, capture));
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
