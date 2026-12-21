import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CommandSubagentRunner, FileSubagentSessionStore, LocalSandbox,
  SubagentSupervisor, createShellSubagentProfile,
} from '@future-agi/omega-core';
import type { Issue } from '../simulation/issues.js';
import { assertTree } from '../tools/git.js';

export class TemporaryFailure extends Error {}

export async function runFixer(dir: string, issue: Issue, base: string, timeoutMs: number) {
  const root = assertTree(dir, issue, base);
  // This CLI only supervises the trusted, secret-free simulation. Keep its evidence portable.
  process.env.OMEGA_STORE_ENCRYPTION = 'off';
  const supervisor = new SubagentSupervisor({
    runner: new CommandSubagentRunner(), maxConcurrent: 1,
    store: new FileSubagentSessionStore(join(dir, 'sessions.json')),
  });
  try {
    const session = await supervisor.start({
      task: issue.id,
      sandbox: new LocalSandbox({ mode: 'local', root, inheritEnv: false }),
      profile: createShellSubagentProfile({
        id: 'pretend-fixer', name: 'Simulated Fixer', command: process.execPath,
        args: [fileURLToPath(new URL('../simulation/pretend-fixer.js', import.meta.url))], timeoutMs,
      }),
    });
    const { status, result, error } = await supervisor.wait(session.id);
    if (result?.timedOut) throw new TemporaryFailure('Simulated Fixer timed out');
    if (!result || status !== 'succeeded' || result.exitCode !== 0) {
      throw new Error(`Simulated Fixer failed: ${error || result?.stderr || status}`);
    }
    return { session: session.id, action: result.stdout.trim() };
  } finally {
    supervisor.dispose();
  }
}
