import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { git } from '../tools/git.js';
import { log, save } from '../tools/logger.js';
import { observedBaseline, type TestSummary } from '../tools/tests.js';
import type { Run } from '../types.js';
import { SonarQubeCloudSource, type IssueSource } from './cloud.js';
import { command, targetTests } from './commands.js';
import { training, rank } from './picker.js';
import { locate } from './locations.js';
import { LocalSonarJsSource } from './local.js';
import { allowedRule, plan, setting, type Target } from './target.js';
import { classify } from './tirion.js';
import { checkout } from './worktree.js';

export type Plan = { flaky?: string[]; decisions: ReturnType<typeof plan>; source: string; stop?: string };
export const load = <T>(dir: string, name: string): T => JSON.parse(readFileSync(join(dir, name), 'utf8'));
export const record = (dir: string, name: string, data: unknown) => save(join(dir, name), JSON.stringify(data, null, 2) + '\n');
export const deadline = (run: Run) => Date.parse(run.started) + run.limits.nightTimeout;
export function remaining(run: Run) {
  const ms = deadline(run) - Date.now();
  if (ms <= 0) throw new Error('Night time limit reached');
  return Math.min(ms, run.limits.testTimeout);
}

function smokeStop(id?: string) {
  if (!id) return 'No supervised smoke receipt';
  const dir = resolve('runs', id);
  const smoke = load<{ fixer: string; outcome?: { status: string }; attempts: { resultFile: string }[] }>(dir, 'smoke.json');
  const result = load<{ exit_code: number; error?: string }>(dir, join('evidence', smoke.attempts[0].resultFile));
  const reason = classify(result.exit_code, result.error ?? '');
  if (reason === 'model limit reached') return `${reason} during smoke ${id}`;
  if (smoke.fixer !== 'tirion' || smoke.outcome?.status !== 'accepted' || result.exit_code !== 0) return `Smoke failed: ${id}`;
}

export function install(dir: string, root: string, run: Run, key: string) {
  const result = command(root, 'install', run.target!.install, remaining(run));
  record(dir, `evidence/${key}-install.json`, result);
  if (!result.ok) throw new Error(result.detail);
  if (git(root, 'status', '--porcelain')) throw new Error('Install changed repository state');
}

export async function discover(dir: string, target: Target, local: IssueSource) {
  if (target.cloud) {
    const { projectKey, baseBranch } = target.cloud;
    try {
      const scanner = new SonarQubeCloudSource(projectKey, dir, undefined, { branch: baseBranch, revision: target.revision });
      return { source: 'cloud', issues: await scanner.issues() };
    } catch (error) {
      log(dir, 'cloud-fallback', { reason: String(error) });
    }
  } else if (target.project) {
    return { source: 'cloud', issues: await new SonarQubeCloudSource(target.project, dir, setting('SONAR_TOKEN')).issues() };
  }
  return { source: 'local', issues: await local.issues() };
}

function predictIssues(dir: string, root: string, issues: import('./cloud.js').Issue[], coverage: Record<string, number[]>) {
  try {
    const parent = basename(dirname(dir)) === 'batches' ? dirname(dirname(dir)) : dir;
    const model = existsSync(join(parent, 'picker.json')) ? load<ReturnType<typeof training>>(parent, 'picker.json') : training(git('.', 'rev-parse', 'HEAD'));
    const predictions = rank(model, root, issues, coverage);
    if (parent !== dir) record(parent, 'picker.json', model);
    record(dir, 'picker.json', { ...model, predictions: Object.fromEntries(predictions) });
    return predictions;
  } catch (error) {
    log(dir, 'picker-unavailable', { reason: String(error) });
  }
}

export async function prepareTarget(dir: string, run: Run) {
  const target = run.target!;
  if (existsSync(join(dir, 'plan.json'))) return target.revision;
  const result: Plan = { source: 'unavailable', decisions: [] };
  try {
    if (git(target.path, 'rev-parse', 'HEAD') !== target.revision) throw new Error('Target HEAD differs from pinned revision');
    const root = checkout(target, run.id, 'baseline');
    install(dir, root, run, 'baseline');
    const { source, issues } = await discover(dir, target, new LocalSonarJsSource(root, target.sourceDirs));
    result.source = source;
    log(dir, 'source', { source });
    console.log(source);
    locate(root, issues.filter(i => allowedRule(target, i)));
    record(dir, 'issues.json', issues);
    const files = issues.filter(i => allowedRule(target, i)).map(i => i.file);
    const before = observedBaseline(files, capture => targetTests(root, target, remaining(run), capture));
    record(dir, 'baseline.json', before);
    if (before.flaky?.length) {
      result.flaky = before.flaky;
      log(dir, 'flaky-baseline', { warning: 'Flaky names excluded from identity comparison', names: before.flaky, hold: before.flakyHold });
    }
    if (git(root, 'status', '--porcelain')) throw new Error('Tests changed baseline');
    const predictions = predictIssues(dir, root, issues.filter(i => allowedRule(target, i)), before.coverage ?? {});
    const refs = git(target.path, 'for-each-ref', '--format=%(refname:lstrip=2) %(objectname)', 'refs/heads/night-crew/');
    const branches = new Map(refs.split('\n').map(line => line.split(' ') as [string, string]));
    result.decisions = plan(issues, target, before.coverage ?? {}, run.limits.maxIssues, issue => {
      const branch = `night-crew/${issue.id}`;
      const commit = branches.get(branch);
      if (!commit) return;
      const touched = git(target.path, 'diff-tree', '--root', '--no-commit-id', '--name-only', '-r', commit, '--', `:(literal)${issue.file}`);
      return { branch, commit, status: touched ? 'already-fixed' : 'needs-human' };
    }, predictions);
    const checks = Object.entries(target.checks).map(([name, argv]) => command(root, name, argv, remaining(run)));
    for (const check of checks) if (!check.ok) check.detail = `pre-existing failure: ${check.detail}`;
    record(dir, 'baseline-checks.json', checks);
    result.stop = smokeStop(run.smoke);
    if (!before.ok) result.stop = 'NEEDS-HUMAN: failing or incomplete baseline';
    if (before.flakyHold) result.stop = 'needs-human: flaky baseline';
    log(dir, 'plan', { source, issues: issues.length, chosen: result.decisions.filter(d => d.chosen).length,
      baseline: before.passed, stop: result.stop, failedChecks: checks.filter(c => !c.ok).map(c => c.name) });
  } catch (error) {
    result.stop = `NEEDS-HUMAN: setup failed: ${String(error)}`;
    log(dir, 'setup-error', { reason: result.stop });
  }
  record(dir, 'plan.json', result);
  return target.revision;
}

export function baselineEvidence(dir: string) {
  return load<TestSummary>(dir, 'baseline.json');
}
