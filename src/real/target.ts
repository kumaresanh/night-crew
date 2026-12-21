import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseEnv } from 'node:util';
import { protectedPath } from '../tools/safety.js';
import type { Issue } from './cloud.js';
import type { Coverage } from '../tools/coverage.js';

export type Target = {
  path: string; revision: string; install: string[]; test: string[]; reporter: 'jasmine' | 'node-tap';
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
      !command(target.test) || !['jasmine', 'node-tap'].includes(target.reporter) || !target.checks ||
      !Object.values(target.checks).every(command) || !command(target.allowedRules) ||
      (target.allowedFiles && !command(target.allowedFiles)) || !Number.isSafeInteger(target.diffBudget) || target.diffBudget < 1) {
    throw new Error('Invalid target configuration');
  }
  return { ...target, path: resolve(target.path) };
}

// Explicit, conservative subset: redundant wrappers, duplicate syntax and dead declarations.
const safety = ['S1110', 'S1125', 'S1488', 'S3626', 'S1126', 'S1940', 'S4165', 'S1128', 'S1066', 'S1854', 'S1481', 'S3723'];
const severity = ['MAJOR', 'MINOR', 'INFO'];

function skip(issue: Issue, target: Target, coverage: Coverage) {
  if (issue.unsafe) return issue.unsafe;
  if (!/^[\w-]{1,90}$/.test(issue.id)) return 'Unsafe issue key';
  if (!safety.includes(issue.rule) || !target.allowedRules.includes(issue.rule)) return 'Not an allowed low-risk smell';
  if (!severity.includes(issue.severity)) return 'Severity requires human review';
  if (target.sourceDirs && !target.sourceDirs.some(dir => issue.file.startsWith(`${dir}/`))) return 'Outside source directories';
  if (protectedPath(issue.file, target.allowedFiles)) return 'Protected or out-of-scope file';
  if (!coverage[issue.file]?.includes(issue.line)) return 'Issue line not exercised by tests';
}

export function plan(issues: Issue[], target: Target, coverage: Coverage, limit: number) {
  const files = new Set<string>();
  const score = (issue: Issue) => 10 * safety.indexOf(issue.rule) + severity.indexOf(issue.severity);
  return [...issues].sort((a, b) => score(a) - score(b) || a.id.localeCompare(b.id)).map(issue => {
    let reason = skip(issue, target, coverage);
    if (!reason && files.has(issue.file)) reason = 'One issue per file';
    if (!reason && files.size >= limit) reason = 'Night issue cap';
    if (!reason) files.add(issue.file);
    return { issue, chosen: !reason, reason: reason ?? `Covered, allowed ${issue.rule}; safety/value rank ${score(issue)}` };
  });
}
