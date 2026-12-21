import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export type Coverage = Record<string, number[]>;
type Range = { startOffset: number; endOffset: number; count: number };
type Script = { url: string; functions: { ranges: Range[] }[] };

// V8 offsets index UTF-16, like JS strings. Inner zero-count ranges override enclosing hits.
export function coveredLines(text: string, ranges: Range[]) {
  const lines: number[] = [];
  let offset = 0;
  for (const [i, line] of text.split('\n').entries()) {
    const first = offset + line.search(/\S/);
    const end = offset + line.trimEnd().length;
    offset += line.length + 1;
    if (first < 0 || !line.trim()) continue;
    const hits = ranges.filter(r => r.startOffset <= first && r.endOffset > first);
    if (hits.some(r => r.count) && !ranges.some(r => !r.count && r.startOffset < end && r.endOffset > first)) {
      lines.push(i + 1);
    }
  }
  return lines;
}

function collect(root: string, dir: string) {
  const files = new Map<string, Set<number>>();
  for (const entry of readdirSync(dir)) {
    if (!entry.endsWith('.json')) continue;
    const scripts: Script[] = JSON.parse(readFileSync(join(dir, entry), 'utf8')).result;
    for (const script of scripts) {
      if (!script.url.startsWith('file:')) continue;
      const path = fileURLToPath(script.url);
      const file = relative(root, path).replaceAll('\\', '/');
      if (/^(?:\.\.|[A-Za-z]:)/.test(file) || file.split('/').includes('node_modules') || !/\.[cm]?[jt]sx?$/.test(file)) continue;
      const set = files.get(file) ?? new Set<number>();
      const text = readFileSync(path, 'utf8');
      for (const line of coveredLines(text, script.functions.flatMap(fn => fn.ranges))) set.add(line);
      files.set(file, set);
    }
  }
  return Object.fromEntries(Array.from(files, ([file, set]) => [file, [...set].sort((a, b) => a - b)])) as Coverage;
}

export function childEnv() {
  const env: Record<string, string> = {};
  for (const name of ['SystemRoot', 'PATH', 'PATHEXT', 'ComSpec', 'TEMP', 'TMP', 'HOME', 'USERPROFILE', 'LOCALAPPDATA', 'APPDATA']) {
    if (process.env[name]) env[name] = process.env[name];
  }
  return env;
}

export function measure(cwd: string, argv: string[], timeout: number) {
  const dir = mkdtempSync(join(tmpdir(), 'night-coverage-'));
  try {
    const run = spawnSync(argv[0], argv.slice(1), { cwd, timeout, windowsHide: true, encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024, env: { ...childEnv(), NODE_V8_COVERAGE: dir } });
    if (run.error) throw run.error;
    return { stdout: run.stdout, stderr: run.stderr, status: run.status, coverage: collect(cwd, dir) };
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  }
}
