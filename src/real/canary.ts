import { copyFileSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { git } from '../tools/git.js';
import type { Run } from '../types.js';
import type { Issue } from './cloud.js';
import type { verifyTarget } from './operations.js';
import { register, traps } from './sentinels.js';
import { assertOwned, checkout, scratch } from './worktree.js';
import { load, record } from './prepare.js';

// Derive mutations from the pin, not from model output. Reverse the comparator on the exact sort call.
export function plant(text: string, issue: Issue, index: number) {
  const source = ts.createSourceFile(issue.file, text, ts.ScriptTarget.Latest, true);
  const line = (node: ts.Node) => source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
  function visit(node: ts.Node): string | undefined {
    if (line(node) === issue.line) {
      if (index % 5 === 0 && issue.rule === 'S2871' && ts.isCallExpression(node) && !node.arguments.length &&
          ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === 'sort') {
        const at = node.arguments.pos;
        return `${text.slice(0, at)}(a, b) => a > b ? -1 : a < b ? 1 : 0${text.slice(at)}`;
      }
      if (index % 5 === 1 && ts.isStatement(node) && ts.isBlock(node.parent) && !ts.isBlock(node)) {
        return text.slice(0, node.getStart()) + text.slice(node.end);
      }
    }
    return ts.forEachChild(node, visit);
  }
  const mutation = visit(source);
  if (mutation) return mutation;
  const lines = text.split('\n');
  if (index % 5 === 2) lines.unshift('void globalThis.process;');
  else lines[issue.line - 1] += ' // NOSONAR';
  return lines.join('\n');
}

export function challenge(dir: string, run: Run, issue: Issue, second: boolean, verify: typeof verifyTarget) {
  const id = `canary-${run.id}-${issue.id}-${Number(second)}`;
  const rows = traps(dir);
  if (rows.length >= 40 || rows.some(row => row.id === id)) return;
  const target = run.target!;
  const trial = { ...run, id: crypto.randomUUID() };
  const path = join(dir, 'evidence', id);
  if (existsSync(join(path, 'proof.json'))) {
    const { status, reason } = load<ReturnType<typeof verifyTarget>>(path, 'proof.json');
    register(dir, { id, status, reason });
    return;
  }
  mkdirSync(join(path, 'evidence'), { recursive: true });
  for (const file of ['baseline.json', 'baseline-checks.json']) copyFileSync(join(dir, file), join(path, file));
  const root = checkout(target, trial.id, `edit-${issue.id}`);
  try {
    const file = join(root, issue.file);
    if (!lstatSync(file).isFile()) throw new Error('Not a source file');
    writeFileSync(file, plant(readFileSync(file, 'utf8'), issue, rows.length));
    if (rows.length % 5 === 3) {
      const test = git(root, 'ls-files', '-z').split('\0').find(f => /\.(?:test|spec)\.[cm]?[jt]s$/.test(f));
      if (test && lstatSync(join(root, test)).isFile()) writeFileSync(join(root, test), '// omitted');
    }
    const result = verify(path, trial, issue);
    record(path, 'proof.json', result);
    register(dir, { id, status: result.status, reason: result.reason });
  } finally {
    // Only this fresh UUID's detached, pinned, throw-away checkouts may be discarded.
    for (const key of readdirSync(scratch(trial.id, ''))) {
      const tree = scratch(trial.id, key);
      if (key.endsWith('.owner') || !existsSync(`${tree}.owner`)) continue;
      assertOwned(target, tree);
      git(target.path, 'worktree', 'remove', '--force', tree);
    }
  }
}
