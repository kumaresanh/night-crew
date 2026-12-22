import { execFileSync } from 'node:child_process';
import { resolveExecutable } from '../tools/git.js';
import type { Issue } from './cloud.js';
import { forkRepo } from './publish.js';
import type { Cloud } from './target.js';

let executable: string | undefined;
export type Gh = (args: string[]) => string;
export const gh: Gh = args => {
  if (args[0] !== 'pr' || !['list', 'create'].includes(args[1])) throw new Error('Forbidden GitHub action');
  try {
    executable ??= resolveExecutable('gh');
    return execFileSync(executable, args, { encoding: 'utf8', stdio: 'pipe', windowsHide: true, timeout: 30_000 }).trim();
  } catch {
    throw new Error('GitHub CLI request failed');
  }
};

export function pullRequest(cloud: Cloud, head: string, commit: string, issue: Pick<Issue, 'rule' | 'file'>,
  run = gh) {
  const repo = forkRepo(cloud, head);
  const common = ['--repo', repo, '--head', head, '--base', cloud.baseBranch];
  function command(action: 'list' | 'create', ...args: string[]) {
    return run(['pr', action, ...common, ...args]);
  }
  const open = JSON.parse(command('list', '--state', 'open', '--json', 'number,headRefOid,isCrossRepository'));
  if (!Array.isArray(open) || open.length > 1) throw new Error('Ambiguous GitHub PR');
  if (open.length) {
    const pr = open[0];
    if (pr.isCrossRepository !== false || pr.headRefOid !== commit || !Number.isSafeInteger(pr.number) || pr.number < 1) {
      throw new Error('Unexpected GitHub PR head');
    }
    return pr.number as number;
  }
  const integration = head === 'night-crew/integration';
  const title = integration ? 'Night Crew integration' : `Night Crew: ${issue.rule} in ${issue.file}`;
  const body = integration ? 'Rolling integration of Verifier-accepted fixes after their exact-commit PR gates pass.' :
    `Rule: ${issue.rule}\nFile: ${issue.file}\nVerifier: accepted.\nCommit: ${commit}`;
  const url = command('create', '--title', title, '--body', `${body}\n\nNight Crew never merges this pull request.`);
  const prefix = `https://github.com/${repo}/pull/`;
  const number = url.slice(prefix.length);
  if (!url.startsWith(prefix) || !/^[1-9]\d*$/.test(number) || !Number.isSafeInteger(Number(number))) {
    throw new Error('Unexpected GitHub PR URL');
  }
  return Number(number);
}
