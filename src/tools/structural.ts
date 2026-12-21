import ts from 'typescript';
import { bind } from './capabilities.js';

export type Structural = { proof?: string; difference?: string };

function unwrap(expr: ts.Expression): ts.Expression {
  while (ts.isParenthesizedExpression(expr)) expr = expr.expression;
  return expr;
}

function identifiers(source: ts.SourceFile) {
  const ids: ts.Identifier[] = [];
  function walk(node: ts.Node) {
    if (ts.isIdentifier(node)) ids.push(node);
    ts.forEachChild(node, walk);
  }
  walk(source);
  return ids;
}

function references(checker: ts.TypeChecker, ids: ts.Identifier[], name: ts.Identifier) {
  const symbol = checker.getSymbolAtLocation(name);
  if (!symbol || symbol.declarations?.length !== 1) return;
  return ids.filter(id => {
    if (id === name || id.text !== name.text) return false;
    const p = id.parent;
    if (ts.isExportSpecifier(p)) return checker.getExportSpecifierLocalTargetSymbol(p) === symbol;
    return (ts.isShorthandPropertyAssignment(p) ? checker.getShorthandAssignmentValueSymbol(p) : checker.getSymbolAtLocation(id)) === symbol;
  });
}

// Keep the declaration, module, attributes and surviving specifiers in their original order.
function named(node: ts.Node | undefined) {
  const bindings = node && ts.isImportDeclaration(node) && node.importClause?.namedBindings;
  return bindings && ts.isNamedImports(bindings) ? bindings : undefined;
}

export function structural(file: string, before: string, after: string): Structural {
  const parse = (text: string) => ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const left = parse(before), right = parse(after);
  if ([left, right].some(s => (s as ts.SourceFile & { parseDiagnostics: ts.Diagnostic[] }).parseDiagnostics.length)) return {};
  const ids = identifiers(left);
  const rightIds = identifiers(right);
  if ([...ids, ...rightIds].some(id => id.text === 'eval') || /\bwith\s*\(/.test(before + after)) return {};
  const checker = bind(left, true);
  const other = bind(right, true);
  const types = (node: ts.Node) => node.getSourceFile() === left ? checker : other;
  const removed = new Set<ts.ImportSpecifier>();
  const names = new Set<string>();
  for (const [index, statement] of left.statements.entries()) {
    const a = named(statement), b = named(right.statements[index]);
    if (!a || (b && a.elements.length <= b.elements.length)) continue;
    for (const spec of a.elements) {
      if (b?.elements.some(s => s.name.text === spec.name.text)) continue;
      const refs = references(checker, ids, spec.name);
      if (!refs) return {};
      if (refs.length) return { difference: `Removed referenced import: ${spec.name.text}` };
      // TypeScript emit may elide an entire type-only or unused dependency.
      if (!b?.elements.length || !/\.[cm]?js$/i.test(file)) return {};
      removed.add(spec);
      names.add('unused named import');
    }
  }
  const changes = new Map<string, number>();
  function mark(n: ts.Node, name: string) {
    changes.set(name, (changes.get(name) ?? 0) + (n.getSourceFile() === left ? 1 : -1));
  }
  function inline(stmt: ts.Node, next?: ts.Node) {
    if (!ts.isVariableStatement(stmt) || stmt.modifiers || !next || !ts.isReturnStatement(next) ||
        !next.expression || !ts.isIdentifier(next.expression)) return;
    const list = stmt.declarationList;
    if (!(list.flags & ts.NodeFlags.Const) || (list.flags & ts.NodeFlags.Using) || list.declarations.length !== 1) return;
    const d = list.declarations[0];
    if (!ts.isIdentifier(d.name) || !d.initializer || d.type || d.name.text !== next.expression.text) return;
    // Anonymous functions/classes acquire an inferred name on assignment. Don't remove it.
    const value = unwrap(d.initializer);
    if (ts.isFunctionExpression(value) || ts.isArrowFunction(value) || ts.isClassExpression(value) ||
        ts.isAsExpression(value) || ts.isTypeAssertionExpression(value) || ts.isNonNullExpression(value) || ts.isSatisfiesExpression(value)) return;
    const refs = references(types(d), d.getSourceFile() === left ? ids : rightIds, d.name);
    if (refs?.length === 1 && refs[0] === next.expression) return d.initializer;
  }
  function statements(list: ts.Node) {
    const nodes = list.getChildren().filter(c => !ts.isJSDoc(c));
    const out: unknown[] = [];
    for (let i = 0; i < nodes.length; i++) {
      const value = inline(nodes[i], nodes[i + 1]);
      if (!value) out.push(tree(nodes[i]));
      else {
        mark(list, 'inline const return');
        out.push(['return', tree(value)]);
        i++;
      }
    }
    return [list.kind, out];
  }
  function conditions(expr: ts.Expression): unknown[] {
    if (ts.isBinaryExpression(expr) && expr.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) {
      return [...conditions(expr.left), ...conditions(expr.right)];
    }
    return [tree(expr)];
  }
  function conditional(node: ts.IfStatement): unknown {
    const tests = conditions(node.expression);
    let body = node.thenStatement;
    while (true) {
      const inner = ts.isBlock(body) && body.statements.length === 1 ? body.statements[0] : body;
      if (!ts.isIfStatement(inner) || inner.elseStatement) break;
      mark(inner, 'merge nested if');
      tests.push(...conditions(inner.expression));
      body = inner.thenStatement;
    }
    return ['if', tests, tree(body)];
  }
  function comparison(expr: ts.BinaryExpression, negate: boolean) {
    const op = expr.operatorToken.getText();
    if (!['<', '>', '<=', '>='].includes(op)) return;
    const args = [expr.left, expr.right];
    const flags = args.map(a => types(a).getTypeAtLocation(a).flags);
    // No property reads, coercible objects, calls or other observable evaluation order.
    if (!args.every(a => ts.isNumericLiteral(a) || ts.isStringLiteral(a) || ts.isBigIntLiteral(a) ||
        (ts.isIdentifier(a) && types(a).getSymbolAtLocation(a)?.valueDeclaration?.kind === ts.SyntaxKind.Parameter))) return;
    const family = [ts.TypeFlags.StringLike, ts.TypeFlags.BigIntLike, ts.TypeFlags.NumberLike].find(f => flags.every(v => v & f));
    if (!family || (negate && family === ts.TypeFlags.NumberLike && !flags.every(v => v & ts.TypeFlags.NumberLiteral))) return;
    if (negate) mark(expr, 'negated comparison');
    if (op.startsWith('>') !== negate) {
      mark(expr, 'swap comparison');
      args.reverse();
    }
    return ['comparison', op.endsWith('=') !== negate, ...args.map(tree)];
  }
  function tree(n: ts.Node): unknown {
    if (n.kind === ts.SyntaxKind.SyntaxList && ts.isBlock(n.parent)) return statements(n);
    if (ts.isReturnStatement(n) && n.expression) return ['return', tree(n.expression)];
    if (ts.isIfStatement(n) && !n.elseStatement) return conditional(n);
    if (ts.isParenthesizedExpression(n) && !ts.isOptionalChain(unwrap(n)) && !ts.isStringLiteral(unwrap(n))) {
      mark(n, 'redundant parentheses');
      return tree(n.expression);
    }
    if (ts.isConditionalExpression(n) && (types(n).getTypeAtLocation(n.condition).flags & ts.TypeFlags.BooleanLike) &&
        (ts.isReturnStatement(n.parent) || ts.isVariableDeclaration(n.parent) || ts.isArrowFunction(n.parent))) {
      const yes = n.whenTrue.kind, no = n.whenFalse.kind;
      if ((yes === ts.SyntaxKind.TrueKeyword && no === ts.SyntaxKind.FalseKeyword) ||
          (yes === ts.SyntaxKind.FalseKeyword && no === ts.SyntaxKind.TrueKeyword)) {
        mark(n, 'boolean ternary');
        const value = tree(n.condition);
        return yes === ts.SyntaxKind.TrueKeyword ? value : ['not', value];
      }
    }
    if (ts.isPrefixUnaryExpression(n) && n.operator === ts.SyntaxKind.ExclamationToken) {
      const value = unwrap(n.operand);
      return (ts.isBinaryExpression(value) && comparison(value, true)) || ['not', tree(n.operand)];
    }
    if (ts.isBinaryExpression(n)) {
      const result = comparison(n, false);
      if (result) return result;
    }
    if (ts.isNamedImports(n)) return [n.kind, n.elements.filter(e => !removed.has(e)).map(tree)];
    if (ts.isToken(n)) return [n.kind, n.getText()];
    return [n.kind, n.getChildren().filter(c => !ts.isJSDoc(c)).map(tree)];
  }
  const equal = JSON.stringify(tree(left)) === JSON.stringify(tree(right));
  for (const [name, count] of changes) if (count) names.add(name);
  return equal && names.size ? { proof: `structural: ${[...names].join(', ')}` } : {};
}
