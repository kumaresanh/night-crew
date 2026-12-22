import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { git } from '../tools/git.js';
import { save } from '../tools/logger.js';
import { assertPublishable } from './sentinels.js';
import type { Issue } from './cloud.js';
import type { Target } from './target.js';

export const scratch = (id: string, key: string) => resolve('.night/worktrees', id, key);
export const digest = (root: string, file: string) => createHash('sha256').update(readFileSync(join(root, file))).digest('hex');

export function assertOwned(target: Target, path: string) {
  if (lstatSync(path).isSymbolicLink() || realpathSync(git(path, 'rev-parse', '--show-toplevel')) !== realpathSync(path) ||
      realpathSync(git(path, 'rev-parse', '--path-format=absolute', '--git-common-dir')) !== realpathSync(join(target.path, '.git')) ||
      git(path, 'branch', '--show-current') || git(path, 'rev-parse', 'HEAD') !== target.revision) {
    throw new Error('Unexpected detached worktree or commit');
  }
}

export function checkout(target: Target, id: string, key: string) {
  const root = scratch(id, key);
  const marker = `${root}.owner`;
  mkdirSync(dirname(root), { recursive: true });
  if (!existsSync(marker)) {
    if (existsSync(root)) throw new Error('Unexpected existing worktree');
    save(marker, target.revision);
  }
  if (readFileSync(marker, 'utf8') !== target.revision) throw new Error('Worktree owner mismatch');
  if (!existsSync(root)) git(target.path, 'worktree', 'add', '--detach', root, target.revision);
  assertOwned(target, root);
  return root;
}

export function scope(target: Target, root: string, file: string) {
  assertOwned(target, root);
  // reviewPatch inventories and removes empty Fixer directories before scope; refuse any that reappear.
  if (readdirSync(root).some(name => name === '.tirion' || name === '.agents')) return 'Fixer state changed during review';
  const status = git(root, 'status', '--porcelain=v1', '--ignored', '--untracked-files=all');
  if (status !== ` M ${file}` || git(root, 'diff', '--summary', target.revision) ||
      git(root, 'ls-files', '-v').split('\n').some(line => !line.startsWith('H '))) {
    return `Expected only unstaged ${file}; observed ${status.slice(0, 500) || 'no safe diff'}`;
  }
  if (!lstatSync(join(root, file)).isFile()) return 'Not a regular source file';
}

// Create, never overwrite. A completed ref is reusable only with this exact run's receipt.
export function publishLocal(target: Target, root: string, issue: Issue, summary: string, hash: string, dir: string) {
  assertPublishable(issue.id, dir);
  const name = `night-crew/${issue.id}`;
  const receipt = join(dir, 'evidence', `${issue.id}-commit.json`);
  if (existsSync(receipt)) {
    const saved = JSON.parse(readFileSync(receipt, 'utf8'));
    if (saved.hash !== hash || git(target.path, 'rev-parse', name) !== saved.commit) throw new Error('Local branch moved');
    return saved.commit as string;
  }
  if (git(target.path, 'branch', '--list', name)) throw new Error(`Branch already exists: ${name}`);
  if (scope(target, root, issue.file) || digest(root, issue.file) !== hash) throw new Error('Patch changed before commit');
  git(root, 'commit', '--only', '-m', `${issue.rule}: ${summary}`, '-m', `Night Crew evidence: ${dir.split(/[\\/]/).at(-1)}/${issue.id}`, '--', issue.file);
  const commit = git(root, 'rev-parse', 'HEAD');
  if (git(root, 'rev-parse', 'HEAD^') !== target.revision || git(root, 'diff', '--name-only', target.revision, commit) !== issue.file ||
      git(root, 'rev-parse', `HEAD:${issue.file}`) !== git(root, 'hash-object', '--no-filters', issue.file) || digest(root, issue.file) !== hash) {
    throw new Error('Committed patch differs from reviewed evidence');
  }
  git(root, 'branch', name, commit);
  save(receipt, JSON.stringify({ commit, hash }));
  return commit;
}
