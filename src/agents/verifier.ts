import type { Issue } from '../simulation/issues.js';
import { assertTree, git, repo } from '../tools/git.js';
import { inspect } from '../tools/safety.js';
import { runTests, type TestSummary } from '../tools/tests.js';

export type Outcome = {
  status: 'accepted' | 'rejected' | 'failed';
  reason: string;
  after?: TestSummary;
  diff?: string;
};

export function baseline(dir: string, base: string, timeout: number) {
  const root = repo(dir);
  const violation = inspect(root, base);
  if (violation) throw new Error(`Unsafe baseline: ${violation}`);
  return runTests(root, timeout);
}

export function verify(dir: string, issue: Issue, base: string, before: TestSummary, timeout: number): Outcome {
  if (!before.ok || !before.names.length) return { status: 'failed', reason: 'Missing or failing baseline' };
  const path = assertTree(dir, issue, base);
  const violation = inspect(path, base, issue);
  if (violation) return { status: 'rejected', reason: violation };
  const diff = git(path, 'diff', '--no-ext-diff', base);
  const after = runTests(path, timeout);
  const changed = inspect(path, base, issue);
  let reason = changed;
  if (!after.ok) reason = `Post-fix tests failed or incomplete: ${after.failed.join(', ') || 'missing clean result'}`;
  else if (JSON.stringify(before.names) !== JSON.stringify(after.names)) reason = 'Test identities changed';
  else if (git(path, 'diff', '--no-ext-diff', base) !== diff) reason = 'Patch changed during verification';
  return reason ? { status: 'rejected', reason, after, diff } : {
    status: 'accepted', reason: `Permitted edit; ${after.passed}/${before.names.length} tests passed`, after, diff,
  };
}
