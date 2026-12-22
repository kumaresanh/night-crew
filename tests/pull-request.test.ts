import assert from 'node:assert/strict';
import test from 'node:test';
import { gh, pullRequest } from '../src/real/pull-request.js';
import { publishReview } from '../src/real/publish.js';
import { loadTarget } from '../src/real/target.js';

const cloud = loadTarget('css-tree').cloud!;
const head = 'night-crew/key', sha = 'a'.repeat(40), issue = { rule: 'S1488', file: 'lib/example.js' };

test('refuse wrong owner, upstream, base head, reserved integration key and PR mutations', () => {
  const never = () => assert.fail('unexpected transport');
  for (const bad of [{ ...cloud, organization: 'other' }, { ...cloud, baseBranch: head },
    { ...cloud, organization: 'CSSTree', remote: 'https://github.com/CSSTree/csstree.git' }]) {
    assert.throws(() => pullRequest(bad, head, sha, issue, never), /fork|branch|Upstream/);
    assert.throws(() => publishReview('.', bad, 'key', sha, never), /fork|ref|Upstream/);
  }
  assert.throws(() => publishReview('.', cloud, 'integration', sha, never), /Reserved/);
  for (const action of ['merge', 'close', 'review']) assert.throws(() => gh(['pr', action, '2']), /Forbidden/);
});

for (const branch of [head, 'night-crew/integration']) {
  test(`create and recover only the same fork PR: ${branch}`, () => {
    const actions: string[] = [];
    const run = (args: string[]) => {
      const value = (name: string) => args[args.indexOf(name) + 1];
      assert.equal(value('--repo'), 'kumaresanh/csstree');
      assert.equal(value('--head'), branch);
      assert.equal(value('--base'), 'master');
      assert.ok(!args.includes('--web'));
      actions.push(args[1]);
      if (args[1] === 'list') return JSON.stringify(actions.length === 1 ? [] : [{ number: 2, headRefOid: sha, isCrossRepository: false }]);
      const body = value('--body');
      assert.match(body, /never merges/);
      if (branch === head) for (const part of [issue.rule, issue.file, 'Verifier: accepted']) assert.ok(body.includes(part));
      return 'https://github.com/kumaresanh/csstree/pull/2';
    };
    for (let i = 0; i < 2; i++) assert.equal(pullRequest(cloud, branch, sha, issue, run), 2);
    assert.deepEqual(actions, ['list', 'create', 'list']);
    assert.throws(() => pullRequest(cloud, branch, 'b'.repeat(40), issue, run), /head/);
  });
}
