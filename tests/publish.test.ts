import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { git as localGit } from '../src/tools/git.js';
import { testDir } from './sample.js';
import { defaults } from '../src/config.js';
import { loadTarget } from '../src/real/target.js';
import { missingOriginal } from '../src/tools/proof.js';
import { proveExisting, reviewStep } from '../src/real/review.js';
import { performTarget, type Evidence } from '../src/real/operations.js';
import { refreshQueue, type Queue } from '../src/real/queue.js';
import { record } from '../src/real/prepare.js';
import { pollGate } from '../src/real/cloud.js';
import { matchingReview, publishReview } from '../src/real/publish.js';
import { plant } from '../src/real/canary.js';
import { alert, assertPublishable, register, tally, traps } from '../src/real/sentinels.js';
import { prompt } from '../src/real/tirion.js';

const cloud = { organization: 'kumaresanh', projectKey: 'kumaresanh_csstree',
  remote: 'https://github.com/kumaresanh/csstree.git', baseBranch: 'master' };
const commit = 'a'.repeat(40), branch = 'night-crew/key', ref = `refs/heads/${branch}`;

test('canaries cannot publish and a missed trap closes publication across batches', t => {
  const dir = testDir(t), batch = join(dir, 'batches', 'first');
  mkdirSync(batch, { recursive: true });
  assert.throws(() => publishReview('.', cloud, 'canary-1', commit, () => assert.fail()), /canary/);
  for (let n = 0; n < 42; n++) register(batch, { id: `canary-${n}`, status: n ? 'rejected' : 'accepted', reason: 'test' });
  assert.equal(tally(traps(dir)), 'Canaries: 40 planted, 39 caught (rejected or held), 1 accepted');
  assert.match(alert(dir)!, /RED ALERT/);
  assert.throws(() => assertPublishable('real', join(dir, 'batches', 'second')), /publishing stopped/);
  const issue = { id: 'key', source: 'cloud' as const, file: 'lib/a.js', rule: 'S2871', severity: 'CRITICAL', line: 1, message: 'sort' };
  assert.match(plant('function f(a) { return a.sort(); }', issue, 0), /sort\(\(a, b\) => a > b/);
});

test('publish one exact ref and recover a lost push receipt from ls-remote', () => {
  let tip = '';
  const pushes: string[][] = [];
  function git(_path: string, ...args: string[]) {
    if (args.includes('config')) return '';
    if (args.includes('--get-url')) return localGit(_path, ...args);
    if (args.includes('ls-remote')) {
      assert.deepEqual(args.slice(-2), [cloud.remote, ref]);
      return tip;
    }
    pushes.push(args.slice(args.indexOf('push')));
    tip = `${commit}\t${ref}`;
    return '';
  }
  const publish = () => publishReview('.', cloud, 'key', commit, git);
  assert.equal(publish().recovered, false);
  assert.equal(publish().recovered, true);
  tip = `other\t${ref}`;
  assert.throws(publish, /conflict/);
  assert.throws(() => publishReview('.', { ...cloud, baseBranch: branch }, 'key', commit, git), /ref/);
  assert.throws(() => publishReview('.', cloud, 'bad:master', commit, git), /ref/);
  assert.throws(() => publishReview('.', cloud, 'key', commit, () => 'origin'), /rewrite/);
  assert.deepEqual(pushes, [['push', '--no-follow-tags', '--recurse-submodules=no', cloud.remote, `${commit}:${ref}`]]);
});

test('read-only fallback requires a known single-parent commit with exactly the verified diff', () => {
  const git = (_path: string, ...args: string[]) => {
    if (args.includes('--get-url')) return cloud.remote;
    if (args.includes('ls-remote')) return `${commit}\t${ref}`;
    if (args.includes('show')) return 'base';
    if (args.includes('diff')) return 'patch';
    assert.ok(args.includes('config'));
    return '';
  };
  assert.deepEqual(matchingReview('.', cloud, 'key', 'base', 'patch', git), { branch, commit });
  assert.equal(matchingReview('.', cloud, 'key', 'other', 'patch', git), undefined);
  assert.equal(matchingReview('.', cloud, 'key', 'base', 'different', git), undefined);
});

for (const mode of ['absent', 'still open', 'incomplete', 'ERROR', 'other hold', 'not published']) {
  test(`unreproduced Cloud rule: ${mode}`, async t => {
    const dir = testDir(t);
    mkdirSync(join(dir, 'evidence'));
    const run = { id: 'batch', started: new Date().toISOString(), limits: defaults, target: loadTarget('css-tree') };
    const item: Evidence = { issue: { id: 'key', source: 'cloud', rule: 'S2871', file: 'lib/a.js', severity: 'MAJOR', line: 1, message: 'sort' },
      status: 'needs-human', reason: missingOriginal, diff: 'patch', ruleProof: 'not proven',
      checks: [{ name: 'Rule rescan', ok: false, detail: missingOriginal }] };
    if (mode === 'other hold') item.checks!.push({ name: 'Coverage', ok: false, detail: 'missing' });
    const calls: URL[] = [];
    t.mock.method(globalThis, 'fetch', async (url: URL) => {
      calls.push(url);
      if (url.pathname.endsWith('project_status')) return Response.json({ projectStatus: { status: mode === 'ERROR' ? 'ERROR' : 'OK' } });
      if (url.pathname.endsWith('issues/search')) {
        const issues = mode === 'still open' ? [{ key: 'new', rule: 'javascript:S2871', message: 'sort',
          component: `${cloud.projectKey}:lib/a.js`, line: 2, type: 'BUG', severity: 'MAJOR' }] : [];
        return Response.json({ total: mode === 'incomplete' ? 2 : issues.length, issues });
      }
      return Response.json({ analyses: [{ revision: commit }] });
    });
    await proveExisting(dir, run, item, () => mode === 'not published' ? undefined : { branch, commit });
    assert.equal(item.status, mode === 'absent' ? 'accepted' : 'needs-human');
    assert.equal(item.ruleProof, mode === 'absent' ? 'Cloud gate and branch issue absence' : 'not proven');
    if (mode === 'other hold' || mode === 'not published') assert.equal(calls.length, 0);
    if (mode === 'absent') assert.equal(calls.filter(u => u.pathname.endsWith('issues/search')).length, 1);
    for (const url of calls) assert.equal(url.searchParams.get('branch'), branch);
  });
}

test('Fixer sees neither publication details nor secrets embedded in Cloud text', () => {
  const issue = { file: 'lib/a.js', rule: 'S1488', line: 4, ...cloud, message: `${cloud.remote} synthetic-secret` };
  assert.doesNotMatch(prompt(issue), /github|synthetic-secret|kumaresanh/);
});

test('gate receipt survives resume and a later heartbeat updates the batch verdict and links', async t => {
  const root = testDir(t), dir = join(root, 'batches', 'batch');
  mkdirSync(join(dir, 'evidence'), { recursive: true });
  const target = { ...loadTarget('css-tree'), cloud: { ...cloud, gateTimeoutMs: 500 } };
  const run = { id: 'batch', started: new Date().toISOString(), limits: defaults, target };
  const issue = { id: 'key', source: 'cloud', rule: 'S1488', file: 'lib/a.js', line: 1, message: 'inline' };
  record(dir, 'plan.json', { decisions: [{ chosen: true, issue }], source: 'cloud' });
  record(dir, 'checkpoint.json', { run });
  record(dir, 'evidence/key-verified.json', { issue, status: 'accepted', branch, commit, reason: 'verified' });
  const push = { phase: 'push' as const, completed: [], issue: issue.id, base: target.revision };
  const packet = await reviewStep(dir, run, push, () => ({ branch, commit, remote: cloud.remote, recovered: false }));
  assert.ok('phase' in packet && packet.phase === 'gate');
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async (url: URL) => {
    if (++calls === 1) throw new Error('offline');
    if (url.pathname.endsWith('project_status')) return Response.json({ projectStatus: { status: 'ERROR',
      conditions: [{ status: 'ERROR', metricKey: 'bugs', comparator: 'GT', actualValue: '3', errorThreshold: '0' }] } });
    return Response.json({ pullRequests: [{ key: '2', branch, commit: { sha: commit } }] });
  });
  await reviewStep(dir, run, packet, undefined, () => JSON.stringify([{ number: 2, headRefOid: commit, isCrossRepository: false }]));
  const done = await performTarget(dir, run, packet);
  assert.equal(done.completed[0].gate, 'gate pending');
  assert.deepEqual(await performTarget(dir, run, packet), done);
  assert.equal(calls, 1);
  const batch = { name: 'css-tree', id: run.id, revision: target.revision, completed: done.completed };
  const queue: Queue = { ...run, once: false, targets: [{ name: batch.name, target }], rounds: [{ batches: [batch] }] };
  await refreshQueue(root, queue);
  await refreshQueue(root, queue);
  assert.equal(calls, 4);
  assert.equal(batch.completed[0].status, 'needs-human');
  for (const ext of ['md', 'html']) {
    const report = readFileSync(join(dir, `morning-report.${ext}`), 'utf8');
    for (const text of ['needs-human · gate failed', 'bugs: 3 GT 0', commit, '/tree/night-crew/key', '/pull/2', 'pullRequest=2']) {
      assert.ok(report.includes(text), text);
    }
  }
});

for (const mode of ['OK', 'ERROR', 'missing', 'other PR', 'stale', 'moving', 'unknown', 'offline', 'denied']) {
  test(`exact PR gate: ${mode}`, async t => {
    const calls: URL[] = [];
    t.mock.method(globalThis, 'fetch', async (url: URL) => {
      calls.push(url);
      if (url.searchParams.has('branch')) return Response.json({ errors: [
        { msg: 'Organization is not allowed to access data from non main branches.' },
      ] }, { status: 403 });
      if (mode === 'offline') throw new Error('offline');
      if (url.pathname.endsWith('project_status')) return Response.json({ projectStatus: {
        status: mode === 'ERROR' ? 'ERROR' : mode === 'unknown' ? undefined : 'OK',
      } });
      const sha = mode === 'stale' || (mode === 'moving' && calls.length > 1) ? 'other' : commit;
      return Response.json({ pullRequests: mode === 'missing' ? [] : [{ key: mode === 'other PR' ? '3' : '2', branch, commit: { sha } }] });
    });
    const end = Date.now() + (mode === 'offline' ? 40 : 5000);
    const result = await pollGate(cloud.projectKey, branch, commit, end, mode !== 'offline', mode === 'denied' ? undefined : 2, () => 2);
    assert.equal(result.path, 'pr');
    assert.equal(result.pullRequest, 2);
    assert.equal(result.status, ['OK', 'denied'].includes(mode) ? 'gate passed' : mode === 'ERROR' ? 'gate failed' : 'gate pending');
    if (mode === 'offline') assert.ok(Date.now() >= end);
    if (mode === 'denied') calls.shift();
    if (['missing', 'other PR', 'stale'].includes(mode)) assert.equal(calls.length, 1);
    for (const url of calls) {
      assert.ok(!url.searchParams.has('branch'));
      if (url.pathname.endsWith('project_status')) assert.equal(url.searchParams.get('pullRequest'), '2');
      else assert.equal(url.pathname, '/api/project_pull_requests/list');
    }
  });
}

for (const mode of ['OK', 'ERROR', 'offline', 'stale', 'moving', 'timeout']) {
  test(`exact branch gate: ${mode}`, async t => {
    const calls: URL[] = [];
    t.mock.method(globalThis, 'fetch', async (url: URL) => {
      calls.push(url);
      if (mode === 'offline') throw new Error('down');
      if (url.pathname.endsWith('project_status')) return Response.json({ projectStatus: {
        status: mode === 'ERROR' ? 'ERROR' : 'OK', conditions: [{ status: 'ERROR', metricKey: 'bugs', comparator: 'GT', actualValue: '1', errorThreshold: '0' }],
      } });
      const stale = mode === 'stale' || mode === 'timeout' || (mode === 'moving' && calls.length > 1);
      return Response.json({ analyses: [{ revision: stale ? 'other' : commit }, { revision: commit }] });
    });
    const end = Date.now() + (mode === 'timeout' ? 30 : 5000);
    const result = await pollGate(cloud.projectKey, branch, commit, end, mode !== 'timeout');
    const expected = new Map([['OK', 'gate passed'], ['ERROR', 'gate failed']]);
    assert.equal(result.status, expected.get(mode) ?? 'gate pending');
    if (mode === 'ERROR') assert.deepEqual(result.failures, ['bugs: 1 GT 0']);
    if (mode === 'timeout') assert.ok(Date.now() >= end);
    if (mode !== 'timeout') assert.equal(calls.length, ['OK', 'ERROR', 'moving'].includes(mode) ? 3 : 1);
    else assert.ok(calls.every(url => url.pathname.endsWith('project_analyses/search')));
    for (const url of calls) {
      assert.equal(url.searchParams.get('branch'), branch);
      assert.equal(url.searchParams.get('project') ?? url.searchParams.get('projectKey'), cloud.projectKey);
    }
  });
}
