import { join } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { InMemoryMemoryStore } from '@future-agi/omega-memory';
import { save } from '../tools/logger.js';
import type { Summary } from '../types.js';

// Single writer: use Omega snapshots instead of FileMemoryStore's privileged Windows symlink lock.
export async function loadMemory(dir: string) {
  const store = new InMemoryMemoryStore();
  const path = join(dir, 'memory.json');
  if (existsSync(path)) await store.restoreSnapshot(JSON.parse(readFileSync(path, 'utf8')));
  return store;
}

// Memory is a readable index, never the checkpoint or the source of a verdict.
export async function remember(dir: string, summary: Summary, simulation = true) {
  const store = await loadMemory(dir);
  const mode = simulation ? 'Simulation' : 'Target';
  const content = `${mode} ${summary.id}: ${summary.status} — ${summary.reason}`;
  if (!(await store.list()).some(record => record.content === content)) {
    await store.put({ content, scope: 'global', tags: [mode.toLowerCase(), summary.id], importance: 0.5 });
    save(join(dir, 'memory.json'), JSON.stringify(await store.exportSnapshot(), null, 2));
  }
}
