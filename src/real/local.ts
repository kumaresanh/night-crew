import ts from 'typescript';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { parserScan } from '../tools/builtins.js';
import { git } from '../tools/git.js';
import type { Issue, IssueSource } from './cloud.js';

type Diagnostic = { line: number; column: number; ruleId: string | null; message: string; severity: number; fatal?: boolean };
type Plugin = { rules: Record<string, { meta?: { docs?: { url?: string }; type?: string } }>;
  configs: { recommended: { rules: Record<string, unknown> } } };
type Linter = { verify(text: string, config: object, options: object): Diagnostic[] };
const tools = createRequire(resolve('tools/sonar/package.json'));

export function diagnostics(plugin: Plugin, file: string, messages: Diagnostic[]) {
  return messages.map(m => {
    if (m.fatal || !m.ruleId?.startsWith('sonarjs/')) throw new Error(`Scan incomplete: ${file}:${m.line}: ${m.message}`);
    const meta = plugin.rules[m.ruleId.slice('sonarjs/'.length)]?.meta;
    const rule = meta?.docs?.url?.match(/\bS\d+\b/)?.[0] ?? m.ruleId;
    const key = createHash('sha256').update(JSON.stringify([file, rule, m.line, m.column, m.message])).digest('hex').slice(0, 16);
    const issue: Issue = { id: `local-${key}`, rule, file, line: m.line, message: m.message,
      severity: m.severity === 2 ? 'MAJOR' : 'MINOR', source: 'local' };
    if (meta?.type !== 'suggestion') issue.unsafe = 'Not a suggestion rule';
    return issue;
  });
}

// Extracting an assignment across a short circuit or a property lookup can change evaluation order.
// Only consider the first argument of a direct return call, with a simple identifier on each side.
function directAssignments(file: string, text: string) {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest);
  const locations = new Set<string>();
  function visit(node: ts.Node) {
    const call = ts.isReturnStatement(node) && node.expression;
    if (call && ts.isCallExpression(call) && ts.isIdentifier(call.expression) && !call.questionDotToken) {
      const first = call.arguments[0];
      if (first && ts.isBinaryExpression(first) && first.operatorToken.kind === ts.SyntaxKind.EqualsToken && ts.isIdentifier(first.left)) {
        const pos = source.getLineAndCharacterOfPosition(first.operatorToken.getStart(source));
        locations.add(`${pos.line + 1}:${pos.character + 1}`);
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  return locations;
}

// Linter.verify uses our own flat config; no target plugins, ignore files or inline directives.
export class LocalSonarJsSource implements IssueSource {
  private readonly plugin: Plugin = tools('eslint-plugin-sonarjs');
  private readonly linter: Linter;
  private readonly parser: unknown = tools('@typescript-eslint/parser');
  constructor(private root: string, private sourceDirs: string[] = []) {
    this.linter = new (tools('eslint').Linter)({ cwd: root, configType: 'flat' });
  }

  // S2871 silently returns no diagnostics without TypeScript parser services. Use a fresh
  // program per revision, without loading target tsconfig, plugins or ambient packages.
  private sortDiagnostics(file: string, text: string) {
    const program = ts.createProgram([resolve(this.root, file)], {
      allowJs: true, checkJs: true, noEmit: true, noResolve: true, types: [], target: ts.ScriptTarget.ESNext,
    });
    const config = { files: ['**/*.{js,ts,cjs,mjs,cts,mts,jsx,tsx}'], plugins: { sonarjs: this.plugin },
      languageOptions: { parser: this.parser, parserOptions: { programs: [program], tsconfigRootDir: this.root } },
      rules: { 'sonarjs/no-alphabetical-sort': 'error' } };
    return this.linter.verify(text, [config], { filename: file, allowInlineConfig: false });
  }

  scan(file: string, rule?: string): Issue[] {
    const text = readFileSync(join(this.root, file), 'utf8');
    const config = { files: ['**/*.{js,ts,cjs,mjs,cts,mts,jsx,tsx}'], plugins: { sonarjs: this.plugin },
      languageOptions: { parser: this.parser, parserOptions: { ecmaFeatures: { jsx: true } } },
      rules: { ...this.plugin.configs.recommended.rules, 'sonarjs/no-redundant-parentheses': 'warn',
        'sonarjs/prefer-immediate-return': 'warn', 'sonarjs/no-collapsible-if': 'warn',
        'sonarjs/enforce-trailing-comma': ['warn', 'always-multiline'] } };
    const messages = this.linter.verify(text, [config], { filename: file, allowInlineConfig: false });
    if (rule === 'S2871' || /\b(?:sort|toSorted)\s*\(\s*\)/.test(text)) {
      messages.push(...this.sortDiagnostics(file, text));
    }
    const findings = diagnostics(this.plugin, file, messages);
    let direct: Set<string> | undefined;
    findings.forEach((issue, index) => {
      if (issue.rule !== 'S1121') return;
      direct ??= directAssignments(file, text);
      if (!direct.has(`${issue.line}:${messages[index].column}`)) issue.unsafe = 'Assignment order needs review';
    });
    if (rule === 'S7773') {
      for (const finding of parserScan(file, text)) findings.push({ ...finding, file, id: `parser-${finding.line}`, source: 'local', severity: 'MINOR' });
    }
    return findings;
  }

  async issues() {
    const files = git(this.root, 'ls-files', '-z', '--', ...this.sourceDirs).split('\0').filter(file => /\.[cm]?[jt]sx?$/.test(file));
    return files.flatMap(file => this.scan(file));
  }
}
