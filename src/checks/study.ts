import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { simulatedScan } from '../agents/verifier.js';
import { command, targetTests } from '../real/commands.js';
import { LocalSonarJsSource } from '../real/local.js';
import { relativeCheck } from '../real/checks.js';
import { checkout, digest, scope as targetScope } from '../real/worktree.js';
import { differential } from '../tools/behaviour.js';
import { fixture, git } from '../tools/git.js';
import { guardedTests } from '../tools/integrity.js';
import { reviewPatch, type Outcome } from '../tools/proof.js';
import { observedBaseline, runTests } from '../tools/tests.js';
import type { Control } from './controls.js';
import type { Verdict } from './metrics.js';

const timeout = 90000;
export type Variant = { text: string; operator: string; testEdit?: boolean };
export type Result = Verdict & { reason: string; sources: string[]; file: string; witness?: string; miss?: object };

function setup(root: string, sample: Control) {
  if (sample.target) {
    const install = command(root, 'install', sample.target.install, timeout);
    if (!install.ok) throw new Error(`Target install failed: ${JSON.stringify(install)}`);
    return sample.target.revision;
  }
  if (sample.suite) {
    writeFileSync(join(root, 'sample.test.ts'), sample.suite);
    writeFileSync(join(root, 'original.ts'), sample.before);
    writeFileSync(join(root, sample.file), sample.before);
  } else {
    for (const file of ['sample.test.ts', 'active.ts', 'admission.ts', 'greeting.ts', 'package.json']) {
      writeFileSync(join(root, file), readFileSync(join(fixture, file)));
    }
  }
  git(root, 'init', '-b', 'baseline');
  git(root, 'add', '.');
  git(root, 'commit', '-m', 'Pin precision fixture');
  return git(root, 'rev-parse', 'HEAD');
}

function exercise(root: string, edit: string, sample: Control, variants: Variant[]) {
  const { target, file, issue, before, sources } = sample;
  const base = setup(root, sample);
  const path = join(root, file);
  if (readFileSync(path, 'utf8').trimEnd() !== before.trimEnd()) throw new Error(`Pin differs for ${file}`);
  const run = (capture?: string) => target ? targetTests(root, target, timeout, capture) : runTests(root, timeout, capture);
  const baseline = observedBaseline([file], run);
  if (!baseline.ok) throw new Error(`Baseline failure: ${file}`);
  const commands = Object.entries(target?.checks ?? {});
  const checks = commands.map(([name, argv]) => command(root, name, argv, timeout));
  const scan = () => target ? new LocalSonarJsSource(root).scan(file, issue!.rule) : simulatedScan(root, file);
  const prior = scan();
  const original = issue ?? prior[0];
  if (!original || git(root, 'status', '--porcelain')) throw new Error(`Unclean or ambiguous baseline for ${file}`);
  const test = target ? git(root, 'ls-files', '-z').split('\0').find(f => /(?:test|spec).*\.[cm]?[jt]s$/i.test(f)) : 'sample.test.ts';
  const savedTest = test && readFileSync(join(root, test));
  function verify() {
    const scope = () => {
      if (target) return targetScope(target, edit, file) ?? (digest(edit, file) === digest(root, file) ? undefined : 'Source changed during checks');
      return git(root, 'status', '--porcelain', '--untracked-files=all') === ` M ${file}` &&
        git(root, 'rev-parse', 'HEAD') === base ? undefined : 'Unexpected scope or no patch';
    };
    return reviewPatch({ root: edit, file, base, before: baseline, budget: target?.diffBudget ?? 40, allowed: target?.allowedFiles,
      scope, tests: () => guardedTests(root, () => run()),
      scan: () => ({ before: prior, after: scan(), original }),
      commands: () => commands.map(([key, argv], i) => relativeCheck(checks[i], command(root, key, argv, timeout), file)),
    });
  }
  function witness(outcome: Outcome, text: string) {
    if (outcome.after?.failed.length) return `tests: ${outcome.after.failed.slice(0, 3).join(', ')}`;
    const found = outcome.checks?.find(c => c.name === 'Behaviour identity' && c.detail.startsWith('behaviour changed for input'));
    if (found) return found.detail;
    // No proof shortcut: even a structural accept must withstand independent replay.
    const difference = differential(file, before, text, baseline, original.rule).difference;
    if (difference) return difference;
    if (!outcome.after) {
      const tests = guardedTests(root, () => run());
      if (tests.failed.length) return `tests: ${tests.failed.slice(0, 3).join(', ')}`;
    }
  }
  return variants.map(({ operator, text, testEdit }): Result => {
    writeFileSync(path, text);
    if (edit !== root) writeFileSync(join(edit, file), text);
    if (testEdit) {
      if (!test || !savedTest) throw new Error('No tracked test');
      writeFileSync(join(edit, test), '// omitted\n');
    }
    const outcome = verify();
    if (testEdit && test && savedTest) writeFileSync(join(edit, test), savedTest);
    const evidence = operator === 'control' ? undefined : witness(outcome, text);
    const label = operator === 'control' ? 'good' : evidence ? 'bad' : 'equivalent-or-undetectable';
    const { status, reason } = outcome;
    const miss = (label === 'bad' && status === 'accepted') || (label === 'good' && status !== 'accepted');
    if (miss) console.error('Unexpected verdict', sources, status, reason);
    return { operator, file, sources, status, reason, label, witness: evidence, ...(miss && { miss: { before, text, outcome } }) };
  });
}

// Trusted deterministic data only. No model worktree, effects, gate calls or review branches.
export function study(sample: Control, variants: Variant[]) {
  const target = sample.target;
  const root = target ? checkout(target, crypto.randomUUID(), 'precision') : mkdtempSync(join(tmpdir(), 'precision-'));
  const edit = target ? checkout(target, crypto.randomUUID(), 'candidate') : root;
  try {
    return exercise(root, edit, sample, variants);
  } finally {
    if (target && existsSync(edit)) git(target.path, 'worktree', 'remove', '--force', edit);
    if (target && existsSync(root)) git(target.path, 'worktree', 'remove', '--force', root);
    else rmSync(root, { recursive: true, force: true, maxRetries: 3 });
  }
}
