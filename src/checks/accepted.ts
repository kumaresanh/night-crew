import type { Issue } from '../real/cloud.js';
import type { Plan } from '../real/prepare.js';
import type { Batch, Queue } from '../real/queue.js';
import { loadTarget, type Target } from '../real/target.js';
import { git, gitRaw } from '../tools/git.js';
import { compareNames } from '../tools/order.js';
import type { Summary } from '../types.js';

type Fix = { sources: string[]; file: string; before: string; after: string; issue?: Issue; target?: Target };
type Patch = { sources: string[]; diff: string; issue?: Issue; target?: Target };

// git() trims trailing whitespace. Source blobs must retain even a missing final LF.
function show(path: string, revision = 'HEAD', root = '.') {
  return gitRaw(root, ['--no-lazy-fetch', 'show', '--no-textconv', `${revision}:${path}`]);
}
const read = <T>(path: string): T => JSON.parse(show(path));
const blob = (text: string) => gitRaw('.', ['hash-object', '--stdin'], text).trimEnd();

// Copy context from the original: historical reports trimmed blank lines at the end of a diff.
function apply(before: string, diff: string) {
  const lines = before.split(/(?<=\n)/);
  const changes = diff.split('\n').slice(4);
  const result: string[] = [];
  let cursor = 0;
  for (const [i, line] of changes.entries()) {
    const hunk = /^@@ -(\d+)(?:,(\d+))? \+/.exec(line);
    if (hunk) {
      const start = Number(hunk[1]) - (hunk[2] === '0' ? 0 : 1);
      result.push(...lines.slice(cursor, start));
      cursor = start;
    } else if (line.startsWith(' ')) result.push(lines[cursor++]);
    else if (line.startsWith('-')) cursor++;
    else if (line.startsWith('+')) {
      const end = changes[i + 1] === '\\ No newline at end of file' ? '' : '\n';
      result.push(line.slice(1) + end);
    }
  }
  return result.concat(lines.slice(cursor)).join('');
}

function reconstruct({ sources, diff, issue, target }: Patch): Fix {
  const header = /^diff --git a\/(.+) b\/\1\nindex ([\da-f]+)\.\.([\da-f]+) /u.exec(diff);
  if (!header || (issue && issue.file !== header[1])) throw new Error('Missing or inconsistent Git diff');
  const [, file, oldId, newId] = header;
  const before = target ? show(file, target.revision, target.path) : show(`fixtures/sample-project/${file}`);
  const after = apply(before, diff);
  if (!blob(before).startsWith(oldId) || !blob(after).startsWith(newId)) throw new Error(`Blob mismatch: ${file}`);
  return { sources, file, before, after, issue, target };
}

function fixtures(paths: string[]) {
  type Outcome = { status: string; diff: string };
  const patches = new Map<string, Patch>();
  for (const source of paths) {
    if (!/\/(?:evidence\/NC-\d+|smoke)\.json$/.test(source)) continue;
    const item = source.endsWith('/smoke.json') ? read<{ outcome?: Outcome }>(source).outcome : read<Outcome>(source);
    if (item?.status !== 'accepted') continue;
    const prior = patches.get(item.diff);
    if (prior) prior.sources.push(source);
    else patches.set(item.diff, { sources: [source], diff: item.diff });
  }
  return patches.values();
}

function* batchPatches(dir: string, batch: Batch): Generator<Patch> {
  const { completed } = read<{ completed: Summary[] }>(`${dir}/summary.json`);
  const ids = (items: Summary[]) => items.filter(s => s.status === 'accepted').map(s => s.id).sort(compareNames);
  const accepted = ids(completed);
  if (accepted.join() !== ids(batch.completed ?? []).join()) throw new Error(`Queue/summary mismatch: ${dir}`);
  if (!accepted.length) return;
  // Evidence is replayed at the revision it was verified against; the live pin may have moved since.
  const target = { ...loadTarget(batch.name), revision: batch.revision };
  const { decisions } = read<Plan>(`${dir}/plan.json`);
  const report = `${dir}/morning-report.md`;
  const cards = show(report).split(/^## /m);
  for (const id of accepted) {
    const source = `${report}#${id}`;
    const issue = decisions.find(d => d.chosen && d.issue.id === id)?.issue;
    const card = cards.find(text => text.startsWith(`${id} · `));
    const diff = card?.match(/^(diff --git [\s\S]*?)\n```/m)?.[1];
    if (!issue || !diff || !card?.split('\n')[0].includes(' · accepted')) throw new Error(`Missing accepted card or plan: ${source}`);
    yield { sources: [source], issue, target, diff };
  }
}

function* real(paths: string[]) {
  const batches = new Map<string, Batch>();
  for (const path of paths.filter(p => p.endsWith('/queue.json'))) {
    const dir = path.slice(0, -'/queue.json'.length);
    for (const { batches: round } of read<Queue>(path).rounds) {
      for (const batch of round) batches.set(`${dir}/batches/${batch.id}`, batch);
    }
  }
  for (const path of paths.filter(p => p.endsWith('/summary.json'))) {
    const dir = path.slice(0, -'/summary.json'.length);
    const batch = batches.get(dir);
    if (!batch) throw new Error(`Missing queue for ${path}`);
    yield* batchPatches(dir, batch);
    batches.delete(dir);
  }
  for (const [dir, batch] of batches) {
    if (batch.completed?.some(s => s.status === 'accepted')) throw new Error(`Missing summary: ${dir}`);
  }
}

export function accepted(): Fix[] {
  const paths = git('.', 'ls-tree', '-r', '--name-only', 'HEAD', '--', 'runs/').split('\n');
  const fixes = new Map<string, Fix>();
  const missing: string[] = [];
  for (const patch of [...fixtures(paths), ...real(paths)]) {
    try {
      const fix = reconstruct(patch);
      const key = JSON.stringify([fix.file, fix.before, fix.after]);
      const prior = fixes.get(key);
      if (prior) prior.sources.push(...patch.sources);
      else fixes.set(key, fix);
    } catch (error) {
      const pin = patch.target ? `${patch.target.revision}:${patch.issue?.file}` : 'fixture';
      for (const source of patch.sources) missing.push(`${source} (${pin}): ${error}`);
    }
  }
  if (missing.length) throw new Error(`Missing ${missing.length} accepted patches:\n${missing.join('\n')}`);
  return [...fixes.values()];
}
