import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { AgentWorkflowCheckpoint } from '@future-agi/omega-core';
import { log, save } from '../tools/logger.js';
import type { Run } from '../types.js';

export type Saved = { run: Run; checkpoint?: AgentWorkflowCheckpoint };
export function persist(dir: string, run: Run, checkpoint?: AgentWorkflowCheckpoint) {
  save(join(dir, 'checkpoint.json'), JSON.stringify({ run, checkpoint }, null, 2));
  log(dir, 'checkpoint', { phase: checkpoint?.phase ?? 'created', step: checkpoint?.superstep,
    completed: checkpoint?.completedNodeIds.at(-1), next: checkpoint?.nextNodeIds });
}
export function restore(dir: string): Saved {
  return JSON.parse(readFileSync(join(dir, 'checkpoint.json'), 'utf8'));
}
