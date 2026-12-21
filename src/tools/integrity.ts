import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, readlinkSync } from 'node:fs';
import { join } from 'node:path';
import { git } from './git.js';

export class TestIntegrityError extends Error {
  name = 'TestIntegrityError';
}

// Include entire suites (including __tests, helpers and data), colocated tests and runner/config files.
function testInput(file: string, name: string) {
  return /(^|[/_.-])(tests?|specs?|fixtures?|snapshots?|mocks?|configs?)(?=$|[/_.-])/i.test(file) ||
    /(?:test|spec)\.[cm]?[jt]sx?$/i.test(name) ||
    /^(package(-lock)?\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-lock\.yaml)$/i.test(name) ||
    /^(?:\.[\w-]+(?:rc|ignore)|\.env|\.gitattributes|.*config|jasmine|mocha|jest|vitest)(?:\.|$)/i.test(name);
}

function snapshot(root: string) {
  const status = git(root, 'status', '--porcelain=v2', '--branch', '--untracked-files=all', '-z');
  const files = new Map<string, string>();
  // Walk independently of Git: ignored and already-dirty inputs can change without changing status.
  function visit(dir: string) {
    for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
      const { name } = entry;
      if (/^(node_modules|\.git)$/i.test(name)) continue;
      const file = dir ? `${dir}/${name}` : name;
      if (entry.isDirectory()) visit(file);
      else if (testInput(file, name)) {
        const path = join(root, file);
        if (entry.isSymbolicLink()) files.set(file, `link:${readlinkSync(path)}`);
        else if (entry.isFile()) files.set(file, createHash('sha256').update(readFileSync(path)).digest('hex'));
        else throw new Error(`Unexpected test input type: ${file}`);
      }
    }
  }
  visit('');
  return { status, files };
}

// The runner is synchronous. Integrity failures take precedence even if it exits by throwing.
export function guardedTests<T>(root: string, run: () => T): T {
  const before = snapshot(root);
  try {
    return run();
  } finally {
    const reason = 'tests or config modified while running';
    let after;
    try {
      after = snapshot(root);
    } catch (cause) {
      throw new TestIntegrityError(`${reason}: could not verify final state`, { cause });
    }
    for (const file of new Set([...before.files.keys(), ...after.files.keys()])) {
      if (before.files.get(file) !== after.files.get(file)) throw new TestIntegrityError(`${reason}: ${file}`);
    }
    if (before.status !== after.status) throw new TestIntegrityError(`${reason}: Git status changed`);
  }
}

export function slowdown(baselines: number[], after: number): string | undefined {
  if (!baselines.length) return;
  const times = baselines.toSorted((a, b) => a - b);
  const mid = Math.floor(times.length / 2);
  const median = times.length % 2 ? times[mid] : (times[mid - 1] + times[mid]) / 2;
  if (after > 2 * median && after - median > 2000) {
    return `Test slowdown: ${after} ms vs baseline median ${median} ms`;
  }
}
