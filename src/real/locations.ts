import { git } from '../tools/git.js';
import { functions } from '../tools/functions.js';
import { protectedPath } from '../tools/safety.js';
import type { Issue } from './cloud.js';

export function locations(file: string, text: string) {
  const spans = [...functions(file, text)].map(([key, { node, standalone }]) => {
    const line = (pos: number) => node.getSourceFile().getLineAndCharacterOfPosition(pos).line + 1;
    const start = line(node.getStart()), end = line(node.end);
    return { start, end, context: { key, lines: end - start + 1, standalone } };
  });
  return (line: number) => {
    const hits = spans.filter(s => s.start <= line && s.end >= line);
    const inner = hits.at(-1);
    if (inner && hits.slice(0, -1).every(s => s.start < inner.start || s.end > inner.end)) return inner.context;
  };
}

export function locate(root: string, issues: Issue[]) {
  const cache = new Map<string, ReturnType<typeof locations>>();
  for (const issue of issues) {
    delete issue.context;
    if (issue.unsafe || protectedPath(issue.file)) continue;
    if (!cache.has(issue.file)) cache.set(issue.file, locations(issue.file, git(root, 'show', `HEAD:${issue.file}`)));
    issue.context = cache.get(issue.file)!(issue.line);
  }
}

// File-level or ambiguous locations monopolize a file. A failed operation cannot release it.
export class FileSlots {
  private readonly used = new Map<string, Set<string>>();
  reserve(file: string, key = '', failed = false) {
    const keys = this.used.get(file) ?? new Set<string>();
    if (failed) keys.add('');
    else if (keys.size >= 3 || keys.has('') || keys.has(key) || (!key && keys.size)) return false;
    keys.add(key);
    this.used.set(file, keys);
    return true;
  }
}
