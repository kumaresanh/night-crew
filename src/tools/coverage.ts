import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

// Walk parsed tokens, not trimmed lines: comments can span lines and strings can contain comment markers.
export function uncoveredLines(file: string, text: string, changed: number[], covered: number[] = []) {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const code = new Set<number>();
  function visit(node: ts.Node) {
    if (!ts.isToken(node)) {
      for (const child of node.getChildren(source)) if (!ts.isJSDoc(child)) visit(child);
      return;
    }
    if (node.kind === ts.SyntaxKind.EndOfFileToken || /^[{}()[\],;]$/.test(node.getText(source))) return;
    const start = source.getLineAndCharacterOfPosition(node.getStart(source)).line;
    const end = source.getLineAndCharacterOfPosition(node.end).line;
    for (let line = start; line <= end; line++) code.add(line + 1);
  }
  visit(source);
  return changed.filter(line => code.has(line) && !covered.includes(line));
}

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

export function measure(cwd: string, argv: string[], timeout: number, capture?: string) {
  const dir = mkdtempSync(join(tmpdir(), 'night-coverage-'));
  try {
    const env = { ...childEnv(), NODE_V8_COVERAGE: dir, ...(capture && {
      NIGHT_CAPTURE: capture, NODE_OPTIONS: `--import=${new URL('capture.js', import.meta.url).href}`,
    }) };
    const start = Date.now();
    const run = spawnSync(argv[0], argv.slice(1), { cwd, timeout, windowsHide: true, encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024, env });
    if (run.error) throw run.error;
    return { stdout: run.stdout, stderr: run.stderr, status: run.status, elapsedMs: Date.now() - start, coverage: capture ? {} : collect(cwd, dir) };
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  }
}
