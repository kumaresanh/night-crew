import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseEnv } from 'node:util';
import { FileSlots } from './locations.js';
import { parserIssue } from '../tools/builtins.js';
import { protectedPath } from '../tools/safety.js';
import type { Issue } from './cloud.js';
import type { Coverage } from '../tools/coverage.js';

export type Cloud = { organization: string; projectKey: string; remote: string; baseBranch: string; gateTimeoutMs?: number };

export function validateCloud(cloud: Cloud) {
  const { organization, projectKey, remote, baseBranch, gateTimeoutMs } = cloud;
  if (![organization, projectKey, remote, baseBranch].every(v => typeof v === 'string' && v.length > 0) ||
      !/^[\w-]+$/.test(organization) || !/^[\w.:-]+$/.test(projectKey) ||
      !/^https:\/\/github\.com\/[\w-]+\/[\w-][\w.-]*\.git$/.test(remote) ||
      !/^[\w.-]+(?:\/[\w.-]+)*$/.test(baseBranch) ||
      (gateTimeoutMs !== undefined && (!Number.isSafeInteger(gateTimeoutMs) || gateTimeoutMs < 1))) {
    throw new Error('Invalid Cloud configuration');
  }
}

export type Target = {
  cloud?: Cloud;
  localFallbackRules?: string[];
  path: string; revision: string; install: string[]; test: string[]; reporter: 'jasmine' | 'node-tap' | 'mocha' | 'group-counts';
  checks: Record<string, string[]>; allowedRules: string[]; allowedFiles?: string[];
  project?: string; diffBudget: number; sourceDirs?: string[];
};
export function setting(name: string) {
  return process.env[name] ?? (existsSync('.env') ? parseEnv(readFileSync('.env', 'utf8'))[name] : undefined);
}

function command(value: unknown): value is string[] {
  return Array.isArray(value) && value.length > 0 && value.every(v => typeof v === 'string' && v.length > 0);
}

export function loadTarget(name: string): Target {
  if (!/^[\w-]+$/.test(name)) throw new Error('Expected a target name');
  const target: Target = JSON.parse(readFileSync(resolve('targets', `${name}.json`), 'utf8'));
  if (!target.path || !/^[a-f0-9]{40}$/.test(target.revision) || !command(target.install) ||
      !command(target.test) || !['jasmine', 'node-tap', 'mocha', 'group-counts'].includes(target.reporter) || !target.checks ||
      !Object.values(target.checks).every(command) || !command(target.allowedRules) ||
      (target.localFallbackRules !== undefined && !command(target.localFallbackRules)) ||
      (target.allowedFiles && !command(target.allowedFiles)) || !Number.isSafeInteger(target.diffBudget) || target.diffBudget < 1) {
    throw new Error('Invalid target configuration');
  }
  if (target.cloud !== undefined) validateCloud(target.cloud);
  return { ...target, path: resolve(target.path) };
}

// Explicit, conservative subset: redundant wrappers, duplicate syntax and dead declarations.
export const safety = ['S1125', 'S1488', 'S3626', 'S1126', 'S1940', 'S4165', 'S1128', 'S1066', 'S1854', 'S1481',
  'S1264', 'S1871', 'S2737', 'S4624', 'S6353', 'S6397', 'S6035', 'S6326', 'S1121', 'S1110', 'S3723'];
export const formatting = (rule: string) => rule === 'S3723' || rule === 'S1110';
const severity = ['MAJOR', 'MINOR', 'INFO'];

// S2871 is a type-aware problem rule, not a local suggestion. Opt in only for Cloud.
export function allowedRule(target: Target, issue: Issue) {
  const fallback = target.cloud && issue.source === 'local';
  const rules = fallback ? target.localFallbackRules ?? target.allowedRules : target.allowedRules;
  const exact = target.cloud && issue.source === 'cloud' &&
    (issue.rule === 'S2871' || (issue.rule === 'S7773' && parserIssue(issue.message)));
  return rules.includes(issue.rule) && (exact || safety.includes(issue.rule));
}

function skip(issue: Issue, target: Target, coverage: Coverage) {
  if (issue.unsafe) return issue.unsafe;
  if (issue.rule === 'S1121' && issue.source !== 'local') return 'Unverified assignment order';
  if (!/^[\w-]{1,90}$/.test(issue.id)) return 'Unsafe issue key';
  // Fallback eligibility alone is not explicit consent to override severity.
  if (!severity.includes(issue.severity) && !target.allowedRules.includes(issue.rule)) return 'Severity requires human review';
  if (!allowedRule(target, issue)) return 'Not an allowed low-risk smell';
  if (target.sourceDirs && !target.sourceDirs.some(dir => issue.file === dir || issue.file.startsWith(`${dir}/`))) return 'Outside source directories';
  if (protectedPath(issue.file, target.allowedFiles)) return 'Protected or out-of-scope file';
  if (!coverage[issue.file]?.includes(issue.line)) return 'Issue line not exercised by tests';
}

export type Prior = { branch: string; commit: string; status: 'already-fixed' | 'needs-human' };
export function plan(issues: Issue[], target: Target, coverage: Coverage, limit: number, lookup?: (issue: Issue) => Prior | undefined,
  predictions?: Map<string, { score: number }>) {
  const files = new FileSlots();
  let style = 0, chosen = 0;
  const score = (issue: Issue) => 10 * (issue.rule === 'S2871' ? safety.length : safety.indexOf(issue.rule)) + severity.indexOf(issue.severity);
  const predicted = (i: Issue) => predictions?.get(i.id)?.score ?? 0;
  return [...issues].sort((a, b) => Number(formatting(a.rule)) - Number(formatting(b.rule)) ||
    predicted(b) - predicted(a) || score(a) - score(b) || a.id.localeCompare(b.id)).map(issue => {
    const excluded = skip(issue, target, coverage);
    const prior = excluded ? undefined : lookup?.(issue);
    if (prior) return { issue, override: undefined, eligible: false, chosen: false, prior,
      reason: `${prior.status}: ${prior.branch} ${prior.commit}${prior.status === 'needs-human' ? ' does not confirm a change to this file' : ''}` };
    let reason = excluded;
    if (!reason && chosen >= limit) reason = 'Night issue cap';
    if (!reason && formatting(issue.rule) && style >= 2) reason = 'Formatting cap';
    if (!reason && !files.reserve(issue.file, issue.context?.key)) reason = 'Repeated function or file cap';
    if (!reason) {
      chosen++;
      if (formatting(issue.rule)) style++;
    }
    const override = severity.includes(issue.severity) ? '' : '; severity override: explicitly allowed rule';
    return { issue, ...(!excluded && override && { override }), eligible: !excluded, chosen: !reason, reason: reason ?? `Covered, allowed ${issue.rule}; safety/value rank ${score(issue)}${override}` };
  });
}
