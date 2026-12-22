import { git } from '../tools/git.js';
import { validateCloud, type Cloud } from './target.js';

export function publishReview(path: string, cloud: Cloud, key: string, commit: string, run = git) {
  validateCloud(cloud);
  const { remote, baseBranch } = cloud;
  const branch = `night-crew/${key}`;
  if (!/^[\w-]{1,90}$/.test(key) || !/^[a-f0-9]{40}$/.test(commit) || branch === baseBranch) {
    throw new Error('Invalid review ref');
  }
  // Check Git's effective push URL too: pushInsteadOf can rewrite even an explicit URL.
  const keys = run(path, 'config', '--name-only', '--list');
  if (/^url\..*\.pushinsteadof$/im.test(keys) || run(path, 'ls-remote', '--get-url', remote) !== remote) {
    throw new Error('Unexpected push URL rewrite');
  }
  const ref = `refs/heads/${branch}`;
  const options = ['-c', 'http.followRedirects=false'];
  const tip = run(path, ...options, 'ls-remote', '--refs', remote, ref);
  if (tip && tip !== `${commit}\t${ref}`) throw new Error('Remote branch conflict');
  if (!tip) run(path, ...options, 'push', '--no-follow-tags', '--recurse-submodules=no', remote, `${commit}:${ref}`);
  return { branch, commit, remote, recovered: !!tip };
}
