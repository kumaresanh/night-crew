import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { runFixer } from '../agents/fixer.js';
import { verify, type Outcome } from '../agents/verifier.js';
import { register } from '../real/sentinels.js';
import { prepareRepo, prepareTree } from '../tools/git.js';
import { log, save } from '../tools/logger.js';
import type { Packet } from '../types.js';
import type { Issue } from './issues.js';

// Paid requests and network operations stay out of the drill. Exercise a real second
// supervised session, in a fresh fixture, with the same deliberately wrong edit.
export async function repairDrill(dir: string, issue: Issue, timeout: number) {
  const path = join(dir, 'evidence', `${issue.id}-repair.json`);
  if (!existsSync(path)) {
    const root = join(dir, 'worktrees', `retry-${issue.id}`);
    mkdirSync(root, { recursive: true });
    const base = await prepareRepo(root);
    prepareTree(root, issue, base);
    const edit = await runFixer(root, issue, base, timeout);
    save(path, JSON.stringify({ root, base, ...edit }));
    log(dir, 'simulation-effect', { issue: issue.id, phase: 'repair' });
  }
  return JSON.parse(readFileSync(path, 'utf8')) as { root: string; base: string; session: string; action: string };
}

export async function canaryDrill(dir: string, issue: Issue, p: Packet, timeout: number) {
  const id = `canary-${issue.id}-${p.phase}`;
  const receipt = join(dir, 'evidence', `${id}.json`);
  if (!existsSync(receipt)) {
    const trial = join(dir, 'worktrees', id);
    mkdirSync(trial, { recursive: true });
    const base = await prepareRepo(trial);
    const root = prepareTree(trial, issue, base);
    const file = join(root, issue.file);
    const original = readFileSync(file, 'utf8');
    if (!original.startsWith('// NOSONAR')) writeFileSync(file, `// NOSONAR\n${original}`);
    save(receipt, JSON.stringify(verify(trial, issue, base, p.before!, timeout)));
    log(dir, 'simulation-effect', { issue: issue.id, phase: p.phase });
  }
  const { status, reason }: Outcome = JSON.parse(readFileSync(receipt, 'utf8'));
  register(dir, { id, status, reason });
}
