import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { issues, type Issue } from '../simulation/issues.js';
import { assertTree, fixture, repo } from '../tools/git.js';
import { reviewPatch, type Finding, type Outcome } from '../tools/proof.js';
import { guardedTests } from '../tools/integrity.js';
import { inspect } from '../tools/safety.js';
import { observedBaseline, runTests, type TestSummary } from '../tools/tests.js';
export type { Outcome } from '../tools/proof.js';

export function baseline(dir: string, base: string, timeout: number) {
  const root = repo(dir);
  const violation = inspect(root, base);
  if (violation) throw new Error(`Unsafe baseline: ${violation}`);
  return observedBaseline(issues.map(i => i.file), capture => runTests(root, timeout, capture));
}

// Offline fixture diagnostics, not SonarJS findings. Recognize smells, never prescribed replacements.
export function simulatedScan(root: string, file: string) {
  const source = ts.createSourceFile(file, readFileSync(join(root, file), 'utf8'), ts.ScriptTarget.Latest, true);
  const findings: Finding[] = [];
  function visit(node: ts.Node) {
    const add = (rule: string) => findings.push({ rule, line: source.getLineAndCharacterOfPosition(node.getStart()).line + 1,
      message: node.getText() });
    if (ts.isConditionalExpression(node) && node.whenTrue.kind === ts.SyntaxKind.TrueKeyword &&
        node.whenFalse.kind === ts.SyntaxKind.FalseKeyword) add('boolean-conditional');
    if (ts.isReturnStatement(node) && node.expression && ts.isParenthesizedExpression(node.expression)) add('return-parentheses');
    if (ts.isVariableDeclarationList(node) && node.getFirstToken(source)?.kind === ts.SyntaxKind.LetKeyword) add('mutable-binding');
    if (ts.isDebuggerStatement(node)) add('debugger');
    ts.forEachChild(node, visit);
  }
  visit(source);
  return findings;
}

export function verify(dir: string, issue: Issue, base: string, before: TestSummary, timeout: number): Outcome {
  const root = assertTree(dir, issue, base);
  return reviewPatch({ root, base, before, budget: 40, file: issue.file,
    scope: () => inspect(root, base, issue), tests: () => guardedTests(root, () => runTests(root, timeout)), commands: () => [],
    scan() {
      const prior = simulatedScan(fixture, issue.file);
      if (prior.length !== 1) throw new Error('Ambiguous simulated issue');
      return { original: prior[0], before: prior, after: simulatedScan(root, issue.file) };
    },
  });
}
