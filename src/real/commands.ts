import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { compilerOutput, lintOutput } from './checks.js';
import { childEnv, measure } from '../tools/coverage.js';
import type { Check } from '../tools/proof.js';
import { tapSummary, type TestSummary } from '../tools/tests.js';
import type { Target } from './target.js';

function resolveCommand(argv: string[]) {
  if (argv[0] !== 'npm') return argv;
  if (!process.env.npm_execpath) throw new Error('Launch with npm run night to resolve npm without a shell');
  return [process.execPath, process.env.npm_execpath, ...argv.slice(1)];
}

export function command(root: string, name: string, argv: string[], timeout: number): Check {
  const [exe, ...args] = resolveCommand(argv);
  const run = spawnSync(exe, args, { cwd: root, timeout, encoding: 'utf8', env: childEnv(), windowsHide: true,
    maxBuffer: 8 * 1024 * 1024 });
  const { status, stdout, stderr } = run;
  const ok = status === 0 && !run.error;
  const reason = run.error?.message ?? `exit ${status}`;
  const detail = ok ? 'pass' : `${name}: ${reason}; see raw output`;
  if (argv.includes('--format') && argv.includes('json')) {
    try {
      const { evidence, files } = lintOutput(root, stdout);
      const diagnostics = status === 1 && !stderr.trim() ? files : undefined;
      return { name, ok, detail, diagnostics, raw: { argv, status, evidence, stderr } };
    } catch (error) {
      return { name, ok: false, human: true, detail: `${name}: invalid JSON diagnostics`, raw: { argv, status, stderr, error: String(error) } };
    }
  }
  const diagnostics = !ok && !run.error && status !== null ? compilerOutput(root, `${stdout}\n${stderr}`) : undefined;
  return { name, ok, detail, diagnostics, raw: { argv, status, stdout, stderr } };
}

export function groupCounts({ coverage, elapsedMs, ...raw }: ReturnType<typeof measure>): TestSummary {
  const rows = [...raw.stdout.matchAll(/^ Testing (.+?)\.\.\. (\d+) of (\d+) tests passed in \d+ ms$/gm)];
  const totals = /^ In total, (\d+) of (\d+) tests passed in [\d.]+ secs\.$/m.exec(raw.stdout);
  const names = rows.map(row => `${row[1]} (${row[3]} assertions)`);
  const failed = rows.filter(row => row[2] !== row[3]).map(row => row[1]);
  const passed = rows.reduce((n, row) => n + Number(row[2]), 0);
  const ok = raw.status === 0 && !raw.stderr && !failed.length && passed > 0 &&
    passed === Number(totals?.[1]) && passed === Number(totals?.[2]);
  return { elapsedMs, coverage, raw, names, failed, passed, ok };
}

type Spec = { name: string; status: string };
export function targetTests(root: string, target: Target, timeout: number, capture?: string): TestSummary {
  const argv = resolveCommand(target.test);
  if (target.reporter === 'node-tap') return tapSummary(measure(root, argv, timeout, capture));
  if (target.reporter === 'group-counts') return groupCounts(measure(root, argv, timeout, capture));
  const mocha = target.reporter === 'mocha';
  const reporter = fileURLToPath(new URL(`${target.reporter}.js`, import.meta.url));
  const command = mocha ? [argv[0], reporter, ...argv.slice(1)] : [...argv, `--reporter=${reporter}`];
  const { coverage, elapsedMs, ...raw } = measure(root, command, timeout, capture);
  const rows = [...raw.stdout.matchAll(mocha ? /^NIGHT_MOCHA (.+)$/gm : /^NIGHT_JASMINE (.+)$/gm)];
  const report = rows.length === 1 ? JSON.parse(rows[0][1]) : undefined;
  const specs: Spec[] = report?.specs ?? [];
  const names = specs.filter(s => s.status === 'passed').map(s => s.name);
  const pending = specs.filter(s => s.status === 'pending').map(s => s.name);
  const failed = specs.filter(s => !['passed', 'pending'].includes(s.status)).map(s => s.name);
  const ok = raw.status === 0 && report?.status === (mocha ? 'finished' : 'passed') && names.length > 0 && !failed.length;
  return { elapsedMs, raw, coverage, names, pending, failed, passed: names.length, ok };
}
