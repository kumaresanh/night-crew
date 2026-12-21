import { relative, resolve } from 'node:path';
import type { Check } from '../tools/proof.js';

export type Diagnostics = Record<string, string[] | null>;
type Message = { ruleId?: string; severity: number; message: string; fatal?: boolean };
type Row = { filePath: string; errorCount: number; messages: Message[] };

// ESLint's JSON formatter embeds complete target sources. Persist diagnostics, not source, outputs or autofix payloads.
export function lintOutput(root: string, stdout: string) {
  const rows: Row[] = JSON.parse(stdout);
  if (!Array.isArray(rows) || !rows.length) throw new Error('Missing ESLint file inventory');
  const files: Diagnostics = Object.create(null);
  const evidence = rows.map(row => {
    const file = relative(root, row.filePath).replaceAll('\\', '/');
    const errors = row.messages.filter(message => message.severity === 2);
    if (!file || file.startsWith('..') || Object.hasOwn(files, file) || row.errorCount !== errors.length) {
      throw new Error('Invalid ESLint diagnostics');
    }
    const incomplete = errors.some(e => e.fatal || !e.ruleId || !e.message);
    files[file] = incomplete ? null : errors.map(e => `${e.ruleId}: ${e.message}`);
    return { file, messages: row.messages.map(({ fix, suggestions, ...message }: Message & { fix?: unknown; suggestions?: unknown }) => message) };
  });
  return { files, evidence };
}

// Only structured, single-line compiler diagnostics are comparable. No inventory means
// a missing file might not have been checked, so it is not treated as a clean file.
export function compilerOutput(root: string, text: string): Diagnostics | undefined {
  const files: Diagnostics = Object.create(null);
  for (const line of text.trim().split(/\r?\n/)) {
    if (!line.trim() || line.startsWith('> ')) continue;
    const match = /^(.+?)\(\d+,\d+\): error (TS\d+: .+)$/.exec(line);
    if (!match) return;
    const file = relative(root, resolve(root, match[1])).replaceAll('\\', '/');
    if (file.startsWith('..')) return;
    const messages = files[file] ?? [];
    messages.push(match[2]);
    files[file] = messages;
  }
  return files;
}

function difference(before: string[], after: string[]) {
  const remaining = [...before];
  return after.filter(message => {
    const i = remaining.indexOf(message);
    if (i === -1) return true;
    remaining.splice(i, 1);
    return false;
  });
}

export function relativeCheck(before: Check | undefined, after: Check, file: string): Check {
  if (!before) return { ...after, ok: false, human: true, detail: 'Missing baseline check' };
  if (before.ok) return after;
  const note = `${after.name}: pre-existing failure`;
  if (after.ok) return { ...after, detail: `${note}; now passes` };
  const old = before.diagnostics?.[file], current = after.diagnostics?.[file];
  if (!Array.isArray(old) || !Array.isArray(current)) {
    return { ...after, human: true, detail: `${note}; no comparable file diagnostics for ${file}` };
  }
  const added = difference(old, current);
  const detail = added.length ? `new errors in ${file}: ${added.join('; ')}` : `no new errors in ${file}`;
  return { ...after, ok: !added.length, detail: `${note}; ${detail}`, raw: { before: old, after: after.raw, added } };
}
