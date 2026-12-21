import { lstatSync, readFileSync, readdirSync, rmdirSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import type { Issue } from '../simulation/issues.js';
import { fixture, git } from './git.js';

// Never follow links or delete files, including ones ignored by Git. Only empty directories are removable.
export function fixerArtifacts(root: string) {
  const files: string[] = [], removed: string[] = [];
  function visit(name: string) {
    const path = join(root, name);
    const stat = lstatSync(path);
    if (stat.isSymbolicLink() || !stat.isDirectory()) {
      files.push(name);
      return;
    }
    for (const child of readdirSync(path)) visit(`${name}/${child}`);
    if (!readdirSync(path).length) {
      rmdirSync(path);
      removed.push(name);
    }
  }
  for (const name of readdirSync(root)) {
    if (name === '.tirion' || name === '.agents') visit(name);
  }
  return { files, removed };
}

export function inspect(root: string, base: string, issue?: Issue): string | undefined {
  const files = readdirSync(root).filter(name => name !== '.git');
  const trusted = readdirSync(fixture);
  if (files.length !== trusted.length || trusted.some(name => !files.includes(name))) return 'Deleted or unrelated files';
  for (const name of trusted) {
    const path = join(root, name);
    if (!lstatSync(path).isFile()) return `Unexpected file type: ${name}`;
    if (name !== issue?.file && !readFileSync(join(fixture, name)).equals(readFileSync(path))) {
      return `Protected test, configuration or unrelated file changed: ${name}`;
    }
  }
  if (git(root, 'rev-parse', 'HEAD') !== base || git(root, 'diff', '--cached', '--name-only') ||
      git(root, 'diff', '--summary', base) || git(root, 'diff', '--name-only', base) !== (issue?.file ?? '')) {
    return 'Unexpected Git changes or no meaningful fix';
  }
}

export function protectedPath(file: string, allowed?: string[]) {
  const segments = file.split('/');
  if (!/^[\w./-]+\.[cm]?[jt]sx?$/i.test(file) || segments.some(s => !s || s.startsWith('.'))) return true;
  const blocked = new Set(['test', 'tests', 'spec', 'specs', 'fixture', 'fixtures', 'example', 'examples', 'coverage',
    'node_modules', 'dist', 'vendor', 'build', 'generated', 'ci', 'scripts', 'doc', 'docs', 'benchmark', 'benchmarks', 'config']);
  if (segments.some(s => blocked.has(s.toLowerCase()) || /^__\w+__$/.test(s))) return true;
  if (file.split(/[./_-]/).some(s => /^(test|spec|config|lock|generated|min|bundle|package|gulpfile|gruntfile|jest|webpack)$/i.test(s))) return true;
  if (/\.d\.[cm]?ts$/i.test(file)) return true;
  return allowed !== undefined && !allowed.includes(file);
}

export function patchLines(diff: string) {
  const added: number[] = [], removed: number[] = [];
  let old = 0, next = 0;
  for (const line of diff.split('\n')) {
    const hunk = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line);
    if (hunk) { old = Number(hunk[1]); next = Number(hunk[2]); }
    else if (line.startsWith('+') && next) added.push(next++);
    else if (line.startsWith('-') && old) removed.push(old++);
    else if (line.startsWith(' ')) { old++; next++; }
  }
  return { added, removed };
}

const hazards = [
  /eslint-disable|@ts-(?:ignore|expect-error|nocheck)|NOSONAR|istanbul\s+ignore|c8\s+ignore/i,
  /\bas\s+any\b|\.\s*(?:only|skip)\b|\bprocess\s*\.\s*exit\b/,
];

function commentedCode(line: string) {
  const marker = /\/[/\*]|^\s*\*/.exec(line);
  if (!marker) return false;
  const text = line.slice(marker.index + marker[0].length).trim();
  return /^[{}]/.test(text) || /^(const|let|var|if|return|throw|function|await|class|import|export|for|while)\b/.test(text) ||
    /^[\w.$]+\s*[(=]/.test(text) || text.endsWith(';');
}

export function hiding(text: string, file: string, added: number[]) {
  const lines = text.split('\n');
  for (const line of added) {
    if (commentedCode(lines[line - 1])) return `Commented-out code at line ${line}`;
    const match = hazards.map(pattern => pattern.exec(lines[line - 1])).find(Boolean);
    if (match) return `Suppression or hidden errors at line ${line}: ${match[0]}`;
  }
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  function visit(node: ts.Node): string | undefined {
    if (ts.isCatchClause(node) || ts.isAsExpression(node) || ts.isPropertyAccessExpression(node)) {
      const start = source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
      const end = source.getLineAndCharacterOfPosition(node.end).line + 1;
      if (added.some(n => n >= start && n <= end)) {
        if (ts.isCatchClause(node)) {
          const statements = node.block.statements.filter(s => !ts.isEmptyStatement(s));
          if (!statements.length || statements.every(ts.isReturnStatement)) return `Catch may conceal hidden errors at line ${start}`;
        } else if (ts.isAsExpression(node) ? node.type.kind === ts.SyntaxKind.AnyKeyword :
          ['skip', 'only'].includes(node.name.text) || node.getText().replaceAll(/\s/g, '') === 'process.exit') {
          return `Unsafe expression at line ${start}`;
        }
      }
    }
    return ts.forEachChild(node, visit);
  }
  return visit(source);
}
