import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { git } from '../tools/git.js';
import { log } from '../tools/logger.js';
import type { Run } from '../types.js';
import { pollGate, type Gate } from './cloud.js';
import type { Evidence } from './operations.js';
import { deadline, load, record, remaining } from './prepare.js';
import { pullRequest, type Gh } from './pull-request.js';
import { inspectBranch } from './publish.js';
import { assertPublishable, nightRoot } from './sentinels.js';
import { scratch } from './worktree.js';

export const integration = 'night-crew/integration';
export type Integration = {
  remote: string; review: string; base: string; previous: string; merge?: string; pushed?: boolean;
  until?: number; pullRequest?: number; gate?: Gate; revert?: string; reverted?: boolean;
};

type Transport = typeof git;
function tip(remote: ReturnType<typeof inspectBranch>) {
  if (!remote.tip) return '';
  const sha = remote.tip.split('\t')[0];
  if (!/^[a-f0-9]{40}$/.test(sha) || remote.tip !== `${sha}\t${remote.ref}`) throw new Error('Unexpected remote ref');
  return sha;
}

function requireParents(root: string, sha: string, parents: string) {
  if (git(root, 'show', '-s', '--format=%P', sha) !== parents) throw new Error('Unexpected commit parents');
}

// HEAD in this dedicated detached checkout is the receipt if killed between Git and JSON.
function commitStep(root: string, path: string, state: Integration, revert: boolean) {
  const start = revert ? state.merge! : state.previous || state.base;
  if (!existsSync(root)) git(path, 'worktree', 'add', '--detach', root, start);
  if (git(root, 'branch', '--show-current') || git(root, 'rev-parse', '--path-format=absolute', '--git-common-dir') !==
      git(path, 'rev-parse', '--path-format=absolute', '--git-common-dir')) throw new Error('Unexpected integration tree');
  if (git(root, 'status', '--porcelain')) throw new Error('Integration conflict or dirty tree');
  if (git(root, 'rev-parse', 'HEAD') === start) {
    if (revert) git(root, 'revert', '--no-edit', '-m', '1', start);
    else git(root, 'merge', '--no-ff', '--no-edit', state.review);
  }
  const sha = git(root, 'rev-parse', 'HEAD');
  requireParents(root, sha, revert ? start : `${start} ${state.review}`);
  if (revert && git(root, 'rev-parse', 'HEAD^{tree}') !== git(root, 'rev-parse', `${start}^1^{tree}`)) {
    throw new Error('Revert did not restore previous tree');
  }
  return sha;
}

function send(run: Run, old: string, sha: string, transport: Transport) {
  const { path, cloud } = run.target!;
  const remote = inspectBranch(path, cloud!, integration, transport);
  const actual = tip(remote);
  if (actual === sha) return;
  if (actual !== old) throw new Error('Integration branch moved');
  transport(path, ...remote.options, 'push', '--no-follow-tags', '--recurse-submodules=no', remote.remote, `${sha}:${remote.ref}`);
  if (tip(inspectBranch(path, cloud!, integration, transport)) !== sha) throw new Error('Push not confirmed');
}

function authorized(dir: string, run: Run, item: Evidence, transport: Transport) {
  const { path, cloud, revision } = run.target!;
  const { id } = item.issue;
  assertPublishable(id, dir);
  if (!cloud || item.status !== 'accepted' || item.branch !== `night-crew/${id}` || !item.commit || item.gate?.status !== 'gate passed') {
    throw new Error('No accepted review');
  }
  const gate = load<{ commit: string; gate: Gate }>(dir, `evidence/${id}-gate.json`);
  if (gate.commit !== item.commit || gate.gate.status !== 'gate passed' || gate.gate.path !== 'pr' ||
      !gate.gate.pullRequest || gate.gate.pullRequest !== item.gate.pullRequest ||
      tip(inspectBranch(path, cloud, item.branch, transport)) !== item.commit) throw new Error('Stale review gate');
  requireParents(path, item.commit, revision);
  return item.commit;
}

export async function integrate(dir: string, run: Run, item: Evidence, transport = git, poll = pollGate, refresh = false, gh?: Gh) {
  const { path, cloud, revision } = run.target!;
  const id = item.issue.id;
  const file = `evidence/${id}-integration.json`;
  const root = scratch(run.id, `merge-${id}`);
  try {
    const review = authorized(dir, run, item, transport);
    const remote = inspectBranch(path, cloud!, integration, transport);
    const lock = `integration-${cloud!.organization}-${cloud!.projectKey.replaceAll(':', '-')}.json`;
    const night = nightRoot(dir);
    const pending = existsSync(join(night, lock)) && load<{ pending?: string }>(night, lock).pending;
    if (pending && pending !== review) throw new Error('Prior integration gate unresolved');
    const state: Integration = existsSync(join(dir, file)) ? load(dir, file) : {
      review, remote: remote.remote, base: revision, previous: tip(remote),
    };
    if (state.review !== review || state.remote !== remote.remote || state.base !== revision) throw new Error('Mismatched integration checkpoint');
    item.integration = state;
    const checkpoint = () => {
      record(dir, file, state);
      log(dir, 'integration', { id, ...state, gate: state.gate?.status });
    };
    if (!state.merge) {
      remaining(run);
      checkpoint();
      if (state.previous) {
        if (tip(remote) !== state.previous) throw new Error('Remote integration moved');
        transport(path, ...remote.options, 'fetch', '--no-tags', '--no-recurse-submodules', remote.remote, remote.ref);
        git(path, 'merge-base', '--is-ancestor', revision, state.previous);
      }
      state.merge = commitStep(root, path, state, false);
      checkpoint();
    }
    requireParents(path, state.merge, `${state.previous || revision} ${review}`);
    if (!state.pushed) {
      remaining(run);
      record(night, lock, { pending: review });
      send(run, state.previous, state.merge, transport);
      state.pushed = true;
      state.until = Math.min(deadline(run), Date.now() + (cloud!.gateTimeoutMs ?? 600000));
      checkpoint();
    }
    if (!state.gate || (refresh && state.gate.status === 'gate pending')) {
      if (!state.pullRequest) {
        state.pullRequest = pullRequest(cloud!, integration, state.merge, item.issue, gh);
        checkpoint();
      }
      state.gate = await poll(cloud!.projectKey, integration, state.merge, refresh ? deadline(run) : state.until!, refresh, state.pullRequest);
      checkpoint();
    }
    if (state.gate.status === 'gate failed') {
      if (!state.revert) {
        state.revert = commitStep(root, path, state, true);
        checkpoint();
      }
      if (!state.reverted) {
        send(run, state.merge, state.revert, transport);
        state.reverted = true;
        checkpoint();
      }
      item.status = 'needs-human';
      item.reason = 'gate failed after integration; merge reverted';
    }
    if (state.reverted || state.gate.status === 'gate passed') record(night, lock, {});
  } catch (error) {
    log(dir, 'integration-hold', { id, error: String(error) });
    item.status = 'needs-human';
    item.reason = item.integration?.gate?.status === 'gate failed' ? 'gate failed after integration; verify revert manually' :
      'Integration conflict or unconfirmed fork state; review branch retained';
  }
}
