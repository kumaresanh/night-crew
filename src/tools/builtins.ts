import ts from 'typescript';
import { bind } from './capabilities.js';

const parsers = new Set(['parseInt', 'parseFloat']);
export const parserMessage = (name: string) => `Prefer \`Number.${name}\` over \`${name}\`.`;
export const parserIssue = (message: string) => [...parsers].some(name => parserMessage(name) === message);

function globalBinding(checker: ts.TypeChecker, node: ts.Identifier, name: string) {
  return node.text === name && !checker.getSymbolAtLocation(node)?.declarations?.length;
}

function parser(checker: ts.TypeChecker, call: ts.CallExpression) {
  const id = call.expression;
  return ts.isIdentifier(id) && parsers.has(id.text) && globalBinding(checker, id, id.text) ? id.text : undefined;
}

// The installed plugin doesn't ship S7773. Reproduce only direct unshadowed parser calls.
export function parserScan(file: string, text: string) {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const checker = bind(source);
  const results: { rule: string; message: string; line: number }[] = [];
  function walk(n: ts.Node) {
    if (ts.isCallExpression(n) && !n.questionDotToken) {
      const name = parser(checker, n);
      if (name) results.push({ rule: 'S7773', message: parserMessage(name), line: source.getLineAndCharacterOfPosition(n.getStart()).line + 1 });
    }
    ts.forEachChild(n, walk);
  }
  walk(source);
  return results;
}

function keysSort(call: ts.CallExpression, checker: ts.TypeChecker) {
  const sort = call.expression;
  if (!ts.isPropertyAccessExpression(sort) || sort.name.text !== 'sort' || sort.questionDotToken || call.arguments.length) return false;
  const keys = sort.expression;
  if (!ts.isCallExpression(keys) || keys.questionDotToken || !ts.isPropertyAccessExpression(keys.expression)) return false;
  const object = keys.expression.expression;
  return keys.expression.name.text === 'keys' && !keys.expression.questionDotToken && ts.isIdentifier(object) && globalBinding(checker, object, 'Object');
}

// Require the whole file to match except for this single edit. Never infer element types from a name.
export function builtinProof(file: string, before: string, after: string, rule: string) {
  if (!['S7773', 'S2871'].includes(rule) || /\b(?:eval|with)\s*\(/.test(before)) return;
  const source = ts.createSourceFile(file, before, ts.ScriptTarget.Latest, true);
  const checker = bind(source);
  const patched = ts.createSourceFile(file, after, ts.ScriptTarget.Latest, true);
  const other = bind(patched);
  function compare(call: ts.CallExpression) {
    const at = call.getStart();
    if (rule === 'S7773' && parser(checker, call) && (before.slice(0, at) + 'Number.' + before.slice(at)).trimEnd() === after.trimEnd()) {
      function numberAt(node: ts.Node): boolean {
        if (ts.isIdentifier(node) && node.getStart() === at) return globalBinding(other, node, 'Number');
        return !!ts.forEachChild(node, numberAt);
      }
      if (numberAt(patched)) return 'structural: unshadowed Number parser';
    }
    if (rule !== 'S2871' || !keysSort(call, checker)) return;
    const pos = call.arguments.pos;
    const numeric = '(a, b) => Number(a > b) - Number(a < b)';
    if ((before.slice(0, pos) + numeric + before.slice(pos)).trimEnd() === after.trimEnd()) {
      function shadowed(n: ts.Node): boolean {
        if (ts.isIdentifier(n) && n.text === 'Number' && n.getStart() >= pos && n.end <= pos + numeric.length) {
          return !globalBinding(other, n, 'Number');
        }
        return !!ts.forEachChild(n, shadowed);
      }
      if (!shadowed(patched)) return 'structural: Object.keys UTF-16 sort';
    }
    for (const comparator of ['(a, b) => { if (a < b) { return -1; } return a > b ? 1 : 0; }',
      '(a, b) => (a < b ? -1 : a > b ? 1 : 0)', '(a, b) => a < b ? -1 : a > b ? 1 : 0']) {
      if ((before.slice(0, pos) + comparator + before.slice(pos)).trimEnd() === after.trimEnd()) return 'structural: Object.keys UTF-16 sort';
    }
  }
  function visit(n: ts.Node): string | undefined {
    return (ts.isCallExpression(n) && !n.questionDotToken && compare(n)) || ts.forEachChild(n, visit);
  }
  return visit(source);
}
