import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { defaults } from '../src/config.js';
import { command, targetTests } from '../src/real/commands.js';
import { LocalSonarJsSource } from '../src/real/local.js';
import { performTarget, verifyTarget } from '../src/real/operations.js';
import { feedback } from '../src/real/repair.js';
import type { tirion } from '../src/real/tirion.js';
import { record } from '../src/real/prepare.js';
import type { Target } from '../src/real/target.js';
import { checkout, scratch } from '../src/real/worktree.js';
import { observedBaseline } from '../src/tools/tests.js';
import { git } from '../src/tools/git.js';
import { night } from '../src/workflow/night.js';
import { testDir } from './sample.js';

test('repair projects only reported evidence and respects proof and spending limits', () => {
  const attempt = { session: '1', exit: 0, requests: 3, reason: 'done', elapsedMs: 1, limit: false, resultFile: '' };
  const detail = 'behaviour changed for input 18: before true, after false';
  const check = { name: 'Behaviour identity', ok: false, detail, raw: { canary: 'private trap', heldOut: 'secret' } };
  const item = { status: 'rejected' as const, diff: 'previous patch', reason: detail, checks: [check] };
  const result = feedback(item, [attempt], 1)!;
  assert.ok(result.text.includes(detail));
  assert.doesNotMatch(result.text, /canary|private trap|secret/);
  for (const name of ['Baseline', 'Coverage', 'Behaviour identity', 'Evidence']) {
    assert.equal(feedback({ ...item, checks: [check, { name, ok: false, detail: 'not proven' }] }, [attempt], 1), undefined);
  }
  for (const requests of [25, undefined]) assert.equal(feedback(item, [{ ...attempt, requests }], 1), undefined);
  assert.equal(feedback(item, [attempt], 0), undefined);
});

// No paid model: inject a patch, not a Fixer response, at the real verification boundary.
test('real adapter isolates verification, publishes one local commit, and resumes without duplicating it', async t => {
  const dir = testDir(t), path = join(dir, 'project'), id = crypto.randomUUID();
  t.after(() => rmSync(scratch(id, ''), { recursive: true, force: true, maxRetries: 3 }));
  mkdirSync(path);
  mkdirSync(join(dir, 'evidence'));
  git(path, 'init', '-b', 'main');
  const file = 'math.mjs';
  writeFileSync(join(path, file), 'export function square(x) {\n  const y = x * x;\n  return y;\n}\n');
  writeFileSync(join(path, 'math.test.mjs'), `import test from 'node:test';
import assert from 'node:assert/strict';
import { square } from './math.mjs';
test('squares negatives', () => assert.equal(square(-2), 4));\n`);
  git(path, 'add', '.');
  git(path, 'commit', '-m', 'Fixture');
  const revision = git(path, 'rev-parse', 'HEAD');
  const target: Target = { path, revision, checks: { syntax: ['node', '--check', file] }, diffBudget: 6,
    install: ['node', '--version'], test: ['node', '--test', '--test-reporter=tap', 'math.test.mjs'],
    reporter: 'node-tap', allowedRules: ['S1488'] };
  const run = { id, target, limits: defaults, started: new Date().toISOString() };
  const issue = new LocalSonarJsSource(path).scan(file).find(i => i.rule === 'S1488')!;
  const before = observedBaseline([file], capture => targetTests(path, target, 15000, capture));
  assert.equal(before.observations?.[JSON.stringify([file, 'square'])]?.length, 1, before.captureError);
  assert.ok(before.ok, JSON.stringify(before.raw));
  record(dir, 'baseline.json', before);
  record(dir, 'baseline-checks.json', [command(path, 'syntax', target.checks.syntax, 10000)]);
  record(dir, 'plan.json', { decisions: [{ issue, chosen: true }] });
  const root = checkout(target, id, `edit-${issue.id}`);
  writeFileSync(join(root, file), 'export function square(x) {\n  return x * x;\n}\n');
  const extra = join(root, 'untracked.js');
  writeFileSync(extra, '');
  assert.equal(verifyTarget(dir, run, issue).status, 'rejected');
  rmSync(extra);
  mkdirSync(join(root, '.tirion'));
  mkdirSync(join(root, '.agents'));
  const hidden = join(root, '.agents', 'hidden.js');
  writeFileSync(hidden, '');
  const held = verifyTarget(dir, run, issue);
  assert.equal(held.status, 'needs-human');
  assert.match(held.reason, /\.agents\/hidden.js/);
  rmSync(hidden);
  const packet = { base: revision, phase: 'verify' as const, issue: issue.id, completed: [] };
  for (const success of [false, true]) {
    const trial = testDir(t), trialId = crypto.randomUUID();
    t.after(() => rmSync(scratch(trialId, ''), { recursive: true, force: true, maxRetries: 3 }));
    mkdirSync(join(trial, 'evidence'));
    record(trial, 'plan.json', { decisions: [{ issue, chosen: true }] });
    record(trial, 'baseline.json', before);
    record(trial, 'baseline-checks.json', [command(path, 'syntax', target.checks.syntax, 10000)]);
    const roots: string[] = [];
    const stub: typeof tirion = async (_, tree, task) => {
      roots.push(tree);
      if (roots.length === 2) {
        assert.equal(task.repair?.requests, 22);
        assert.match(task.repair!.text, /Diff budget.*Changed/);
        assert.match(task.repair!.text, /diff --git/);
      }
      const code = success && task.repair ? readFileSync(join(root, file), 'utf8') : '// excess\n'.repeat(7);
      writeFileSync(join(tree, file), code);
      return [{ session: crypto.randomUUID(), exit: 0, requests: 3, reason: 'done', elapsedMs: 1, limit: false, resultFile: '' }];
    };
    let step: import('../src/types.js').Packet = { ...packet, phase: 'fix' };
    for (const phase of ['canary', 'verify', 'repair', 'probe', 'recheck', 'plan']) {
      step = await performTarget(trial, { ...run, id: trialId }, step, undefined, stub);
      assert.equal(step.phase, phase);
    }
    const planted = JSON.parse(readFileSync(join(trial, 'canaries.json'), 'utf8'));
    assert.equal(planted.length, 2);
    assert.ok(planted.every((row: { status: string }) => row.status === 'rejected'));
    assert.equal(new Set(roots).size, 2);
    assert.equal(step.completed[0].status, success ? 'accepted' : 'rejected');
    assert.ok(step.completed[0].repaired);
    if (success) git(path, 'branch', '-D', step.completed[0].branch);
  }
  const proof = await performTarget(dir, run, packet);
  const [summary] = proof.completed;
  assert.equal(summary.status, 'accepted', summary.reason);
  assert.equal(git(path, 'rev-parse', `${summary.branch}^`), revision);
  assert.equal(git(path, 'rev-parse', 'HEAD'), revision);
  assert.deepEqual(await performTarget(dir, run, packet), proof);
  assert.equal(git(path, 'remote'), '');
  assert.match(readFileSync(join(dir, `evidence/${issue.id}.json`), 'utf8'), /gate not checked/);

  const next = testDir(t), nextId = crypto.randomUUID();
  t.after(() => rmSync(scratch(nextId, ''), { recursive: true, force: true, maxRetries: 3 }));
  assert.equal(await night(next, { ...run, id: nextId }), 'succeeded');
  assert.match(readFileSync(join(next, 'morning-report.html'), 'utf8'), /No supervised smoke receipt/);
  const report = readFileSync(join(next, 'morning-report.md'), 'utf8');
  assert.match(report, /Attempted 0 · Accepted 0 .*Already-fixed 1/);
  assert.ok(report.includes(`${summary.branch} ${git(path, 'rev-parse', summary.branch)}`));
  assert.deepEqual(JSON.parse(readFileSync(join(next, 'summary.json'), 'utf8')).completed, []);
});
