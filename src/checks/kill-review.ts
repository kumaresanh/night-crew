import assert from 'node:assert/strict';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { basename, join, relative, resolve, isAbsolute } from 'node:path';
import { defaults } from '../config.js';
import { load, record } from '../real/prepare.js';
import { publishReview } from '../real/publish.js';
import { reviewStep } from '../real/review.js';
import { loadTarget } from '../real/target.js';

// Child of kill-test. Exclusive files model remote effects that survive SIGKILL.
const [, , requestedDir = '', stop = ''] = process.argv;
// Only accept the folder kill-test creates: runs/<id>/offline-review, and a known kill point.
function safeDir(path: string): string {
  const full = resolve(path), inside = relative(resolve('runs'), full);
  if (basename(full) !== 'offline-review' || !inside || inside.startsWith('..') || isAbsolute(inside)) {
    throw new Error(`kill-review: refusing directory outside runs/: ${path}`);
  }
  return full;
}
if (!['pushed', 'created', 'polling', 'finish'].includes(stop)) throw new Error(`kill-review: unknown stop point: ${stop}`);
const dir = safeDir(requestedDir);
const target = loadTarget('css-tree');
const run = { id: 'offline-review', started: new Date().toISOString(), limits: defaults, target };
const commit = 'a'.repeat(40), branch = 'night-crew/key';
const tip = join(dir, 'mock-tip'), pr = join(dir, 'mock-pr');
const issue = { id: 'key', rule: 'S1488', file: 'lib/a.js' };
mkdirSync(join(dir, 'evidence'), { recursive: true });
function interrupt(point: string) {
  if (point !== stop) return;
  process.send!(point);
  // Stop even synchronous gh before it can return its receipt.
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 60_000);
  throw new Error('Expected SIGKILL');
}
const git = (_path: string, ...args: string[]) => {
  if (args.includes('config')) return '';
  if (args.includes('--get-url')) return target.cloud!.remote;
  if (args.includes('ls-remote')) return existsSync(tip) ? `${commit}\trefs/heads/${branch}` : '';
  assert.ok(args.includes('push'));
  writeFileSync(tip, commit, { flag: 'wx' });
  return '';
};
const gh = (args: string[]) => {
  assert.ok(existsSync(tip));
  if (args[1] === 'list') return JSON.stringify(existsSync(pr) ? [{ number: 2, headRefOid: commit, isCrossRepository: false }] : []);
  assert.equal(args[1], 'create');
  writeFileSync(pr, '2', { flag: 'wx' });
  interrupt('created');
  return 'https://github.com/kumaresanh/csstree/pull/2';
};
globalThis.fetch = async input => {
  assert.equal(load<{ pullRequest: number }>(dir, 'evidence/key-push.json').pullRequest, 2);
  interrupt('polling');
  const url = new URL(String(input));
  if (url.pathname.endsWith('project_pull_requests/list')) return Response.json({ pullRequests: [{ key: '2', branch, commit: { sha: commit } }] });
  assert.equal(url.searchParams.get('pullRequest'), '2');
  return Response.json({ projectStatus: { status: 'OK' } });
};
if (!existsSync(join(dir, 'evidence/key-verified.json'))) {
  record(dir, 'evidence/key-verified.json', { issue, branch, commit, status: 'accepted', ruleProof: 'local rescan' });
}
const packet = { phase: 'push' as const, completed: [], issue: issue.id, base: target.revision };
const next = await reviewStep(dir, run, packet, (path, cloud, key, sha) => publishReview(path, cloud, key, sha, git), gh);
assert.ok('phase' in next && next.phase === 'gate');
interrupt('pushed');
const result = await reviewStep(dir, run, next, undefined, gh);
assert.ok(!('phase' in result) && result.gate?.status === 'gate passed' && result.gate.pullRequest === 2);
