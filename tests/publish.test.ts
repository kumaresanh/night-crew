import assert from 'node:assert/strict';
import test from 'node:test';
import { pollGate } from '../src/real/cloud.js';
import { publishReview } from '../src/real/publish.js';
import { prompt } from '../src/real/tirion.js';

const cloud = { organization: 'kumaresanh', projectKey: 'kumaresanh_csstree',
  remote: 'https://github.com/kumaresanh/csstree.git', baseBranch: 'master' };
const commit = 'a'.repeat(40), branch = 'night-crew/key', ref = `refs/heads/${branch}`;

test('publish one exact ref and recover a lost push receipt from ls-remote', () => {
  let tip = '';
  const pushes: string[][] = [];
  function git(_path: string, ...args: string[]) {
    if (args.includes('get-url')) return cloud.remote;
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

test('Fixer sees neither publication details nor secrets embedded in Cloud text', () => {
  const issue = { file: 'lib/a.js', rule: 'S1488', line: 4, ...cloud, message: `${cloud.remote} synthetic-secret` };
  assert.doesNotMatch(prompt(issue), /github|synthetic-secret|kumaresanh/);
});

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
