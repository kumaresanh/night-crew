import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Issue } from '../simulation/issues.js';
import { fixture, git } from './git.js';

// Exact fixture-specific review rules. No changed code runs until it matches this small grammar.
// A comparison with a changed boundary is safe to *test*, not necessarily safe to accept.
const rules = {
  'NC-001': { from: 'enabled === true ? true : false', to: ['enabled === true', 'enabled'] },
  'NC-002': { from: '(age >= 18)', to: ['age >= 18', 'age > 18'] },
  'NC-003': { from: 'let greeting', to: ['const greeting'] },
};

export function inspect(root: string, base: string, issue?: Issue): string | undefined {
  const files = readdirSync(root).filter(name => name !== '.git');
  const trusted = readdirSync(fixture);
  if (files.length !== trusted.length || trusted.some(name => !files.includes(name))) {
    return 'Deleted or unrelated files';
  }
  for (const name of trusted) {
    const path = join(root, name);
    if (!lstatSync(path).isFile()) return `Unexpected file type: ${name}`;
    const original = readFileSync(join(fixture, name), 'utf8');
    const current = readFileSync(path, 'utf8');
    if (!issue || name !== issue.file) {
      if (current !== original) return `Protected test, configuration or unrelated file changed: ${name}`;
      continue;
    }
    if (current === original) return 'No meaningful fix';
    const { from, to } = rules[issue.id];
    if (!to.some(replacement => original.includes(from) && original.replace(from, replacement) === current)) {
      return 'Outside permitted edit; cannot rule out hidden errors';
    }
  }
  if (git(root, 'rev-parse', 'HEAD') !== base || git(root, 'diff', '--cached', '--name-only') ||
      git(root, 'diff', '--summary', base) || git(root, 'diff', '--name-only', base) !== (issue?.file ?? '')) {
    return 'Unexpected Git changes';
  }
}
