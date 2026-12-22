import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { issues } from '../simulation/issues.js';
import { branch, git, repo, tree } from '../tools/git.js';
import { restore } from '../workflow/checkpoint.js';

export const steps = ['input', 'setup', ...issues.flatMap((issue, i) =>
  ['plan', 'baseline', 'worktree', 'fix', 'canary', 'verify', ...(issue.id === 'NC-002' ? ['repair', 'probe', 'recheck'] : ['push', 'gate', 'merge'])].map(name => name + (i + 1))), 'report', 'final'];

type Event = { kind: string; nodeId?: string; issue?: string; action?: string; completed?: string; phase?: string };
export function events(dir: string): Event[] {
  return readFileSync(join(dir, 'events.jsonl'), 'utf8').trim().split('\n').map(line => JSON.parse(line));
}

// Each restart must start the interrupted node first and finish it exactly once.
export function auditProgress(dir: string, completed: number, interrupted?: string) {
  const { checkpoint } = restore(dir);
  const done = steps.slice(0, completed);
  assert.deepEqual(checkpoint?.completedNodeIds ?? [], done, 'unexpected saved steps');
  assert.deepEqual(checkpoint?.nextNodeIds ?? ['input'], interrupted ? [interrupted] : []);
  const log = events(dir);
  auditExecution(log, done, interrupted);
  assert.deepEqual(log.filter(e => e.phase === 'after_superstep').map(e => e.completed), done);
  if (!interrupted) assert.equal(checkpoint?.phase, 'finished');
}

export function auditExecution(log: Event[], done: string[], interrupted?: string) {
  const execution = log.filter(e => ['workflow.step.started', 'workflow.step.finished', 'resume'].includes(e.kind));
  const expected = done.flatMap(id => [`start:${id}`, 'resume', `start:${id}`, `end:${id}`]);
  if (interrupted) expected.push(`start:${interrupted}`);
  assert.deepEqual(execution.map(e => e.kind === 'resume' ? 'resume' :
    `${e.kind.endsWith('started') ? 'start' : 'end'}:${e.nodeId}`), expected, 'unexpected replay or missing step');
}

export function editStamp(dir: string, index: number) {
  const issue = issues[index];
  const file = join(tree(dir, issue), issue.file);
  return { mtime: statSync(file, { bigint: true }).mtimeNs.toString(), text: readFileSync(file, 'utf8') };
}

export function auditResult(dir: string, stamps: ReturnType<typeof editStamp>[]) {
  const { run } = restore(dir);
  const read = (file: string) => readFileSync(join(dir, file), 'utf8');
  const report = read('morning-report.md');
  const base = git(repo(dir), 'rev-parse', 'HEAD');
  assert.equal(git(repo(dir), 'status', '--porcelain'), '');
  for (const fact of [run.id, run.started, base, 'Issues attempted: 3', '## Failures\nNone.',
    'Investigate NC-002.', 'SonarQube: Not run — simulation.', 'Merge status: Nothing merged.']) {
    assert.ok(report.includes(fact), `missing from report: ${fact}`);
  }
  const traps = JSON.parse(read('canaries.json'));
  assert.equal(traps.length, 4);
  assert.ok(traps.every((trap: { status: string }) => trap.status === 'rejected'));
  const sessions = JSON.parse(read('sessions.json')).sessions;
  assert.equal(sessions.length, 2 * issues.length);
  const log = events(dir);
  for (const [index, issue] of issues.entries()) {
    const { id } = issue;
    assert.deepEqual(editStamp(dir, index), stamps[index], `${id} rewritten on resume`);
    const actions = log.filter(e => e.kind === 'fixer' && e.issue === id).map(e => e.action);
    assert.deepEqual(actions, ['simulated edit applied', 'simulated edit already present']);
    const attempts = sessions.filter((s: { task: string }) => s.task === id);
    assert.deepEqual(attempts.map((s: { result: { stdout: string } }) => s.result.stdout.trim()), actions);
    const item = JSON.parse(read(`evidence/${id}.json`));
    const bad = id === 'NC-002';
    assert.deepEqual(log.filter(e => e.kind === 'simulation-effect' && e.issue === id).map(e => e.phase),
      bad ? ['canary', 'repair', 'probe'] : ['canary', 'push', 'gate', 'merge']);
    if (bad) assert.equal(JSON.parse(read(`worktrees/retry-${id}/sessions.json`)).sessions.length, 1);
    assert.equal(item.status, bad ? 'rejected' : 'accepted');
    assert.equal(item.before.passed, 5);
    assert.equal(item.after.passed, bad ? 4 : 5);
    assert.deepEqual(item.after.failed, bad ? ['admission includes age 18'] : []);
    assert.equal(item.diff, git(tree(dir, issue), 'diff', '--no-ext-diff', base));
    assert.ok(item.diff && item.reason);
    const section = report.split(bad ? '## Rejected\n' : '## Locally verified\n')[1]?.split('\n##')[0];
    assert.ok(section?.includes(`[${id}](evidence/${id}.json) (\`${branch(issue)}\`): ${item.reason}`));
    assert.equal(report.split(`[${id}]`).length, 2, `duplicate or missing ${id}`);
  }
}
