import { appendFileSync, existsSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { AgentWorkflowStreamEvent } from '@future-agi/omega-core';

export function save(path: string, data: string) {
  writeFileSync(`${path}.tmp`, data, { flush: true });
  // Windows scanners can briefly hold the destination open. Retry only the atomic
  // rename, never the tool that produced the receipt and never unlink the old file.
  for (let attempt = 0; ; attempt++) {
    try {
      renameSync(`${path}.tmp`, path);
      return;
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (attempt >= 4 || (code !== 'EPERM' && code !== 'EBUSY')) throw error;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25 * (attempt + 1));
    }
  }
}

export function log(dir: string, kind: string, details: object) {
  const entry = { timestamp: new Date().toISOString(), simulation: !existsSync(join(dir, 'target.json')), kind, ...details };
  appendFileSync(join(dir, 'events.jsonl'), JSON.stringify(entry) + '\n', { flush: true });
}

export function logStep(dir: string, event: AgentWorkflowStreamEvent) {
  const { step, kind, nodeId, attempt, error, workflowRunId } = event;
  if (!nodeId || !kind.startsWith('workflow.step.')) return;
  const durationMs = step && Date.parse(step.endedAt) - Date.parse(step.startedAt);
  log(dir, kind, { workflowRunId, nodeId, attempt: attempt ?? 1, durationMs, status: step?.status, error });
  // Read the route Omega actually selected, not a predicted sequence of roles.
  const command = (step?.output as { omegaCommand?: {
    goto: string; update: { agentId: string; handoff: { toAgentId: string; reason: string } };
  } } | undefined)?.omegaCommand;
  if (command?.update.handoff) {
    const { agentId, handoff } = command.update;
    const message = `${agentId} -> ${handoff.toAgentId}: ${handoff.reason}`;
    log(dir, 'handoff', { workflowRunId, nodeId, next: command.goto, from: agentId, to: handoff.toAgentId,
      issue: handoff.reason.split(' ')[0], message });
    console.log(message);
  }
}
