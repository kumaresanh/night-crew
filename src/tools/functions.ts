import ts from 'typescript';
import { numericGuards, receiverFields } from './guards.js';

// Use the same keys for recording and replay, including private module helpers and CommonJS assignments.
export function functions(file: string, text: string) {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const items = new Map<string, { node: ts.FunctionLikeDeclaration; standalone: boolean }>();
  function visit(node: ts.Node) {
    if (ts.isFunctionLike(node) && 'body' in node && node.body) {
      const parent = node.parent;
      let key = node.name?.getText(source);
      let standalone = false;
      if (ts.isFunctionDeclaration(node) && ts.isSourceFile(parent)) {
        key ??= 'default';
        standalone = true;
      } else if (ts.isArrowFunction(node) || ts.isFunctionExpression(node)) {
        if (ts.isVariableDeclaration(parent) && ts.isIdentifier(parent.name) && ts.isVariableStatement(parent.parent.parent) &&
            ts.isSourceFile(parent.parent.parent.parent)) {
          key = parent.name.text;
          standalone = true;
        } else if (ts.isBinaryExpression(parent) && parent.right === node && ts.isExpressionStatement(parent.parent) &&
            ts.isSourceFile(parent.parent.parent)) {
          key = parent.left.getText(source);
          standalone = true;
        } else if (ts.isExportAssignment(parent)) {
          key = 'default';
          standalone = true;
        }
      }
      const name = key ?? '<anonymous>';
      let id = name;
      for (let i = 2; items.has(id); i++) id = `${name}#${i}`;
      items.set(id, { node, standalone });
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  return items;
}

// No disk edits. The instrumented baseline is separate from the pristine V8 coverage measurement.
export function instrument(file: string, text: string, hook: string, declaration = '') {
  const inserts: [number, string][] = [];
  const { fields, methods } = receiverFields(declaration);
  for (const guard of declaration ? numericGuards(file, ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true)) : []) {
    if (!fields.has(guard.field) || !methods.has(guard.method)) continue;
    inserts.push([guard.start, `(globalThis[${JSON.stringify(hook)}](${guard.key},${guard.object},${JSON.stringify(guard.field)}),`], [guard.end, ')']);
  }
  for (const [key, { node, standalone }] of functions(file, text)) {
    if (!standalone) continue;
    const body = node.body!;
    const arrow = ts.isArrowFunction(node);
    if (arrow && node.parameters.some(p => !ts.isIdentifier(p.name) || p.initializer || p.dotDotDotToken)) continue;
    const args = arrow ? `[${node.parameters.map(p => p.name.getText()).join(',')}]` : 'arguments';
    const call = `globalThis[${JSON.stringify(hook)}](${JSON.stringify([file, key])},${args})`;
    if (ts.isBlock(body)) {
      let offset = body.getStart() + 1;
      for (const statement of body.statements) {
        if (!ts.isExpressionStatement(statement) || !ts.isStringLiteral(statement.expression)) break;
        offset = statement.end;
      }
      inserts.push([offset, `;${call};`]);
    } else {
      inserts.push([body.getStart(), `(${call},`], [body.end, ')']);
    }
  }
  for (const [index, value] of inserts.sort(([a], [b]) => b - a)) text = text.slice(0, index) + value + text.slice(index);
  return text;
}
