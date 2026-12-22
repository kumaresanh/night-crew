import ts from 'typescript';
import type { TestSummary } from './tests.js';

// Require a declared receiver method, not just an arbitrary object with a similarly named field.
export function receiverFields(declaration: string) {
  const source = ts.createSourceFile('contract.d.ts', declaration, ts.ScriptTarget.Latest, true);
  const classes = source.statements.filter(ts.isClassDeclaration);
  const fields = new Set<string>();
  const methods = new Set<string>();
  if (classes.length === 1) {
    for (const member of classes[0].members) {
      if (ts.isPropertyDeclaration(member) && !member.questionToken && member.type?.kind === ts.SyntaxKind.NumberKeyword &&
          member.modifiers?.some(m => m.kind === ts.SyntaxKind.ReadonlyKeyword)) fields.add(member.name.getText());
      if (ts.isMethodDeclaration(member)) methods.add(member.name.getText());
    }
  }
  return { fields, methods };
}

function receiver(node: ts.IfStatement, name: string) {
  const fn = ts.findAncestor(node, ts.isFunctionLike);
  if (!fn || !ts.isFunctionExpression(fn) || !ts.isBinaryExpression(fn.parent) ||
      !ts.isPropertyAccessExpression(fn.parent.left) || fn.parent.operatorToken.kind !== ts.SyntaxKind.EqualsToken) return;
  const declaration = fn.body.statements.find(ts.isVariableStatement);
  const alias = declaration?.declarationList.declarations.find(d => d.name.getText() === name);
  if (alias?.initializer?.kind === ts.SyntaxKind.ThisKeyword && node.parent === fn.body) return fn.parent.left.name.text;
}

// Eligible observations are direct, non-optional reads. Do not instrument arbitrary expressions.
export function numericGuards(file: string, source: ts.SourceFile) {
  const guards: { start: number; end: number; key: string; method: string; object: string; field: string; value: string; opposite: string }[] = [];
  function visit(node: ts.Node) {
    if (ts.isIfStatement(node) && ts.isBlock(node.parent)) inspect(node);
    ts.forEachChild(node, visit);
  }
  function inspect(node: ts.IfStatement) {
    const condition = node.expression;
    if (!ts.isPrefixUnaryExpression(condition) || condition.operator !== ts.SyntaxKind.ExclamationToken ||
        !ts.isParenthesizedExpression(condition.operand)) return;
    const expr = condition.operand.expression;
    if (!ts.isBinaryExpression(expr) || !['>', '<'].includes(expr.operatorToken.getText()) || expr.right.getText() !== '0') return;
    const value = expr.left;
    if (!ts.isPropertyAccessExpression(value) || value.questionDotToken || !ts.isIdentifier(value.expression) || !ts.isIdentifier(value.name)) return;
    const method = receiver(node, value.expression.text);
    if (!method) return;
    const start = condition.getStart();
    guards.push({ method, start, end: condition.end, key: JSON.stringify([file, 'numeric guard', start]),
      object: value.expression.getText(), field: value.name.text, value: value.getText(), opposite: expr.operatorToken.getText() === '>' ? '<=' : '>=' });
  }
  visit(source);
  return guards;
}

// For numbers, including signed zero and NaN, !(n > 0) is (n <= 0 || !n).
// The second read requires evidence of a stable own data property, not a getter or a proxy.
export function guardProof(file: string, before: string, after: string, baseline: TestSummary) {
  if (!baseline.numericFields || baseline.captureError) return;
  const source = ts.createSourceFile(file, before, ts.ScriptTarget.Latest, true);
  for (const guard of numericGuards(file, source)) {
    if (!baseline.numericFields[guard.key]) continue;
    const { start, end, opposite, value } = guard;
    const replacement = `${value} ${opposite} 0 || !${value}`;
    if ((before.slice(0, start) + replacement + before.slice(end)).trimEnd() === after.trimEnd()) {
      return `numeric guard: ${value}, observed own number data property, including NaN case`;
    }
  }
}
