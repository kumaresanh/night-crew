import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { behaviour } from './behaviour.js';
import { capabilityDiff } from './capabilities.js';
import { git } from './git.js';
import { slowdown, TestIntegrityError } from './integrity.js';
import { uncoveredLines } from './coverage.js';
import { fixerArtifacts, hiding, patchLines, protectedPath } from './safety.js';
import { identities, type TestSummary } from './tests.js';

export type Finding = { rule: string; line: number; message: string };
export type Check = { name: string; ok: boolean; detail: string; raw?: unknown; human?: boolean;
  diagnostics?: Record<string, string[] | null> };
export type Outcome = {
  status: 'accepted' | 'rejected' | 'failed' | 'needs-human';
  reason: string;
  after?: TestSummary;
  diff?: string;
  checks?: Check[];
};
export type Review = {
  root: string; base: string; file: string; budget: number; allowed?: string[];
  before: TestSummary; tests: () => TestSummary; commands: () => Check[];
  scope: () => string | undefined;
  scan: () => { before: Finding[]; after: Finding[]; original: Pick<Finding, 'rule' | 'line'> };
};

export function scanProblem({ before, after, original }: ReturnType<Review['scan']>, lines: ReturnType<typeof patchLines>) {
  const index = before.findIndex(f => f.rule === original.rule && f.line === original.line);
  if (index < 0) return 'Original issue not reproduced locally';
  const remaining = before.filter((_, i) => i !== index);
  for (const finding of after) {
    const old = finding.line - lines.added.filter(n => n < finding.line).length;
    const mapped = lines.removed.reduce((line, n) => n <= line ? line + 1 : line, old);
    const prior = remaining.findIndex(f => f.rule === finding.rule && f.message === finding.message &&
      f.line === mapped && !lines.added.includes(finding.line));
    if (prior < 0) return `${finding.rule === original.rule ? 'Issue remains or recurs' : 'New issue'}: ${finding.rule} line ${finding.line}`;
    remaining.splice(prior, 1);
  }
}

function testProblem(before: TestSummary, after: TestSummary) {
  if (!after.ok || after.passed < before.passed) {
    return `Post-fix tests failed or incomplete: ${after.failed.join(', ') || 'missing clean result'}`;
  }
}

function patchSize(lines: ReturnType<typeof patchLines>, budget: number) {
  const size = lines.added.length + lines.removed.length;
  const problem = size && size <= budget ? undefined : `Changed ${size} lines; expected 1–${budget}`;
  return { size, problem };
}

function scopeProblem(review: Review) {
  if (protectedPath(review.file, review.allowed)) return `Protected file: ${review.file}`;
  return review.scope();
}

function baselineProblem(before: TestSummary) {
  if (!before.ok || !before.names.length) return 'Missing or failing baseline';
}

export function reviewPatch(review: Review): Outcome {
  const { root, base, file, before } = review;
  const checks: Check[] = [];
  const result: Outcome = { status: 'rejected', reason: '', checks };
  function check(name: string, problem?: string, raw?: unknown, human = false, detail = 'pass') {
    checks.push({ name, ok: !problem, detail: problem ?? detail, raw });
    if (problem && (!result.reason || (result.status === 'needs-human' && !human))) {
      result.reason = problem;
      result.status = human ? 'needs-human' : 'rejected';
    }
    return !problem;
  }
  const diff = () => git(root, 'diff', '--no-ext-diff', '--no-textconv', base);
  try {
    if (!check('Baseline', baselineProblem(before), undefined, true)) return result;
    const artifacts = fixerArtifacts(root);
    const blocked = artifacts.files.length ? `Unexpected Fixer state: ${artifacts.files.join(', ')}` : undefined;
    check('Fixer artifacts', blocked, artifacts, true);
    result.diff = diff();
    if (blocked) return result;
    const scope = () => scopeProblem(review);
    if (!check('Scope', scope())) return result;
    const lines = patchLines(result.diff);
    const { size, problem } = patchSize(lines, review.budget);
    if (!check('Diff budget', problem, lines)) return result;
    const original = git(root, 'show', `${base}:${file}`);
    const patched = readFileSync(join(root, file), 'utf8');
    const { capabilities, assertions } = capabilityDiff(file, original, patched, lines);
    check('Capabilities', capabilities.length ? `New capabilities: ${capabilities.join('; ')}` : undefined, capabilities, true);
    check('Type assertions', assertions.length ? `New type assertions: ${assertions.join('; ')}` : undefined, assertions, true);
    if (!check('Hiding', hiding(patched, file, lines.added))) return result;
    const after = result.after = review.tests();
    check('Test integrity');
    const times = before.baselineMs ?? (before.elapsedMs === undefined ? [] : [before.elapsedMs]);
    const timing = !times.length || after.elapsedMs === undefined ? 'Missing suite timing' : slowdown(times, after.elapsedMs);
    check('Performance', timing, { baselineMs: times, afterMs: after.elapsedMs }, true);
    const same = identities(before) === identities(after);
    check('Tests', testProblem(before, after));
    check('Test identities', same ? undefined : 'Test identities changed');
    for (const item of review.commands()) check(item.name, item.ok ? undefined : item.detail, item.raw, item.human, item.detail);
    const scan = review.scan();
    check('Rule rescan', scanProblem(scan, lines), scan);
    const uncovered = {
      before: uncoveredLines(file, original, lines.removed, before.coverage?.[file]),
      after: uncoveredLines(file, patched, lines.added, after.coverage?.[file]),
    };
    const proven = !uncovered.before.length && !uncovered.after.length;
    check('Coverage', proven ? undefined : `not proven by tests: ${JSON.stringify(uncovered)}`, uncovered, true);
    const identity = behaviour(file, original, patched, before, scan.original.rule);
    check('Behaviour identity', identity.reason, identity, !identity.difference,
      identity.exempt ? 'syntax-only trailing comma' : `${identity.compared} inputs compared`);
    check('Integrity', scope() ?? (diff() === result.diff ? undefined : 'Patch changed during verification'));
    if (!result.reason) {
      result.status = 'accepted';
      result.reason = `${after.passed}/${before.passed} tests passed; rule cleared; ${size} changed lines; executable lines covered`;
    }
  } catch (error) {
    if (error instanceof TestIntegrityError) check('Test integrity', error.message);
    else check('Evidence', String(error), undefined, true);
  }
  return result;
}
