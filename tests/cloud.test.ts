import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { type TestContext } from 'node:test';
import { qualityGate, SonarQubeCloudSource } from '../src/real/cloud.js';

test('replay filtered public SonarQube Cloud responses without a live token', async t => {
  const { project: key, search, gate } = JSON.parse(readFileSync('tests/cloud-public.json', 'utf8'));
  t.mock.method(globalThis, 'fetch', async (url: URL) => Response.json(url.pathname.endsWith('/search') ? search : gate));
  const findings = await new SonarQubeCloudSource(key, temp(t)).issues();
  assert.equal(findings.length, search.paging.total);
  assert.equal(findings[0].file, 'src/file.ts');
  assert.equal(findings[0].rule, 'S7503');
  assert.equal((await qualityGate(key, token, { branch: 'main' })).status, gate.projectStatus.status);
});

// The remaining API examples are synthetic.
import { discover } from '../src/real/prepare.js';
import { loadTarget } from '../src/real/target.js';

for (const mode of ['match', 'different', 'offline', 'changed during search']) {
  test(`Pinned Cloud discovery: ${mode}`, async t => {
    const dir = temp(t), target = loadTarget('css-tree');
    target.cloud = { organization: 'org', projectKey: project, remote: 'https://github.com/org/demo.git', baseBranch: 'master' };
    let calls = 0, scans = 0;
    t.mock.method(globalThis, 'fetch', async (url: URL) => {
      calls++;
      assert.equal(url.searchParams.get('branch'), 'master');
      if (mode === 'offline') throw new Error('offline');
      if (url.pathname.endsWith('issues/search')) return Response.json({ total: 1, issues: [smell] });
      const mismatch = mode === 'different' || (mode === 'changed during search' && calls > 1);
      return Response.json({ analyses: [{ revision: mismatch ? 'other' : target.revision }] });
    });
    const result = await discover(dir, target, { async issues() { scans++; return []; } });
    assert.equal(result.source, mode === 'match' ? 'cloud' : 'local');
    assert.equal(scans, mode === 'match' ? 0 : 1);
    if (mode === 'match') assert.equal(result.issues[0].id, smell.key);
    else assert.match(readFileSync(join(dir, 'events.jsonl'), 'utf8'), /cloud-fallback.*(revision|request failed)/);
  });
}
const project = 'org:demo';
const token = 'synthetic-test-credential';
const smell = {
  key: 'a1', rule: 'typescript:S1481', component: `${project}:src/app.ts`, line: 4,
  message: 'Remove this unused variable.', type: 'CODE_SMELL', severity: 'MINOR',
};
function temp(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), 'night-cloud-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('only the JavaScript S2871 problem is eligible for Cloud sort review', async t => {
  const issues = ['javascript:S2871', 'javascript:S1481', 'typescript:S2871'].map((rule, index) =>
    ({ ...smell, key: `sort${index}`, type: 'BUG', rule }));
  t.mock.method(globalThis, 'fetch', async () => Response.json({ total: issues.length, issues }));
  const findings = await new SonarQubeCloudSource(project, temp(t)).issues();
  assert.deepEqual(findings.map(i => !!i.unsafe), [false, true, true]);
});

test('Cloud paginates, uses bearer auth, and resumes from a project-bound snapshot', async t => {
  const dir = temp(t);
  const calls: URL[] = [];
  t.mock.method(globalThis, 'fetch', async (url: URL, init: RequestInit) => {
    calls.push(url);
    assert.equal(new Headers(init.headers).get('authorization'), `Bearer ${token}`);
    const page = calls.length;
    return Response.json({ paging: { pageIndex: page, total: 2 }, issues: [{ ...smell, key: `a${page}` }] });
  });
  const source = new SonarQubeCloudSource(project, dir, token);
  assert.ok(!JSON.stringify(source).includes(token));
  const issues = await source.issues();
  assert.equal(issues.length, 2);
  assert.deepEqual(issues[0], { id: 'a1', rule: 'S1481', file: 'src/app.ts', line: 4,
    message: smell.message, severity: 'MINOR', source: 'cloud' });
  assert.equal(issues[1].id, 'a2');
  assert.deepEqual(await new SonarQubeCloudSource(project, dir).issues(), issues);
  await assert.rejects(new SonarQubeCloudSource('other', dir).issues(), /cache/);
  assert.deepEqual(calls.map(url => url.searchParams.get('p')), ['1', '2']);
  for (const url of calls) {
    assert.equal(url.origin + url.pathname, 'https://sonarcloud.io/api/issues/search');
    assert.equal(url.searchParams.get('componentKeys'), project);
    assert.equal(url.searchParams.get('resolved'), 'false');
    assert.ok(!url.href.includes(token));
  }
  assert.ok(!readFileSync(join(dir, 'cloud-issues.json'), 'utf8').includes(token));
});

test('Public project: preserve unsafe issues with reasons rather than treating them as fixes', async t => {
  const variants = [
    { type: 'BUG' }, { type: 'VULNERABILITY' }, { component: 'other:src/app.ts' }, { line: undefined },
    { component: `${project}:../outside.ts` }, { rule: 'unsupported' },
    { flows: [{ locations: [{ component: `${project}:src/other.ts` }] }] },
    { flows: [{ locations: [{}] }] }, { textRange: { startLine: 5 } },
    { flows: [{ locations: [{ component: smell.component }] }] },
  ];
  t.mock.method(globalThis, 'fetch', async (_url: URL, init: RequestInit) => {
    assert.ok(!new Headers(init.headers).has('authorization'));
    return Response.json({ total: variants.length, issues: variants.map((v, i) => ({ ...smell, ...v, key: `k${i}` })) });
  });
  const issues = await new SonarQubeCloudSource(project, temp(t)).issues();
  assert.equal(issues.length, variants.length);
  assert.ok(issues.slice(0, -1).every(issue => issue.unsafe));
  assert.match(issues[6].unsafe!, /Multi-file/);
  assert.equal(issues.at(-1)?.unsafe, undefined);
});

test('Cloud does not cache partial, duplicate or inconsistent pages', async t => {
  const dir = temp(t);
  const source = new SonarQubeCloudSource(project, dir, token);
  const first = { total: 2, issues: [smell] };
  const replies = [Response.json(first), new Response(token, { status: 403 }), Response.json(first),
    Response.json(first), Response.json({ total: 1, issues: [] }), Response.json({ total: 0, issues: [] })];
  t.mock.method(globalThis, 'fetch', async () => replies.shift());
  await assert.rejects(source.issues(), { message: 'SonarQube Cloud HTTP 403' });
  await assert.rejects(source.issues(), /Duplicate/);
  await assert.rejects(source.issues(), /Inconsistent/);
  assert.ok(!existsSync(join(dir, 'cloud-issues.json')));
  assert.deepEqual(await source.issues(), []);
});

test('Gate skips missing credentials and queries the exact branch or pull request', async t => {
  const calls: URL[] = [];
  const raw = { projectStatus: { status: 'ERROR', conditions: [] } };
  t.mock.method(globalThis, 'fetch', async (url: URL, init: RequestInit) => {
    calls.push(url);
    assert.equal(new Headers(init.headers).get('authorization'), `Bearer ${token}`);
    return Response.json(raw);
  });
  const branch = { branch: 'fix/one & two' };
  assert.deepEqual(await qualityGate(undefined, token, branch), { status: 'gate not checked' });
  assert.deepEqual(await qualityGate(project, undefined, branch), { status: 'gate not checked' });
  for (const ref of [branch, { pullRequest: '42' }]) {
    assert.deepEqual(await qualityGate(project, token, ref), { status: 'ERROR', raw });
    const url = calls.at(-1)!;
    assert.equal(url.origin + url.pathname, 'https://sonarcloud.io/api/qualitygates/project_status');
    assert.deepEqual(Object.fromEntries(url.searchParams), { projectKey: project, ...ref });
  }
  assert.equal(calls.length, 2);
});

test('Cloud honors a short Retry-After once, fails closed on repeated limits and invalid responses', async t => {
  const limited = () => new Response(token, { status: 429, headers: { 'retry-after': '0' } });
  const replies = [limited(), Response.json({ projectStatus: { status: 'OK' } }), limited(), limited(),
    new Response('not JSON'), Response.json({ projectStatus: { status: 'OK' }, extra: token }), Response.json({})];
  t.mock.method(globalThis, 'fetch', async () => {
    if (!replies.length) throw new Error(token);
    return replies.shift();
  });
  const check = () => qualityGate(project, token, { branch: 'main' });
  assert.equal((await check()).status, 'OK');
  await assert.rejects(check(), /HTTP 429/);
  await assert.rejects(check(), /Invalid/);
  await assert.rejects(check(), /Invalid/);
  await assert.rejects(check(), /Invalid/);
  await assert.rejects(check(), { message: 'SonarQube Cloud request failed or timed out' });
});
