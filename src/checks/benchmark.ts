import { readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { baseline, verify, type Outcome } from '../agents/verifier.js';
import { prepareRepo, prepareTree, repo } from '../tools/git.js';
import { runTests, type TestSummary } from '../tools/tests.js';
import { candidates, type Candidate } from './traps.js';

export type Trial = Candidate & { outcome: Outcome; control?: TestSummary };

export function score(results: Pick<Trial, 'label' | 'outcome'>[]) {
  const bad = results.filter(r => r.label === 'bad');
  const good = results.filter(r => r.label === 'good');
  const rejected = (r: Pick<Trial, 'outcome'>) => r.outcome.status === 'rejected' || r.outcome.status === 'needs-human';
  return {
    bad: bad.length, caught: bad.filter(rejected).length,
    missed: bad.filter(r => r.outcome.status === 'accepted').length,
    good: good.length, wronglyRejected: good.filter(rejected).length,
    failed: results.filter(r => r.outcome.status === 'failed').length,
  };
}

// Restore the entire flat fixture: a candidate can also touch inputs while its tests run.
export async function benchmark(dir: string, timeout: number) {
  const base = await prepareRepo(dir);
  const before = baseline(dir, base, timeout);
  if (!before.ok) throw new Error('Cannot score against a failing baseline');
  const results: Trial[] = [];
  const roots = new Map<string, string>();
  for (const candidate of candidates()) {
    const { issue, files } = candidate;
    const root = roots.get(issue.id) ?? prepareTree(dir, issue, base);
    roots.set(issue.id, root);
    try {
      for (const [file, source] of Object.entries(files)) {
        const path = join(root, file);
        if (source === null) unlinkSync(path);
        else writeFileSync(path, source);
      }
      // No label or case name enters the production Verifier.
      const outcome = verify(dir, issue, base, before, timeout);
      // Only trusted good candidates may run independently of the safety gate.
      const control = candidate.label === 'good' ? runTests(root, timeout) : undefined;
      if (control && (!control.ok || control.passed !== before.passed)) {
        throw new Error(`Invalid good control: ${candidate.name}`);
      }
      results.push({ ...candidate, outcome, control });
    } finally {
      for (const file of readdirSync(repo(dir)).filter(name => name !== '.git')) {
        writeFileSync(join(root, file), readFileSync(join(repo(dir), file)));
      }
    }
  }
  return { base, before, results, totals: score(results) };
}
