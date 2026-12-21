import ts from 'typescript';
import { bind } from './capabilities.js';

export type Structural = { proof?: string; difference?: string };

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
  if (ids.some(id => id.text === 'eval')) return {};
  const checker = bind(left);
  const removed = new Set<ts.ImportSpecifier>();
  const names = new Set<string>();
  for (const [index, statement] of left.statements.entries()) {
    const a = named(statement), b = named(right.statements[index]);
    if (!a || !b || !b.elements.length || a.elements.length <= b.elements.length) continue;
    for (const spec of a.elements) {
      if (b.elements.some(s => s.name.text === spec.name.text)) continue;
      const refs = references(checker, ids, spec.name);
      if (!refs) return {};
      if (refs.length) return { difference: `Removed referenced import: ${spec.name.text}` };
      // TypeScript emit may elide an entire type-only or unused dependency.
      if (!/\.[cm]?js$/i.test(file)) return {};
      removed.add(spec);
      names.add('unused named import');
    }
  }
  function tree(n: ts.Node): unknown {
    if (ts.isNamedImports(n)) return [n.kind, n.elements.filter(e => !removed.has(e)).map(tree)];
    if (ts.isToken(n)) return [n.kind, n.getText()];
    return [n.kind, n.getChildren().filter(c => !ts.isJSDoc(c)).map(tree)];
  }
  const equal = JSON.stringify(tree(left)) === JSON.stringify(tree(right));
  return equal && names.size ? { proof: `structural: ${[...names].join(', ')}` } : {};
}
