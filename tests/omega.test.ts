import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import test from 'node:test';
import {
  AgentWorkflowRunner, CommandSubagentRunner, FileSubagentSessionStore, LocalSandbox,
  OmegaRuntime, ProviderRegistry, SubagentSupervisor, agentStep, createShellSubagentProfile,
  defineWorkflow,
} from '@future-agi/omega-core';
import { scriptedModel } from '@future-agi/omega-core/testing';
import { agent } from '@future-agi/omega-sdk';

test('Omega 1.9.0 routes a handoff and resumes it from disk', async t => {
  const dir = mkdtempSync(resolve('omega-check-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const file = join(dir, 'saved.json');
  const planner = agent({ name: 'Planner', instructions: 'Select', model: 'plan', handoffs: ['verify'] });
  const verifier = agent({ id: 'verify', name: 'Verifier', instructions: 'Check', model: 'check' });
  const model = scriptedModel({ id: 'plan', turns: [{
    handoff: { toAgentId: 'verify', reason: 'baseline', payload: { issue: 'NC-001' } },
  }] });
  const create = () => {
    const check = scriptedModel({ id: 'check', turns: [r => String(r.messages.at(-1)?.content)] });
    const providers = new ProviderRegistry().register(model).register(check);
    return new AgentWorkflowRunner({ runtime: new OmegaRuntime({ providers }),
      agents: [planner.spec, verifier.spec], onEvent(event) {
        if (event.checkpoint?.nextNodeIds.includes('baseline')) {
          writeFileSync(file, JSON.stringify(event.checkpoint));
        }
      } });
  };
  const { workflow } = defineWorkflow({ id: 'probe', name: 'probe', steps: [
    agentStep('plan', planner, { handoffs: 'route' }), agentStep('baseline', verifier),
  ] });
  const input = { input: 'pick' };
  const first = await create().run(workflow, input);
  assert.equal(first.status, 'succeeded', JSON.stringify(first.steps));
  const checkpoint = JSON.parse(readFileSync(file, 'utf8'));
  const resumed = await create().resume(workflow, input, { checkpoint });
  assert.equal(resumed.status, 'succeeded');
  assert.match(JSON.stringify(resumed.output), /NC-001/);
  assert.equal(model.requests.length, 1);
});

test('Omega supervises Node in a directory with spaces and persists the session', async t => {
  process.env.OMEGA_STORE_ENCRYPTION = 'off'; // public, simulated session only
  const root = mkdtempSync(resolve('omega probe '));
  t.after(() => rmSync(root, { recursive: true }));
  const file = join(root, 'sessions.json');
  const supervisor = new SubagentSupervisor({
    runner: new CommandSubagentRunner(), store: new FileSubagentSessionStore(file),
  });
  t.after(() => supervisor.dispose());
  const session = await supervisor.start({ task: 'probe',
    sandbox: new LocalSandbox({ mode: 'local', root, inheritEnv: false }),
    profile: createShellSubagentProfile({ id: 'probe', name: 'Probe', command: process.execPath,
      args: ['--version'], timeoutMs: 10000 }),
  });
  const done = await supervisor.wait(session.id);
  assert.equal(done.result?.stdout.trim(), process.version);
  assert.equal((await new FileSubagentSessionStore(file).list())[0].status, 'succeeded');
});
