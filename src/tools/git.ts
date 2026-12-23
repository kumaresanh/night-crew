import { execFileSync } from 'node:child_process';
import { accessSync, constants, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmdirSync, rmSync, writeFileSync } from 'node:fs';
import { rename } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';
import { basename, delimiter, isAbsolute, join, resolve } from 'node:path';
import type { Issue } from '../simulation/issues.js';

export const fixture = resolve('fixtures/sample-project');
export const repo = (dir: string) => join(dir, 'repo');
export const branch = (issue: Issue) => `night-crew/${issue.id}`;
export const tree = (dir: string, issue: Issue) => join(dir, 'worktrees', issue.id);

// Resolve before entering any target worktree. Never search the working directory or relative PATH entries.
export function resolveExecutable(name: 'git' | 'gh') {
  const windows = process.platform === 'win32';
  for (const entry of (process.env.PATH ?? '').split(delimiter)) {
    const dir = windows ? entry.replace(/^"(.*)"$/, '$1') : entry;
    if (!isAbsolute(dir) || (windows && !/^[A-Za-z]:[\\/]/.test(dir))) continue;
    try {
      const path = realpathSync(join(dir, windows ? `${name}.exe` : name));
      if (!lstatSync(path).isFile()) continue;
      accessSync(path, constants.X_OK);
      return path;
    } catch {
      // No accessible executable in this directory.
    }
  }
  throw new Error(`${name} not found in an absolute PATH directory`);
}

const gitPath = resolveExecutable('git');

export function gitRaw(cwd: string, args: string[], input?: string) {
  return execFileSync(gitPath, ['-c', 'core.autocrlf=false', ...args], {
    cwd, input, encoding: 'utf8', timeout: 15000, stdio: 'pipe', windowsHide: true,
  });
}

export function git(cwd: string, ...args: string[]) {
  return gitRaw(cwd, args).trimEnd();
}

export async function prepareRepo(dir: string, retries = 2) {
  const root = repo(dir);
  if (!existsSync(root)) {
    // Only expose a complete sample repository. Interrupted builds stay in scratch space.
    const scratch = join(dir, `build-${crypto.randomUUID()}.tmp`);
    cpSync(fixture, scratch, { recursive: true });
    git(scratch, 'init', '-b', 'baseline');
    git(scratch, 'add', '.');
    git(scratch, 'commit', '-m', 'Record the simulated baseline');
    // On Windows a recently exited Git process can briefly leave the directory busy.
    for (let attempt = 0; ; attempt++) {
      try {
        await rename(scratch, root);
        break;
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        if (attempt >= retries || existsSync(root) || (code !== 'EPERM' && code !== 'EBUSY')) throw error;
        await wait(100 * (attempt + 1));
      }
    }
  }
  if (git(root, 'branch', '--show-current') !== 'baseline' || git(root, 'status', '--porcelain')) {
    throw new Error('Unexpected baseline repository state');
  }
  return git(root, 'rev-parse', 'HEAD');
}

export function assertTree(dir: string, issue: Issue, base: string) {
  const path = tree(dir, issue);
  const common = git(path, 'rev-parse', '--path-format=absolute', '--git-common-dir');
  if (lstatSync(path).isSymbolicLink() || realpathSync(common) !== realpathSync(join(repo(dir), '.git')) ||
      realpathSync(git(path, 'rev-parse', '--show-toplevel')) !== realpathSync(path) ||
      git(path, 'branch', '--show-current') !== branch(issue) || git(path, 'rev-parse', 'HEAD') !== base) {
    throw new Error(`Unexpected worktree for ${issue.id}; human review required`);
  }
  return path;
}

function realDirectory(path: string) {
  const stat = lstatSync(path, { throwIfNoEntry: false });
  if (stat && !stat.isDirectory()) throw new Error(`Unexpected worktree directory: ${path}`);
  return Boolean(stat);
}

function metadata(path: string) {
  const stat = lstatSync(path, { throwIfNoEntry: false });
  if (!stat) return undefined;
  if (!stat.isFile()) throw new Error(`Unexpected worktree metadata: ${path}`);
  return readFileSync(path, 'utf8').trim();
}

function interruptedAdd(dir: string, path: string, admin: string) {
  // Check each ancestor separately: a junction above either leaf also redirects deletion.
  realDirectory(join(dir, 'worktrees'));
  realDirectory(repo(dir));
  realDirectory(join(repo(dir), '.git'));
  realDirectory(join(repo(dir), '.git', 'worktrees'));
  const present = realDirectory(path);
  if (!realDirectory(admin)) {
    if (present && readdirSync(path).length === 0) return () => rmdirSync(path);
    return undefined;
  }
  if (metadata(join(admin, 'locked')) !== 'initializing') {
    if (!present) throw new Error(`Missing worktree: ${path}`);
    return undefined;
  }

  const dotGit = join(path, '.git');
  const target = metadata(join(admin, 'gitdir'));
  if (target !== undefined && resolve(admin, target) !== resolve(dotGit)) {
    throw new Error(`Mismatched worktree gitdir: ${admin}`);
  }
  if (present && readdirSync(path).length) {
    const link = metadata(dotGit);
    if (!link?.startsWith('gitdir: ') || resolve(path, link.slice(8)) !== resolve(admin)) {
      throw new Error(`Mismatched worktree: ${path}`);
    }
  }
  return () => {
    if (present) rmSync(path, { recursive: true });
    rmSync(admin, { recursive: true });
  };
}

export function prepareTree(dir: string, issue: Issue, base: string) {
  if (basename(issue.id) !== issue.id || basename(resolve(issue.id)) !== issue.id) {
    throw new Error('Invalid worktree name');
  }
  const path = tree(dir, issue);
  const name = branch(issue);
  const marker = join(dir, 'worktrees', `${issue.id}.owner`);
  mkdirSync(join(dir, 'worktrees'), { recursive: true });
  const existing = git(repo(dir), 'branch', '--list', name);
  if (!existsSync(marker)) {
    if (existing || existsSync(path)) throw new Error(`Unexpected branch or worktree: ${name}`);
    writeFileSync(marker, base, { flag: 'wx' });
  }
  if (readFileSync(marker, 'utf8') !== base) throw new Error('Worktree ownership mismatch');
  const admin = join(repo(dir), '.git', 'worktrees', issue.id);
  const discard = interruptedAdd(dir, path, admin);
  if (discard || !existsSync(path)) {
    if (existing && git(repo(dir), 'rev-parse', name) !== base) throw new Error('Branch moved');
    discard?.();
    git(repo(dir), 'worktree', 'add', ...(existing ? [path, name] : ['-b', name, path, base]));
  }
  return assertTree(dir, issue, base);
}
