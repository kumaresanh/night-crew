import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';
import { bind } from './capabilities.js';
import { childEnv } from './coverage.js';
import { structural } from './structural.js';
import { guardProof } from './guards.js';
import { functions } from './functions.js';
import type { Probe, Replay } from './replay.js';
import type { TestSummary } from './tests.js';

const pure = new Set(['undefined', 'NaN', 'Infinity', 'arguments', 'Object', 'String', 'Array', 'Boolean', 'Number',
  'BigInt', 'RegExp', 'JSON', 'Math', 'parseInt', 'parseFloat', 'isNaN', 'isFinite', 'encodeURIComponent',
  'decodeURIComponent', 'Error', 'TypeError', 'RangeError', 'SyntaxError', 'ReferenceError', 'URIError']);

// Lift only a self-contained synchronous function and primitive constant dependencies. Never execute a module initializer.
function isolate(node: ts.FunctionLikeDeclaration, checker: ts.TypeChecker) {
  if (node.asteriskToken || ts.getCombinedModifierFlags(node) & ts.ModifierFlags.Async) return;
  const constants = new Set<string>();
  function unsafe(n: ts.Node): boolean {
    if (ts.isTypeNode(n)) return false;
    if (n.kind === ts.SyntaxKind.ThisKeyword || n.kind === ts.SyntaxKind.SuperKeyword || n.kind === ts.SyntaxKind.ImportKeyword ||
        ts.isMetaProperty(n) || ts.isClassLike(n) || ts.isAwaitExpression(n)) return true;
    if (ts.isIdentifier(n)) {
      const p = n.parent;
      if ((ts.isPropertyAccessExpression(p) || ts.isPropertyAssignment(p) || ts.isMethodDeclaration(p)) && p.name === n) {
        return ts.isPropertyAccessExpression(p) && p.expression.getText() === 'Math' && n.text === 'random';
      }
      const symbol = ts.isShorthandPropertyAssignment(p) ? checker.getShorthandAssignmentValueSymbol(p) : checker.getSymbolAtLocation(n);
      const d = symbol?.declarations?.[0];
      if (!d) return !pure.has(n.text);
      if (d.pos < node.pos || d.end > node.end) {
        if (!ts.isVariableDeclaration(d) || !ts.isVariableDeclarationList(d.parent) || !(d.parent.flags & ts.NodeFlags.Const) ||
            !ts.isIdentifier(d.name) || !d.initializer || !(ts.isStringLiteral(d.initializer) || ts.isNumericLiteral(d.initializer) ||
            d.initializer.kind === ts.SyntaxKind.TrueKeyword || d.initializer.kind === ts.SyntaxKind.FalseKeyword ||
            d.initializer.kind === ts.SyntaxKind.NullKeyword)) return true;
        constants.add(`const ${d.getText()};`);
      }
    }
    return !!ts.forEachChild(n, unsafe);
  }
  if (unsafe(node)) return;
  const start = ts.isFunctionDeclaration(node) ? node.getChildren().find(n => n.kind === ts.SyntaxKind.FunctionKeyword)!.getStart() : node.getStart();
  const expression = node.getSourceFile().text.slice(start, node.end);
  const code = `${[...constants].join('\n')}\nconst __candidate = (${expression});`;
  return ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.None } }).outputText;
}

// The separate trailing-comma exemption preserves elisions (e.g. [1,,]) and every other token.
function syntax(file: string, text: string, omitBodies: boolean) {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  function tree(n: ts.Node): unknown {
    if (omitBodies && ts.isFunctionLike(n) && 'body' in n && n.body) return ['function', n.name?.getText()];
    if (ts.isToken(n)) return [n.kind, n.getText()];
    const children = n.getChildren(source).filter(c => !ts.isJSDoc(c));
    if (!omitBodies && n.kind === ts.SyntaxKind.SyntaxList && children.at(-1)?.kind === ts.SyntaxKind.CommaToken &&
        children.length > 1 && children.at(-2)?.kind !== ts.SyntaxKind.OmittedExpression) children.pop();
    return [n.kind, children.map(tree)];
  }
  return JSON.stringify(tree(source));
}

// The parent owns cleanup even when a timed-out replay is killed.
function replay(probes: Probe[], timeout: number) {
  const dir = mkdtempSync(join(tmpdir(), 'night-replay-'));
  try {
    let index = 0;
    function save(code: string) {
      const path = join(dir, `${index++}.mjs`);
      writeFileSync(path, `${code}\nexport default __candidate;`, { flag: 'wx', mode: 0o600 });
      return pathToFileURL(path).href;
    }
    const modules = probes.map(p => ({ ...p, before: save(p.before), after: save(p.after) }));
    const script = fileURLToPath(new URL('replay.js', import.meta.url));
    return spawnSync(process.execPath, ['--max-old-space-size=96', '--disallow-code-generation-from-strings', script], {
      input: JSON.stringify(modules), timeout, killSignal: 'SIGKILL', env: childEnv(), encoding: 'utf8', windowsHide: true,
    });
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  }
}

export function behaviour(file: string, before: string, after: string, baseline: TestSummary, rule: string, timeout = 3000) {
  const guard = rule === 'S1940' && guardProof(file, before, after, baseline);
  if (guard) return { proof: guard, compared: 0, unknown: [], exempt: false, reason: undefined, difference: undefined };
  const result = structural(file, before, after);
  if (result.proof || result.difference) return { compared: 0, unknown: [], exempt: false, reason: result.difference, ...result };
  return differential(file, before, after, baseline, rule, timeout);
}

// The mutation oracle must replay even when the structural prover would short-circuit.
export function differential(file: string, before: string, after: string, baseline: TestSummary, rule: string, timeout = 3000) {
  const left = functions(file, before), right = functions(file, after);
  const unknown: string[] = [], probes: Probe[] = [];
  const checkers = new Map<ts.SourceFile, ts.TypeChecker>();
  function compile(n: ts.FunctionLikeDeclaration) {
    const source = n.getSourceFile();
    if (!checkers.has(source)) checkers.set(source, bind(source));
    return isolate(n, checkers.get(source)!);
  }
  if (syntax(file, before, true) !== syntax(file, after, true)) unknown.push('module scope');
  for (const key of new Set([...left.keys(), ...right.keys()])) {
    const a = left.get(key), b = right.get(key);
    if (a?.node.getText() === b?.node.getText()) continue;
    const observed = baseline.observations?.[JSON.stringify([file, key])];
    const first = a?.standalone && compile(a.node), second = b?.standalone && compile(b.node);
    if (!a || !first || !second || !observed?.length) { unknown.push(key); continue; }
    const typed = a.node.parameters.map(p => !!p.type && [ts.SyntaxKind.BooleanKeyword, ts.SyntaxKind.StringKeyword,
      ts.SyntaxKind.NumberKeyword].includes(p.type.kind) && !p.questionToken && !p.initializer);
    probes.push({ key, before: first, after: second, observed, typed });
  }
  const report: Replay = { compared: 0, unknown };
  if (probes.length) {
    const run = replay(probes, timeout);
    if (run.status === 0 && !run.error) {
      const output: Replay = JSON.parse(run.stdout);
      report.compared = output.compared;
      report.difference = output.difference;
      unknown.push(...output.unknown);
    } else unknown.push(run.error?.message ?? 'replay failed');
  }
  if (!report.compared && !unknown.length) unknown.push('no changed callable');
  const exempt = rule === 'S3723' && syntax(file, before, false) === syntax(file, after, false);
  const reason = report.difference ?? (unknown.length && !exempt ?
    `behaviour identity not proven: ${unknown.join(', ')}${baseline.captureError ? `; ${baseline.captureError}` : ''}` : undefined);
  return { ...report, exempt, reason, proof: undefined };
}
