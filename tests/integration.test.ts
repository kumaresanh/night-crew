import assert from 'node:assert/strict';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { defaults } from '../src/config.js';
import { integrate, integration } from '../src/real/integration.js';
import type { Evidence } from '../src/real/operations.js';
import { record } from '../src/real/prepare.js';
import { loadTarget } from '../src/real/target.js';
import { scratch } from '../src/real/worktree.js';
import { git } from '../src/tools/git.js';
import { testDir } from './sample.js';

for (const mode of ['pass', 'revert', 'pending', 'conflict', 'moved', 'lost push', 'wrong gate', 'unapproved']) {
  test(`fork integration: ${mode}`, async t => {
    const dir = testDir(t), path = testDir(t), id = crypto.randomUUID();
    t.after(() => rmSync(scratch(id, ''), { recursive: true, force: true, maxRetries: 3 }));
    mkdirSync(join(dir, 'evidence'));
    git(path, 'init', '-b', 'main');
    function change(value: string) {
      writeFileSync(join(path, 'a.js'), value + '\n');
      git(path, 'add', 'a.js');
      git(path, 'commit', '-m', value);
      return git(path, 'rev-parse', 'HEAD');
    }
    const revision = change('base');
    const target = { ...loadTarget('css-tree'), path, revision };
    const run = { id, started: new Date().toISOString(), limits: defaults, target };
    const branch = 'night-crew/review';
    git(path, 'switch', '-c', branch);
    const commit = change('verified');
    git(path, 'switch', 'main');
    const gate = { status: 'gate passed', path: 'pr' as const, pullRequest: 2 };
    record(dir, 'evidence/review-gate.json', { commit: mode === 'wrong gate' ? revision : commit, gate });
    const candidate = (): Evidence => ({ branch, commit, gate, status: mode === 'unapproved' ? 'rejected' : 'accepted', reason: 'proved',
      issue: { id: 'review', file: 'a.js', rule: 'S1488', line: 1, message: 'inline', severity: 'MAJOR', source: 'local' } });
    let remote = '';
    if (mode === 'conflict') {
      git(path, 'switch', '-c', 'prior');
      remote = change('competing');
      git(path, 'switch', 'main');
    }
    const pushes: string[] = [];
    const ref = `refs/heads/${integration}`;
    const transport = (_root: string, ...args: string[]) => {
      if (args.includes('config')) return '';
      assert.ok(args.includes(target.cloud!.remote));
      if (args.includes('--get-url')) return target.cloud!.remote;
      if (args.includes('fetch')) return '';
      if (args.includes('ls-remote')) {
        if (args.at(-1) === ref) return remote ? `${remote}\t${ref}` : '';
        return `${mode === 'moved' ? revision : commit}\trefs/heads/${branch}`;
      }
      assert.ok(args.includes('push'));
      assert.ok(!args.some(a => a.startsWith('--force')));
      const [sha, destination] = args.at(-1)!.split(':');
      assert.equal(destination, ref);
      pushes.push(sha);
      remote = sha;
      if (mode === 'lost push') throw new Error('interrupted after remote accepted');
      return '';
    };
    let polls = 0;
    const gh = (args: string[]) => {
      assert.equal(args[1], 'list');
      return JSON.stringify([{ number: 3, headRefOid: remote, isCrossRepository: false }]);
    };
    const poll = async (project: string, name: string, sha: string, _end: number, _once?: boolean, number?: number) => {
      assert.equal(number, 3);
      assert.equal(name, integration);
      assert.equal(project, target.cloud!.projectKey);
      assert.equal(sha, remote);
      polls++;
      if (mode === 'pending' && polls === 1) return { status: 'gate pending' };
      return { status: mode === 'revert' ? 'gate failed' : 'gate passed' };
    };
    const first = candidate();
    await integrate(dir, run, first, transport, poll, false, gh);
    if (mode === 'pending') assert.equal(first.integration?.gate?.status, 'gate pending');
    const resumed = candidate();
    await integrate(dir, run, resumed, transport, poll, true, gh);
    assert.equal(git(path, 'rev-parse', 'main'), revision);
    assert.equal(git(path, 'rev-parse', branch), commit);
    if (['wrong gate', 'unapproved', 'moved', 'conflict'].includes(mode)) {
      assert.deepEqual(pushes, []);
      assert.equal(resumed.status, 'needs-human');
      return;
    }
    assert.equal(pushes.length, mode === 'revert' ? 2 : 1);
    assert.equal(git(path, 'show', '-s', '--format=%P', pushes[0]), `${revision} ${commit}`);
    assert.equal(polls, mode === 'pending' ? 2 : 1);
    assert.equal(git(path, 'show', `${remote}:a.js`), mode === 'revert' ? 'base' : 'verified');
    assert.equal(resumed.status, mode === 'revert' ? 'needs-human' : 'accepted');
    if (mode === 'revert') assert.match(resumed.reason, /gate failed after integration/);
  });
}
