import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { save } from '../tools/logger.js';

export type Issue = {
  id: string; rule: string; file: string; line: number; message: string; severity: string;
  source: 'cloud' | 'local'; unsafe?: string;
  context?: { key: string; lines: number; standalone: boolean };
};
export interface IssueSource { issues(): Promise<Issue[]> }

type Fields = Record<string, unknown>;
function object(value: unknown): value is Fields {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

async function retryRateLimit(response: Response, attempt: number) {
  const after = response.headers.get('retry-after') ?? '1';
  const ms = /^\d+$/.test(after) ? Number(after) * 1000 : Date.parse(after) - Date.now();
  if (attempt || !Number.isFinite(ms) || ms > 5000) throw new Error('SonarQube Cloud rate limited (HTTP 429)');
  await delay(Math.max(0, ms));
}

class BranchDenied extends Error {}

async function request(path: string, params: Record<string, string>, token?: string, signal?: AbortSignal): Promise<Fields> {
  const url = new URL(path, 'https://sonarcloud.io/api/');
  url.search = new URLSearchParams(params).toString();
  for (let attempt = 0; ; attempt++) {
    let response: Response;
    try {
      response = await fetch(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        redirect: 'error', signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(15_000)]) : AbortSignal.timeout(15_000),
      });
    } catch {
      throw new Error('SonarQube Cloud request failed or timed out');
    }
    if (response.status === 429 && !signal) {
      await retryRateLimit(response, attempt);
      continue;
    }
    // Never propagate transport diagnostics, response bodies on errors, or echoed credentials.
    const data: unknown = await response.json().catch(() => null);
    if (params.branch && object(data) && Array.isArray(data.errors) && data.errors.some(e => object(e) &&
        typeof e.msg === 'string' && /not allowed to access data from non main branches/i.test(e.msg))) throw new BranchDenied();
    if (!response.ok) throw new Error(`SonarQube Cloud HTTP ${response.status}`);
    if (object(data) && data.errors) throw new Error('SonarQube Cloud API error');
    if (!object(data) || (token && JSON.stringify(data).includes(token))) {
      throw new Error('Invalid SonarQube Cloud response');
    }
    return data;
  }
}

function issue(value: unknown, project: string): Issue {
  if (!object(value) || typeof value.key !== 'string' || !value.key || typeof value.message !== 'string') {
    throw new Error('Invalid SonarQube Cloud issue');
  }
  const rule = typeof value.rule === 'string' ? /^(?:[\w.-]+:)?(S\d+)$/.exec(value.rule)?.[1] ?? '' : '';
  const prefix = `${project}:`;
  const file = typeof value.component === 'string' && value.component.startsWith(prefix)
    ? value.component.slice(prefix.length) : '';
  const line = typeof value.line === 'number' && Number.isSafeInteger(value.line) && value.line > 0 ? value.line : 0;
  const severity = typeof value.severity === 'string' ? value.severity : '';
  const result: Issue = { id: value.key, rule, file, line, message: value.message, severity, source: 'cloud' };
  const sortProblem = value.type === 'BUG' && value.rule === 'javascript:S2871';
  if (value.type !== 'CODE_SMELL' && !sortProblem) result.unsafe = 'Not a code smell';
  else if (!rule || !line || !severity || (value.project !== undefined && value.project !== project) ||
    (value.textRange !== undefined && (!object(value.textRange) || value.textRange.startLine !== line)) ||
    /[:\\\x00-\x1f]/.test(file) || file.split('/').some(part => !part || part === '.' || part === '..')) {
    result.unsafe = 'Ambiguous issue or file location';
  } else if (value.flows !== undefined && (!Array.isArray(value.flows) || value.flows.some(flow =>
    !object(flow) || !Array.isArray(flow.locations) ||
    flow.locations.some(location => !object(location) || location.component !== value.component)))) {
    result.unsafe = 'Multi-file or ambiguous issue flow';
  }
  return result;
}

function readPage(data: Fields, page: number, total?: number) {
  const count = object(data.paging) ? data.paging.total : data.total;
  if (!Array.isArray(data.issues) || typeof count !== 'number' || !Number.isSafeInteger(count) || count < 0 ||
      (total !== undefined && total !== count) || (object(data.paging) && data.paging.pageIndex !== undefined && data.paging.pageIndex !== page)) {
    throw new Error('Invalid or changing SonarQube Cloud pagination');
  }
  if (count > 10_000) throw new Error('Too many issues for SonarQube Cloud search (10,000 limit)');
  return { count, entries: data.issues };
}

export async function latestAnalysis(project: string, branch: string, signal?: AbortSignal) {
  const data = await request('project_analyses/search', { project, branch, ps: '1' }, undefined, signal);
  if (!Array.isArray(data.analyses)) throw new Error('Invalid Cloud analysis response');
  const latest = data.analyses[0];
  return object(latest) ? latest : undefined;
}

export class SonarQubeCloudSource implements IssueSource {
  readonly #token?: string;
  constructor(private project: string, private dir: string, token?: string,
    private pin?: { branch: string; revision: string }) {
    this.#token = token;
  }

  async issues(): Promise<Issue[]> {
    if (!this.project.trim()) throw new Error('SonarQube Cloud project required');
    const path = join(this.dir, 'cloud-issues.json');
    if (existsSync(path)) {
      const cache = JSON.parse(readFileSync(path, 'utf8'));
      if (cache.project !== this.project || cache.branch !== this.pin?.branch ||
          cache.revision !== this.pin?.revision || !Array.isArray(cache.issues)) throw new Error('Invalid Cloud issue cache');
      return cache.issues;
    }
    const checkPin = async () => {
      if (!this.pin) return;
      const analysis = await latestAnalysis(this.project, this.pin.branch);
      if (analysis?.revision !== this.pin.revision) throw new Error(`Cloud revision ${analysis?.revision ?? 'missing'} differs from pin ${this.pin.revision}`);
    };
    await checkPin();
    const issues: Issue[] = [];
    const seen = new Set<string>();
    let total: number | undefined;
    for (let page = 1; ; page++) {
      const data = await request('issues/search', {
        componentKeys: this.project, ...(this.pin && { branch: this.pin.branch }), resolved: 'false', ps: '500', p: String(page),
      }, this.#token);
      const { count, entries } = readPage(data, page, total);
      total = count;
      for (const item of entries) {
        const parsed = issue(item, this.project);
        if (seen.has(parsed.id)) throw new Error('Duplicate SonarQube Cloud issue across pages');
        seen.add(parsed.id);
        issues.push(parsed);
      }
      if (issues.length === total) break;
      if (!entries.length || issues.length > total) throw new Error('Inconsistent SonarQube Cloud issue count');
    }
    await checkPin();
    mkdirSync(this.dir, { recursive: true });
    save(path, JSON.stringify({ project: this.project, ...this.pin, issues }, null, 2) + '\n');
    return issues;
  }
}

export type Gate = { status: string; path?: 'branch' | 'pr'; pullRequest?: number; raw?: unknown; failures?: string[] };

function failedConditions(status: Fields) {
  if (!Array.isArray(status.conditions)) return [];
  return status.conditions.filter(object).filter(c => c.status === 'ERROR').map(c =>
    `${c.metricKey}: ${c.actualValue ?? 'unknown'} ${c.comparator} ${c.errorThreshold}`);
}

// Only a complete, branch-scoped inventory can prove absence. A moved line or a new
// key for the same rule and file is not evidence of a fix.
async function absentOnBranch(project: string, branch: string, original: Issue, signal: AbortSignal) {
  const data = await request('issues/search', { componentKeys: project, branch, resolved: 'false', ps: '500', p: '1' }, undefined, signal);
  const { count, entries } = readPage(data, 1);
  const seen = new Set<string>();
  for (const entry of entries) {
    const finding = issue(entry, project);
    if (!finding.file || !finding.rule || finding.id === original.id ||
        (finding.file === original.file && finding.rule === original.rule)) return false;
    seen.add(finding.id);
  }
  return seen.size === count && entries.length === count;
}

// A branch gate has no revision field. Never pair it with an older analysis in the history.
export async function readGate(project: string, branch: string, commit: string, signal: AbortSignal, original?: Issue): Promise<Gate | undefined> {
  const latest = await latestAnalysis(project, branch, signal);
  if (latest?.revision !== commit) return;
  const raw = await request('qualitygates/project_status', { projectKey: project, branch }, undefined, signal);
  const status = raw.projectStatus;
  if (!object(status) || (status.status !== 'OK' && status.status !== 'ERROR')) return;
  if (original && status.status === 'OK' && !await absentOnBranch(project, branch, original, signal)) return;
  const confirmed = await latestAnalysis(project, branch, signal);
  if (confirmed?.revision !== commit || confirmed.key !== latest.key || signal.aborted) return;
  return { path: 'branch', status: status.status === 'OK' ? 'gate passed' : 'gate failed', raw, failures: failedConditions(status) };
}

async function readPullGate(project: string, branch: string, commit: string, number: number, signal: AbortSignal): Promise<Gate | undefined> {
  const pullRequest = String(number);
  async function matches() {
    const { pullRequests } = await request('project_pull_requests/list', { project }, undefined, signal);
    if (!Array.isArray(pullRequests)) return false;
    const entries = pullRequests.filter(pr => object(pr) && pr.key === pullRequest);
    const pr = entries[0];
    return entries.length === 1 && pr.branch === branch && object(pr.commit) && pr.commit.sha === commit;
  }
  if (!await matches()) return;
  const raw = await request('qualitygates/project_status', { projectKey: project, pullRequest }, undefined, signal);
  const status = raw.projectStatus;
  if (!object(status) || (status.status !== 'OK' && status.status !== 'ERROR')) return;
  // project_status has no SHA. A second list read catches a moving integration tip.
  if (!await matches() || signal.aborted) return;
  return { path: 'pr', pullRequest: number, status: status.status === 'OK' ? 'gate passed' : 'gate failed', raw, failures: failedConditions(status) };
}

export async function pollGate(project: string, branch: string, commit: string, until: number, once = false,
  number?: number, onBranchDenied?: () => number): Promise<Gate> {
  const pending: Gate = { status: 'gate pending', path: number ? 'pr' : 'branch', pullRequest: number };
  const budget = until - Date.now();
  if (budget <= 0) return pending;
  const signal = AbortSignal.timeout(budget);
  while (Date.now() < until) {
    try {
      const gate = number ? await readPullGate(project, branch, commit, number, signal) :
        await readGate(project, branch, commit, signal);
      if (gate && Date.now() < until) return gate;
    } catch (error) {
      if (error instanceof BranchDenied) {
        if (!onBranchDenied) return pending;
        number = onBranchDenied();
        pending.path = 'pr';
        pending.pullRequest = number;
        continue;
      }
      // Missing analyses and transient API failures remain pending for the same budget.
    }
    if (once) break;
    await delay(Math.min(15_000, Math.max(0, until - Date.now())));
  }
  return pending;
}

export async function qualityGate(project: string | undefined, token: string | undefined,
  ref: { branch: string } | { pullRequest: string }): Promise<{ status: string; raw?: unknown }> {
  if (!project?.trim() || !token?.trim()) return { status: 'gate not checked' };
  const raw = await request('qualitygates/project_status', { projectKey: project, ...ref }, token);
  if (!object(raw.projectStatus) || typeof raw.projectStatus.status !== 'string' || !raw.projectStatus.status) {
    throw new Error('Invalid SonarQube Cloud quality gate response');
  }
  return { status: raw.projectStatus.status, raw };
}
