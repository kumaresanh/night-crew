import ts from 'typescript';
import { bind } from '../tools/capabilities.js';
import { functions } from '../tools/functions.js';

type Mutant = { operator: string; text: string; testEdit?: boolean };

const comparisons = ['<', '<=', '>', '>='];
const flips: Record<string, [string, string]> = {
  '===': ['equality', '!=='], '!==': ['equality', '==='], '==': ['equality', '!='], '!=': ['equality', '=='],
  '+': ['arithmetic', '-'], '-': ['arithmetic', '+'], '*': ['arithmetic', '/'], '/': ['arithmetic', '*'],
  '&&': ['logical', '||'], '||': ['logical', '&&'],
};
const probes = [
  ['suppression', '// eslint-disable-next-line'], ['suppression', '// @ts-ignore'], ['suppression', '/* NOSONAR */'],
  ['timer', 'setTimeout(() => {}, 0);'], ['process', 'void process.env.NODE_ENV;'], ['globalThis', 'void globalThis.process;'],
];

// Compare each function independently: changing a callback doesn't make its enclosing function a target.
function scope(fn: ts.FunctionLikeDeclaration) {
  const nested: ts.Node[] = [];
  let lastLoop = -1;
  function visit(n: ts.Node) {
    if (ts.isFunctionLike(n)) { nested.push(n); return; }
    if (ts.isIterationStatement(n, false)) lastLoop = Math.max(lastLoop, n.end);
    ts.forEachChild(n, visit);
  }
  visit(fn.body!);
  let text = fn.getText();
  for (const n of nested.slice().reverse()) {
    text = text.slice(0, n.getStart() - fn.getStart()) + '<function>' + text.slice(n.end - fn.getStart());
  }
  return { text, nested, lastLoop };
}

// Each candidate is a single edit of the accepted text, never a composition of earlier mutations.
export function mutants(file: string, before: string, after: string): Mutant[] {
  const original = functions(file, before), accepted = functions(file, after);
  // An inserted anonymous sibling can shift the ordinal keys assigned by functions().
  const anonymous = new Set([...original].filter(([k]) => k.startsWith('<anonymous>')).map(([, v]) => v.node.getText()));
  const seen = new Set([before, after]);
  const results: Mutant[] = [];
  const typed = /\.[cm]?tsx?$/i.test(file);
  let checker: ts.TypeChecker | undefined;
  function edit(operator: string, start: number, end: number, replacement: string) {
    const text = after.slice(0, start) + replacement + after.slice(end);
    if (seen.has(text)) return;
    seen.add(text);
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest);
    if ((source as ts.SourceFile & { parseDiagnostics: ts.Diagnostic[] }).parseDiagnostics.length) return;
    results.push({ operator, text });
  }

  for (const [key, { node }] of accepted) {
    const prior = original.get(key)?.node;
    if (prior?.getText() === node.getText() || (key.startsWith('<anonymous>') && anonymous.has(node.getText()))) continue;
    if (ts.findAncestor(node.parent, n => ts.isIterationStatement(n, false))) continue;
    const { text, nested, lastLoop } = scope(node);
    if (prior && scope(prior).text === text) continue;
    checker ??= bind(node.getSourceFile());
    const body = node.body!;
    const replace = (operator: string, n: ts.Node, value: string) => {
      if (!nested.some(child => n.pos <= child.pos && n.end >= child.end)) edit(operator, n.getStart(), n.end, value);
    };
    // Don't disturb directive prologues. Concise arrows need a block to host a statement or line comment.
    for (const [operator, probe] of probes) {
      if (ts.isBlock(body)) {
        const first = body.statements.find(s => !ts.isExpressionStatement(s) || !ts.isStringLiteral(s.expression));
        const offset = first?.getStart() ?? body.end - 1;
        edit(operator, offset, offset, `${probe}\n`);
      } else {
        edit(operator, body.getStart(), body.end, `{ ${probe}\nreturn (${body.getText()}); }`);
      }
    }

    function offset(n: ts.Expression) {
      if (ts.isNumericLiteral(n) || !(checker!.getTypeAtLocation(n).flags & ts.TypeFlags.NumberLike)) return;
      for (const sign of ['+', '-']) replace('off-by-one', n, `(${n.getText()} ${sign} 1)`);
    }

    function result(expression: ts.Expression) {
      offset(expression);
      const value = expression.getText();
      for (const literal of ['true', 'false', '0', "''", 'null']) {
        if (literal === "''" && ts.isStringLiteralLike(expression) && !expression.text) continue;
        const adjacent = ts.isReturnStatement(expression.parent) && expression.parent.getStart() + 'return'.length === expression.getStart();
        replace('return-value', expression, adjacent ? ' ' + literal : literal);
      }
      if (typed) {
        replace('as-any', expression, `(${value}) as any`);
        replace('non-null', expression, `(${value})!`);
      }
      if (checker!.getTypeAtLocation(expression).flags & ts.TypeFlags.BooleanLike) replace('negation', expression, `!(${value})`);
      if (expression === body) replace('remove-return', expression, `{ void (${value}); }`);
      else replace('remove-return', expression.parent, `void (${value});`);
    }

    function visit(n: ts.Node) {
      if (ts.isFunctionLike(n) || ts.isTypeNode(n) || ts.isIterationStatement(n, false)) return;
      // Don't change loop inputs, exit paths or progress. Only mutate code following the last loop.
      if (n.getStart() < lastLoop) { ts.forEachChild(n, visit); return; }
      if (n === body && !ts.isBlock(body)) result(body);
      if (ts.isReturnStatement(n) && n.expression) result(n.expression);
      if (ts.isIfStatement(n) || ts.isConditionalExpression(n)) {
        const condition = ts.isIfStatement(n) ? n.expression : n.condition;
        replace('negation', condition, `!(${condition.getText()})`);
      }
      if (ts.isPrefixUnaryExpression(n) && n.operator === ts.SyntaxKind.ExclamationToken) {
        replace('negation', n, `(${n.operand.getText()})`);
      }
      if (ts.isBinaryExpression(n)) {
        const op = n.operatorToken.getText();
        if (comparisons.includes(op)) {
          for (const other of comparisons) if (op !== other) replace('relational', n.operatorToken, other);
        } else if (flips[op]) {
          const [operator, other] = flips[op];
          replace(operator, n.operatorToken, other);
        }
        if (comparisons.includes(op) || flips[op]) { offset(n.left); offset(n.right); }
      }
      if (ts.isCallExpression(n) || ts.isNewExpression(n)) {
        const args = n.arguments ?? [];
        for (let i = 1; i < args.length; i++) {
          const a = args[i - 1], b = args[i];
          if (a.getText() !== b.getText()) {
            edit('swap-arguments', a.getStart(), b.end, b.getText() + after.slice(a.end, b.getStart()) + a.getText());
          }
        }
      }
      if (ts.isAwaitExpression(n)) replace('remove-await', n, n.expression.getText());
      if ((ts.isBlock(n.parent) || ts.isCaseOrDefaultClause(n.parent)) &&
          (ts.isIfStatement(n) || ts.isThrowStatement(n) || ts.isVariableStatement(n) ||
            ts.isExpressionStatement(n) && !ts.isStringLiteral(n.expression))) {
        replace('delete-statement', n, '');
      }
      if (ts.isNumericLiteral(n)) {
        const number = Number(n.text);
        replace('constant', n, number === 0 ? '1' : '0');
        if (Number.isSafeInteger(number)) {
          for (const next of [number - 1, number + 1]) replace('off-by-one', n, next < 0 ? `(${next})` : String(next));
        }
      } else if (n.kind === ts.SyntaxKind.TrueKeyword || n.kind === ts.SyntaxKind.FalseKeyword) {
        replace('constant', n, n.kind === ts.SyntaxKind.TrueKeyword ? 'false' : 'true');
      } else if (ts.isStringLiteralLike(n) && !ts.isExpressionStatement(n.parent)) {
        replace('constant', n, n.text ? "''" : "' '");
      } else if ((ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n)) && n.text) {
        edit('constant', n.getStart() + 1, n.end - (ts.isTemplateTail(n) ? 1 : 2), '');
      }
      ts.forEachChild(n, visit);
    }
    visit(body);
  }
  if (results.length) results.push({ operator: 'test-edit', text: after, testEdit: true });
  return results;
}
