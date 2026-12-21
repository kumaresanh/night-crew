import { globSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { LocalSonarJsSource } from '../real/local.js';
import { protectedPath } from '../tools/safety.js';

// Preflight an unpacked package or source checkout without installing or executing its code.
for (const path of process.argv.slice(2)) {
  const cwd = resolve(path);
  const scanner = new LocalSonarJsSource(cwd);
  const files = globSync('**/*.{js,mjs,cjs,ts}', { cwd, exclude: ['node_modules/**', 'dist/**', '.git/**'] })
    .map(file => file.replaceAll('\\', '/')).filter(file => !protectedPath(file));
  const issues = files.flatMap(file => scanner.scan(file));
  const lines = files.reduce((count, file) => count + readFileSync(resolve(cwd, file), 'utf8').split('\n').length, 0);
  const rules: Record<string, number> = {};
  for (const issue of issues) rules[issue.rule] = (rules[issue.rule] ?? 0) + 1;
  console.log(JSON.stringify({ path, files: files.length, lines, issues: issues.length, rules }));
}
