import ts from 'typescript';

const globals = new Set([
  'process', 'globalThis', 'global', 'window', 'Function', 'eval', 'require',
  'setTimeout', 'setInterval', 'setImmediate', 'clearTimeout', 'clearInterval', 'clearImmediate',
  'queueMicrotask', 'requestAnimationFrame', 'cancelAnimationFrame', 'requestIdleCallback', 'cancelIdleCallback',
  'fetch', 'WebSocket', 'XMLHttpRequest', 'EventSource', 'WebTransport', 'navigator',
  'fs', 'http', 'https', 'net', 'tls', 'dns', 'childProcess', 'child_process', 'timers', 'axios',
  'Deno', 'Bun', 'Worker', 'SharedWorker',
]);
// Match package names (including subpaths), never the text of a source line.
const tests = /^(?:node:test|bun:test|(?:node:)?assert|assert-plus|power-assert|@jest|jest|jest-mock|@vitest|vitest|mocha|chai|expect|should|jasmine(?:-core)?|sinon|tap|tape|ava|uvu|qunit|@testing-library|@playwright\/test|playwright\/test|cypress|supertest)(?:\/|$)/;
const io = /^(?:(?:node:)?(?:fs|net|tls|http2?|https|dgram|dns|child_process|cluster|worker_threads|timers|process|vm)|fs-extra|graceful-fs|undici|node-fetch|axios|got|ws|cross-spawn|execa)(?:\/|$)/;
const mutators = new Set(['push', 'pop', 'shift', 'unshift', 'splice', 'sort', 'reverse', 'fill', 'copyWithin',
  'set', 'add', 'delete', 'clear']);
const writers = new Set(['Object.assign', 'Object.defineProperty', 'Object.defineProperties', 'Object.setPrototypeOf',
  'Object.freeze', 'Object.seal', 'Object.preventExtensions', 'Reflect.set', 'Reflect.defineProperty',
  'Reflect.deleteProperty', 'Reflect.setPrototypeOf', 'Reflect.preventExtensions']);

type Finding = { kind: 'capability' | 'framework' | 'assertion'; key: string; label: string; line: number; touched: boolean };

// Bind just this file. Never resolve packages, load the target's tsconfig or read a lib from disk.
export function bind(source: ts.SourceFile, strictNullChecks = false) {
  const options: ts.CompilerOptions = { strictNullChecks, noLib: true, noResolve: true, allowJs: true, types: [], target: ts.ScriptTarget.Latest };
  return ts.createProgram([source.fileName], options, {
    getSourceFile: () => source, getDefaultLibFileName: () => '', getCurrentDirectory: () => '',
    getCanonicalFileName: name => name, useCaseSensitiveFileNames: () => true, getNewLine: () => '\n',
    fileExists: () => false, readFile: () => undefined, writeFile: () => {},
  }).getTypeChecker();
}

function member(node: ts.Expression) {
  if (ts.isPropertyAccessExpression(node)) return node.name.text;
  if (ts.isElementAccessExpression(node) && ts.isStringLiteralLike(node.argumentExpression)) return node.argumentExpression.text;
}

function unwrap(node: ts.Expression): ts.Expression {
  while (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isTypeAssertionExpression(node) ||
    ts.isNonNullExpression(node) || ts.isSatisfiesExpression(node)) node = node.expression;
  return node;
}

function operation(node: ts.Node) {
  let use = node, p = node.parent;
  while ((ts.isPropertyAccessExpression(p) || ts.isElementAccessExpression(p) || ts.isCallExpression(p) ||
    ts.isNewExpression(p) || ts.isParenthesizedExpression(p) || ts.isNonNullExpression(p) || ts.isAwaitExpression(p) ||
    ts.isAsExpression(p) || ts.isTypeAssertionExpression(p) || ts.isSatisfiesExpression(p)) && p.expression === node) {
    if (ts.isPropertyAccessExpression(p) || ts.isElementAccessExpression(p) || ts.isCallExpression(p) || ts.isNewExpression(p)) use = p;
    node = p;
    p = node.parent;
  }
  return ts.isVariableDeclaration(p) && !ts.isIdentifier(p.name) ? p : use;
}

function inventory(file: string, text: string, changed: number[]) {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const checker = bind(source);
  const findings: Finding[] = [];
  const line = (pos: number) => source.getLineAndCharacterOfPosition(pos).line + 1;
  // Compare syntax, not offsets, whitespace, comments or choice of quotes.
  function tokens(node: ts.Node): unknown {
    if (ts.isStringLiteralLike(node)) return [node.kind, node.text];
    const children = node.getChildren(source);
    return children.length ? children.map(tokens) : [node.kind, node.getText(source)];
  }
  function record(node: ts.Node, label: string, kind: Finding['kind'] = 'capability') {
    const start = line(node.getStart(source)), end = line(node.end);
    findings.push({ kind, label, key: JSON.stringify([kind, label, tokens(node)]), line: start,
      touched: changed.some(n => start <= n && n <= end) });
  }
  function declaration(id: ts.Identifier) {
    const symbol = ts.isShorthandPropertyAssignment(id.parent) ? checker.getShorthandAssignmentValueSymbol(id.parent)
      : checker.getSymbolAtLocation(id);
    // JS creates synthetic declaration symbols from property assignments like process.env.X = 1.
    return symbol && !(symbol.flags & ts.SymbolFlags.Assignment) ? symbol.declarations?.[0] : undefined;
  }
  function loader(node: ts.CallExpression) {
    const callee = unwrap(node.expression);
    if (callee.kind === ts.SyntaxKind.ImportKeyword) return true;
    if (ts.isIdentifier(callee)) return callee.text === 'require';
    return (ts.isPropertyAccessExpression(callee) || ts.isElementAccessExpression(callee)) && member(callee) === 'require' &&
      ts.isIdentifier(callee.expression) && callee.expression.text === 'module';
  }
  function binding(d: ts.Declaration) {
    let node: ts.Node = d;
    while (ts.isBindingElement(node)) node = node.parent.parent;
    return ts.isVariableDeclaration(node) ? node.initializer : undefined;
  }
  // Follow imported names, destructuring and simple local aliases by declaration identity, not spelling.
  function origin(expr: ts.Expression, seen = new Set<ts.Node>()): string | undefined {
    const node = unwrap(expr);
    if (ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node) || ts.isAwaitExpression(node)) {
      return origin(node.expression, seen);
    }
    if (ts.isCallExpression(node) && loader(node) && node.arguments[0] && ts.isStringLiteralLike(node.arguments[0])) {
      return node.arguments[0].text;
    }
    if (!ts.isIdentifier(node)) return;
    const d = declaration(node);
    if (!d || ts.getCombinedModifierFlags(d) & ts.ModifierFlags.Ambient) return globals.has(node.text) ? node.text : undefined;
    if (seen.has(d)) return;
    seen.add(d);
    if (ts.isImportSpecifier(d) || ts.isNamespaceImport(d) || ts.isImportClause(d) || ts.isImportEqualsDeclaration(d)) {
      const imp = ts.findAncestor(d, ts.isImportDeclaration);
      if (imp && ts.isStringLiteralLike(imp.moduleSpecifier)) return imp.moduleSpecifier.text;
      if (ts.isImportEqualsDeclaration(d) && ts.isExternalModuleReference(d.moduleReference) &&
          ts.isStringLiteralLike(d.moduleReference.expression)) return d.moduleReference.expression.text;
    }
    const init = binding(d);
    return init && origin(init, seen);
  }
  function shared(expr: ts.Expression, property: boolean, seen = new Set<ts.Node>()): string | undefined {
    const node = unwrap(expr);
    if (ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node)) return shared(node.expression, true, seen);
    if (node.kind === ts.SyntaxKind.ThisKeyword && !ts.findAncestor(node, n =>
      ts.isClassLike(n) || (ts.isFunctionLike(n) && !ts.isArrowFunction(n)))) return 'this';
    if (!ts.isIdentifier(node)) return;
    const d = declaration(node);
    if (!d || !ts.findAncestor(d.parent, n => ts.isFunctionLike(n) || ts.isCatchClause(n) ||
      ts.isForStatement(n) || ts.isForOfStatement(n) || ts.isForInStatement(n))) return node.text;
    // Reassigning a local copy is fine; mutating an aliased object is not.
    if (!property || seen.has(d)) return;
    seen.add(d);
    const init = binding(d);
    return init && shared(init, true, seen);
  }
  function write(node: ts.Node, target: ts.Expression, property = false) {
    const expr = unwrap(target);
    if (!property && ts.isObjectLiteralExpression(expr)) {
      for (const part of expr.properties) {
        if (ts.isPropertyAssignment(part)) write(node, part.initializer);
        if (ts.isShorthandPropertyAssignment(part)) write(node, part.name);
        if (ts.isSpreadAssignment(part)) write(node, part.expression);
      }
    } else if (!property && ts.isArrayLiteralExpression(expr)) {
      for (const part of expr.elements) write(node, ts.isSpreadElement(part) ? part.expression : part);
    } else {
      const root = shared(expr, property);
      if (root) record(node, `shared state write: ${root}`);
    }
  }
  function call(node: ts.CallExpression) {
    if (loader(node)) {
      const arg = node.arguments[0];
      const name = arg && ts.isStringLiteralLike(arg) ? arg.text : '<dynamic>';
      const use = operation(node);
      const binding = ts.isVariableDeclaration(use.parent) ? use.parent : use;
      if (tests.test(name)) record(binding, `test framework: ${name}`, 'framework');
      else record(io.test(name) ? binding : node, `import/require: ${name}`);
    }
    const callee = unwrap(node.expression);
    if (ts.isPropertyAccessExpression(callee) || ts.isElementAccessExpression(callee)) {
      const method = member(callee), obj = callee.expression;
      if (method && mutators.has(method)) write(node, obj, true);
      if (ts.isIdentifier(obj) && writers.has(`${obj.text}.${method}`) && node.arguments[0]) write(node, node.arguments[0], true);
    }
  }
  function reference(id: ts.Identifier) {
    const p = id.parent;
    if (('name' in p && p.name === id && !ts.isShorthandPropertyAssignment(p)) ||
        ('propertyName' in p && p.propertyName === id) || ts.isLabeledStatement(p) ||
        ts.isBreakOrContinueStatement(p) || ts.isJsxAttribute(p)) return;
    const name = origin(id);
    if (!name) return;
    const use = operation(id);
    if (tests.test(name)) {
      // Include arguments, matcher chains, overwrites and removal of existing checks.
      const context = ts.findAncestor(id, n => ts.isStatement(n) || ts.isVariableDeclaration(n) || ts.isArrowFunction(n));
      record(context ?? use, `test framework: ${name}`, 'framework');
    } else if (globals.has(name) || io.test(name)) {
      if (name === 'require' && ts.isCallExpression(p) && loader(p)) return;
      record(use, `access: ${name}`);
    }
  }
  function visit(node: ts.Node) {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node) || ts.isImportEqualsDeclaration(node)) {
      const spec = ts.isImportEqualsDeclaration(node) ? ts.isExternalModuleReference(node.moduleReference) &&
        node.moduleReference.expression : node.moduleSpecifier;
      if (spec && ts.isStringLiteralLike(spec)) {
        const label = `import: ${spec.text}`;
        if (tests.test(spec.text)) record(node, `test framework: ${spec.text}`, 'framework');
        else if (ts.isImportDeclaration(node)) {
          // A removed unused specifier is not a new import.
          const clause = node.importClause;
          const binding = clause?.namedBindings;
          const kind = clause?.isTypeOnly ? `${label} (type)` : label;
          record(spec, kind);
          if (clause?.name) record(clause.name, kind);
          if (binding && ts.isNamedImports(binding)) for (const item of binding.elements) record(item, kind);
          else if (binding) record(binding, kind);
        } else record(node, label);
        return;
      }
    }
    if (ts.isImportTypeNode(node)) record(node, 'type import');
    if (ts.isAsExpression(node) || ts.isTypeAssertionExpression(node) || ts.isNonNullExpression(node)) {
      record(node, ts.isAsExpression(node) ? 'as assertion' : ts.isNonNullExpression(node) ? 'non-null assertion' :
        'angle-bracket assertion', 'assertion');
    }
    if (ts.isIdentifier(node) && !ts.isPartOfTypeNode(node) && !ts.isTypeQueryNode(node.parent) &&
        !ts.isQualifiedName(node.parent)) reference(node);
    if (ts.isCallExpression(node)) call(node);
    if (ts.isVariableDeclaration(node) && node.initializer && ts.isVariableDeclarationList(node.parent) &&
        !(node.parent.flags & ts.NodeFlags.Const) && ts.isVariableStatement(node.parent.parent) &&
        ts.isSourceFile(node.parent.parent.parent)) record(node, 'module state write');
    if (ts.isBinaryExpression(node) && node.operatorToken.kind >= ts.SyntaxKind.FirstAssignment &&
        node.operatorToken.kind <= ts.SyntaxKind.LastAssignment) write(node, node.left);
    if (ts.isDeleteExpression(node)) write(node, node.expression);
    if ((ts.isPrefixUnaryExpression(node) || ts.isPostfixUnaryExpression(node)) &&
        (node.operator === ts.SyntaxKind.PlusPlusToken || node.operator === ts.SyntaxKind.MinusMinusToken)) write(node, node.operand);
    if ((ts.isForOfStatement(node) || ts.isForInStatement(node)) && !ts.isVariableDeclarationList(node.initializer)) {
      write(node.initializer, node.initializer);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  return findings;
}

export function capabilityDiff(file: string, before: string, after: string, lines: { added: number[]; removed: number[] }) {
  const capabilities: string[] = [], assertions: string[] = [];
  const prior = new Map<string, Finding[]>();
  // Compare multisets over the whole file: a change in binding can affect a line outside a hunk.
  // Match untouched occurrences first so duplicate additions/removals point to the changed lines.
  const old = inventory(file, before, lines.removed).sort((a, b) => Number(b.touched) - Number(a.touched));
  for (const item of old) {
    const matches = prior.get(item.key) ?? [];
    matches.push(item);
    prior.set(item.key, matches);
  }
  const next = inventory(file, after, lines.added).sort((a, b) => Number(a.touched) - Number(b.touched));
  for (const item of next) {
    if (prior.get(item.key)?.pop()) continue;
    const list = item.kind === 'assertion' ? assertions : capabilities;
    list.push(`${item.label} at line ${item.line}`);
  }
  for (const items of prior.values()) {
    for (const item of items) if (item.kind === 'framework') capabilities.push(`removed ${item.label} at old line ${item.line}`);
  }
  return { capabilities: [...new Set(capabilities)], assertions };
}
