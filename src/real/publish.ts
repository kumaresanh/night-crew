import { git } from '../tools/git.js';
import { assertPublishable } from './sentinels.js';
import { validateCloud, type Cloud } from './target.js';

function inspectReview(path: string, cloud: Cloud, key: string, run: typeof git) {
  assertPublishable(key);
  validateCloud(cloud);
  const { baseBranch } = cloud;
  const branch = `night-crew/${key}`;
  if (!/^[\w-]{1,90}$/.test(key) || branch === baseBranch) {
    throw new Error('Invalid review ref');
  }
  return inspectBranch(path, cloud, branch, run);
}

export function forkRepo(cloud: Cloud, branch: string) {
  validateCloud(cloud);
  const { remote } = cloud;
  if (branch === cloud.baseBranch || !/^night-crew\/[\w-]+$/.test(branch) || !remote.startsWith(`https://github.com/${cloud.organization}/`)) {
    throw new Error('Unexpected fork or branch');
  }
  const repo = remote.slice('https://github.com/'.length, -4);
  if (repo.toLowerCase() === 'csstree/csstree') throw new Error('Upstream repository forbidden');
  return repo;
}

export function inspectBranch(path: string, cloud: Cloud, branch: string, run = git) {
  forkRepo(cloud, branch);
  const { remote } = cloud;
  // Check Git's effective push URL too: pushInsteadOf can rewrite even an explicit URL.
  const keys = run(path, 'config', '--name-only', '--list');
  if (/^url\..*\.pushinsteadof$/im.test(keys) || run(path, 'ls-remote', '--get-url', remote) !== remote) {
    throw new Error('Unexpected push URL rewrite');
  }
  const ref = `refs/heads/${branch}`;
  const options = ['-c', 'http.followRedirects=false'];
  const tip = run(path, ...options, 'ls-remote', '--refs', remote, ref);
  return { branch, remote, ref, options, tip };
}

// Read only. Never publish a candidate to obtain missing verification evidence.
export function matchingReview(path: string, cloud: Cloud, key: string, base: string, diff: string, run = git) {
  const { branch, ref, tip } = inspectReview(path, cloud, key, run);
  const commit = tip.split('\t')[0];
  if (!/^[a-f0-9]{40}$/.test(commit) || tip !== `${commit}\t${ref}`) return;
  if (run(path, 'show', '-s', '--format=%P', commit) !== base) return;
  if (run(path, 'diff', '--no-ext-diff', '--no-textconv', base, commit) !== diff) return;
  return { branch, commit };
}

export function publishReview(path: string, cloud: Cloud, key: string, commit: string, run = git) {
  if (!/^[a-f0-9]{40}$/.test(commit)) throw new Error('Invalid review commit');
  const { branch, remote, ref, options, tip } = inspectReview(path, cloud, key, run);
  if (tip && tip !== `${commit}\t${ref}`) throw new Error('Remote branch conflict');
  if (!tip) run(path, ...options, 'push', '--no-follow-tags', '--recurse-submodules=no', remote, `${commit}:${ref}`);
  return { branch, commit, remote, recovered: !!tip };
}
