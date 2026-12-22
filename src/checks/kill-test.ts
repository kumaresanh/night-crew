import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { join, resolve } from 'node:path';
import { loadLimits } from '../config.js';
import { log, save } from '../tools/logger.js';
import { auditProgress, auditResult, editStamp, steps } from './audit.js';

async function launch(id: string | undefined, target?: string) {
  const child = fork(new URL('../index.js', import.meta.url), id ? ['resume', id] : ['demo'], {
    env: { ...process.env, NIGHT_CREW_KILL_STEP: target ?? '' },
  });
  let reached: { runId: string; nodeId: string } | undefined;
  let killed = false;
  child.once('message', message => {
    reached = message as typeof reached;
    killed = child.kill('SIGKILL');
  });
  const timer = setTimeout(() => child.kill('SIGKILL'), 120000);
  try {
    const [code, signal] = await once(child, 'exit');
    if (!target) {
      assert.equal(code, 0, `last resume failed: ${code ?? signal}`);
      return { id: id!, pid: child.pid! };
    }
    assert.ok(reached && killed, `did not kill ${target}: ${code ?? signal}`);
    assert.equal(reached.nodeId, target);
    assert.equal(signal, 'SIGKILL');
    if (id) assert.equal(reached.runId, id);
    return { id: reached.runId, pid: child.pid! };
  } finally {
    clearTimeout(timer);
  }
}

async function killReview(dir: string) {
  for (const point of ['pushed', 'created', 'polling', 'finish']) {
    const child = fork(new URL('./kill-review.js', import.meta.url), [join(dir, 'offline-review'), point]);
    let reached: unknown;
    child.once('message', message => {
      reached = message;
      child.kill('SIGKILL');
    });
    const timer = setTimeout(() => child.kill('SIGKILL'), 120000);
    try {
      const [code, signal] = await once(child, 'exit');
      if (point === 'finish') assert.equal(code, 0);
      else {
        assert.equal(reached, point);
        assert.equal(signal, 'SIGKILL');
      }
    } finally {
      clearTimeout(timer);
    }
  }
}

async function main() {
  const limits = loadLimits();
  assert.ok(limits.maxIssues === 3 && limits.maxFixes >= 2 && limits.maxRetries >= 1, 'Kill test requires the full three-issue demo');
  const rows: string[] = [];
  const stamps: ReturnType<typeof editStamp>[] = [];
  let id: string | undefined;
  let previousPid: number | undefined;
  let killedAt = '';
  function writeTable(summary: string) {
    save(resolve('runs', id!, 'kill-test.md'), [
      '# Night Crew — process kill test', '', `Run: ${id} (simulated issues, real SIGKILL and resume)`, '',
      'One cumulative demo. Tool steps were killed after their effects, before returning to Omega. Input and final were killed at dispatch.',
      'Rows are recorded only after the next process proves recovery against checkpoint.json and events.jsonl.', '',
      '| Interrupted step | Killed UTC | Killed PID | Resume PID | Previously saved steps | Repeated saved steps | Result |',
      '|---|---|---:|---:|---:|---:|---|', ...rows, '', summary, '',
    ].join('\n'));
  }
  try {
    for (let i = 0; i <= steps.length; i++) {
      const target = steps[i];
      const child = await launch(id, target);
      id = child.id;
      const dir = resolve('runs', id);
      const now = new Date().toISOString();
      if (target) log(dir, 'process.killed', { nodeId: target, pid: child.pid, signal: 'SIGKILL' });
      auditProgress(dir, i, target);
      if (target?.startsWith('fix')) stamps.push(editStamp(dir, stamps.length));
      if (i > 0) {
        rows.push(`| ${steps[i - 1]} | ${killedAt} | ${previousPid} | ${child.pid} | ${i - 1} | 0 | PASS |`);
        console.log(`Recovered ${steps[i - 1]} (${i}/${steps.length})`);
      }
      if (target) {
        previousPid = child.pid;
        killedAt = now;
        writeTable(`Interrupted ${target}; awaiting resume.`);
      } else {
        auditResult(dir, stamps);
        await killReview(dir);
        const summary = `${rows.length}/${steps.length} recovered. Offline fork PR: 3/3 recovered (after push, after create before receipt, during polling). No saved step repeated. Three first edits, one repair session, four canaries and two simulated integrations; no duplicate effects. Report verified: NC-001 and NC-003 accepted, NC-002 rejected (age 18).`;
        writeTable(summary);
        console.log(summary, join(dir, 'kill-test.md'));
      }
    }
  } catch (error) {
    if (id) writeTable(`FAILED after ${rows.length} recoveries: ${String(error).split('\n')[0]}`);
    throw error;
  }
}

await main();
