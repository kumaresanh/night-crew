import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  AgentWorkflowRunner, OmegaRuntime, ProviderRegistry, ToolRegistry, agentStep,
  defineWorkflow, inputStep, outputStep, toolStep, workflowEdge,
} from '@future-agi/omega-core';
import { functionModel } from '@future-agi/omega-core/testing';
import { agent, tool } from '@future-agi/omega-sdk';
import { prepareTarget, record } from '../real/prepare.js';
import { performTarget } from '../real/operations.js';
import { prepareRepo } from '../tools/git.js';
import { log, logStep } from '../tools/logger.js';
import type { Packet, Phase, Run } from '../types.js';
import { persist, restore } from './checkpoint.js';
import { perform } from './operations.js';

const owner = {
  plan: 'Planner', baseline: 'Verifier', worktree: 'Fixer', fix: 'Fixer', canary: 'Verifier', probe: 'Verifier', verify: 'Verifier', repair: 'Fixer', recheck: 'Verifier', push: 'Publisher', gate: 'Verifier', merge: 'Publisher', report: 'Reporter',
} as const;
const roles = {
  Planner: ['Verifier', 'Reporter'], Verifier: ['Fixer', 'Planner', 'Reporter', 'Publisher'],
  Publisher: ['Verifier', 'Planner', 'Reporter'],
  Fixer: ['Verifier', 'Planner', 'Reporter'], Reporter: [],
};

function crew(dir: string, run: Run, afterEffect: () => Promise<void>, beat?: () => Promise<void>) {
  const providers = new ProviderRegistry();
  const tools = new ToolRegistry();
  tools.register(tool({ name: 'setup', description: 'Initialize the pinned baseline', inputSchema: {},
    execute: async () => {
      const base = run.target ? await prepareTarget(dir, run) : await prepareRepo(dir, run.limits.maxRetries);
      await afterEffect();
      return { base, phase: 'plan', completed: [] };
    } }));
  const agents = Object.entries(roles).map(([name, handoffs]) => {
    const action = tool({ name: `run_${name}`, description: `Execute one ${name} operation`,
      inputSchema: { packet: 'string' }, async execute({ packet }) {
        if (typeof packet !== 'string') throw new Error('Missing agent input');
        const work: Packet = JSON.parse(packet);
        if (owner[work.phase] !== name) throw new Error(`Wrong agent for ${work.phase}`);
        const result = await (run.target ? performTarget : perform)(dir, run, work, beat);
        await afterEffect();
        return { packet: JSON.stringify(result) };
      } });
    tools.register(action);
    // Like scriptedModel, but selected by the incoming message rather than a volatile turn counter.
    const model = functionModel({ id: `${run.target ? 'target' : 'sim'}-${name}`, respond(request) {
      const message = request.messages.at(-1)!;
      const text = String(message.content);
      if (message.role === 'user') {
        const input = JSON.parse(text);
        const packet = input.payload?.packet ?? text;
        return { toolCalls: [{ id: crypto.randomUUID(), name: action.name, arguments: { packet } }] };
      }
      if (message.role !== 'tool') throw new Error('Expected the role tool result');
      const { packet } = JSON.parse(text);
      if (typeof packet !== 'string') throw new Error(`${name} tool failed: ${text}`);
      const next: Packet = JSON.parse(packet);
      if (owner[next.phase] === name) return packet; // worktree -> edit, or final report
      const id = next.issue ?? next.completed.at(-1)?.id ?? 'night';
      return { content: `${id}: ${next.phase}`, handoff: {
        toAgentId: owner[next.phase], reason: `${id} (${next.phase})`, payload: { packet },
      } };
    } });
    providers.register(model);
    return agent({ id: name, name, instructions: `Perform the ${name} role only.`,
      model: model.id, handoffs, tools: [action] }).spec;
  });
  return { agents, runtime: new OmegaRuntime({ providers, tools }) };
}

function graph(run: Run, agents: ReturnType<typeof crew>['agents']) {
  const spec = (role: string) => agents.find(a => a.id === role)!;
  const steps = [inputStep(), toolStep('setup', 'setup', {
    retry: { maxAttempts: run.limits.maxRetries + 1, backoffMs: 100 },
  })];
  const edges = [workflowEdge('input', 'setup'), workflowEdge('setup', 'plan1')];
  for (let i = 1; i <= run.limits.maxIssues; i++) {
    const next = i === run.limits.maxIssues ? 'report' : `plan${i + 1}`;
    function add(phase: Phase, ...targets: string[]) {
      const id = `${phase}${i}`;
      const sameRole: Partial<Record<Phase, Phase>> = { fix: 'worktree', verify: 'canary', recheck: 'probe' };
      const previous = sameRole[phase];
      const inputFrom = id === 'plan1' ? 'nodes.setup.content' : previous ? `nodes.${previous}${i}.content` : undefined;
      steps.push(agentStep(id, spec(owner[phase]), { handoffs: 'route', ...(inputFrom && { inputFrom }) }));
      for (const target of targets) edges.push(workflowEdge(id, target));
    }
    add('plan', `baseline${i}`, 'report');
    add('baseline', `worktree${i}`, next);
    add('worktree', `fix${i}`);
    add('fix', `canary${i}`, next);
    add('canary', `verify${i}`);
    add('verify', `repair${i}`, `push${i}`, next);
    add('repair', `probe${i}`, next);
    add('probe', `recheck${i}`);
    add('recheck', `push${i}`, next);
    add('push', `gate${i}`, next);
    add('gate', `merge${i}`, next);
    add('merge', next);
  }
  steps.push(agentStep('report', spec('Reporter')), outputStep('final', { inputFrom: 'nodes.report.content' }));
  edges.push(workflowEdge('report', 'final'));
  return defineWorkflow({ id: 'night-crew', name: run.target ? 'Night Crew target' : 'Night Crew simulation', steps, edges }).workflow;
}

export async function night(dir: string, start?: Run, pauseAfter?: string, beat?: () => Promise<void>) {
  if (start) {
    mkdirSync(join(dir, 'evidence'), { recursive: true });
    if (start.target) record(dir, 'target.json', start.target);
    log(dir, 'night-limits', { limits: start.limits });
    persist(dir, start);
  }
  const { run, checkpoint } = restore(dir);
  if (checkpoint?.phase === 'finished') return 'succeeded';
  if (!start) log(dir, 'resume', { next: checkpoint?.nextNodeIds });
  // Only an IPC test parent can hold a node open. Never manufacture or rewind a checkpoint.
  let active: string | undefined;
  async function crashPoint() {
    if (!process.send || !active || process.env.NIGHT_CREW_KILL_STEP !== active) return;
    process.send({ runId: run.id, nodeId: active });
    await new Promise<void>(() => setTimeout(() => process.exit(2), 30000));
  }
  const team = crew(dir, run, crashPoint, beat);
  const workflow = graph(run, team.agents);
  // The only tool node is repeatable repository setup. Agent boundaries use workflow checkpoints.
  const runner = new AgentWorkflowRunner({ ...team, maxConcurrency: 1, journal: false,
    breakpoints: pauseAfter ? { after: [pauseAfter] } : undefined,
    async onEvent(event) {
      logStep(dir, event);
      if (event.kind === 'workflow.step.started') {
        active = event.nodeId;
        // Built-in input/output nodes have no tool body or side effects.
        if (active === 'input' || active === 'final') await crashPoint();
      }
      if (event.kind === 'workflow.checkpointed' && event.checkpoint && event.checkpoint.phase !== 'failed') {
        persist(dir, run, event.checkpoint);
      }
      if (event.kind === 'workflow.failed') log(dir, event.kind, { error: event.error });
    },
  });
  const input = { input: { runId: run.id } };
  const result = checkpoint ? await runner.resume(workflow, input, { checkpoint }) : await runner.run(workflow, input);
  if (result.status === 'failed') throw new Error(`Workflow failed: ${JSON.stringify(result.output).slice(0, 600)}`);
  return result.status;
}
