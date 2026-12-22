import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { git } from '../tools/git.js';
import { compareNames } from '../tools/order.js';
import type { Summary } from '../types.js';
import type { Issue } from './cloud.js';
import { locations } from './locations.js';
import { formatting, loadTarget } from './target.js';
import type { Plan } from './prepare.js';

type Trial = { rule: string; accepted: boolean; features: string[] };
type Count = { trials: number; accepted: number };
const mean = (row?: Count) => row ? (row.accepted + 1) / (row.trials + 2) : 0.5;
const odds = (p: number) => Math.log(p / (1 - p));

export function fit(trials: Trial[]) {
  const counts = (keys: (row: Trial) => string[]) => {
    const groups: Record<string, Count> = Object.create(null);
    for (const row of trials) {
      for (const key of keys(row)) {
        const group = groups[key] ??= { trials: 0, accepted: 0 };
        group.trials++;
        if (row.accepted) group.accepted++;
      }
    }
    return groups;
  };
  const all = { trials: trials.length, accepted: trials.filter(t => t.accepted).length };
  const rules = counts(t => [t.rule]);
  const features = Object.entries(counts(t => t.features)).map(([name, row]) => ({ name, ...row,
    // Shrink small cells towards a neutral adjustment. Do not treat correlated features as independent votes.
    adjustment: (odds(mean(row)) - odds(mean(all))) * row.trials / (row.trials + 8) / 4,
  })).sort((a, b) => Math.abs(b.adjustment) - Math.abs(a.adjustment) || compareNames(a.name, b.name));
  return { prior: { alpha: 1, beta: 1 }, ...all, rules, features };
}
export type Model = ReturnType<typeof fit>;
export function predict(model: Model, rule: string, features: string[]) {
  const change = model.features.filter(f => features.includes(f.name)).reduce((n, f) => n + f.adjustment, 0);
  const prior = mean(model.rules[rule]);
  const probability = change === 0 ? prior : 1 / (1 + Math.exp(-odds(prior) - change));
  const value = formatting(rule) ? 0.1 : 1;
  return { probability, value, score: probability * value, features };
}

function features(issue: Issue, covered: boolean, churn?: number) {
  const names = [covered ? 'line covered' : 'line uncovered'];
  if (issue.context) {
    names.push(issue.context.lines <= 30 ? 'small function' : 'large function');
    names.push(issue.context.standalone ? 'standalone' : 'nested or method');
  }
  if (churn !== undefined) names.push(churn >= 3 ? 'frequent file changes' : 'low file churn');
  return names;
}

// Only labels from tracked target summaries at a single commit. Reconstruct covariates at
// the recorded pin, never from the working tree, model outputs, synthetic traps or this run.
export function training(revision: string) {
  const files = git('.', 'ls-tree', '-r', '--name-only', revision, '--', 'runs/').split('\n');
  const pins = ['css-tree', 'decimal', 'fast-xml-parser'].map(loadTarget);
  const trials: Trial[] = [];
  const sources: string[] = [];
  for (const file of files.filter(f => f.endsWith('/summary.json') && f.includes('/batches/'))) {
    const prefix = file.slice(0, -'summary.json'.length);
    const read = (name: string) => JSON.parse(git('.', 'show', `${revision}:${prefix}${name}`));
    const { completed }: { completed: Summary[] } = read('summary.json');
    if (!completed.length) continue;
    const { decisions }: Plan = read('plan.json');
    const pin = read('target.json').revision;
    const target = pins.find(t => t.revision === pin && existsSync(join(t.path, '.git')));
    for (const result of completed) {
      const issue = decisions.find(row => row.chosen && row.issue.id === result.id)?.issue;
      if (!issue) continue;
      let churn: number | undefined;
      if (target) {
        issue.context = locations(issue.file, git(target.path, 'show', `${pin}:${issue.file}`))(issue.line);
        churn = changes(target.path, pin, issue.file);
      }
      trials.push({ rule: issue.rule, accepted: result.status === 'accepted', features: features(issue, true, churn) });
      sources.push(`${file}#${result.id}`);
    }
  }
  return { revision, sources, ...fit(trials) };
}

function changes(root: string, revision: string, file: string) {
  const recent = new Set(git(root, 'log', '-50', '--format=%H', revision).split('\n'));
  return git(root, 'log', '-3', '--format=%H', revision, '--', `:(literal)${file}`).split('\n').filter(sha => recent.has(sha)).length;
}

export function rank(model: Model, root: string, issues: Issue[], coverage: Record<string, number[]>) {
  const churn = new Map<string, number>();
  const scores = new Map<string, ReturnType<typeof predict>>();
  for (const issue of issues) {
    const covered = coverage[issue.file]?.includes(issue.line) ?? false;
    if (!covered || issue.unsafe) continue;
    if (!churn.has(issue.file)) churn.set(issue.file, changes(root, 'HEAD', issue.file));
    scores.set(issue.id, predict(model, issue.rule, features(issue, covered, churn.get(issue.file))));
  }
  return scores;
}
