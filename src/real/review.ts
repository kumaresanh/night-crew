import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { Packet, Run, Summary } from '../types.js';
import { git } from '../tools/git.js';
import { log } from '../tools/logger.js';
import { remember } from '../workflow/memory.js';
import { missingOriginal } from '../tools/proof.js';
import { pollGate, readGate, type Gate } from './cloud.js';
import type { Evidence } from './operations.js';
import { deadline, load, record, remaining } from './prepare.js';
import { integrate } from './integration.js';
import { assertPublishable } from './sentinels.js';
import { matchingReview, publishReview } from './publish.js';

export async function proveExisting(dir: string, run: Run, item: Evidence, match = matchingReview) {
  const target = run.target!;
  const failed = item.checks?.filter(c => !c.ok) ?? [];
  if (!target.cloud || item.issue.source !== 'cloud' || item.status !== 'needs-human' || !item.diff ||
      failed.length !== 1 || failed[0].name !== 'Rule rescan' || failed[0].detail !== missingOriginal) return;
  try {
    remaining(run);
    const prior = match(target.path, target.cloud, item.issue.id, target.revision, item.diff);
    if (!prior) return;
    const signal = AbortSignal.timeout(remaining(run));
    const gate = await readGate(target.cloud.projectKey, prior.branch, prior.commit, signal, item.issue);
    if (!gate) return;
    Object.assign(item, prior, { gate });
    record(dir, `evidence/${item.issue.id}-gate.json`, { ...prior, gate, issue: item.issue.id, absent: gate.status === 'gate passed' });
    if (gate.status === 'gate passed') {
      item.status = 'accepted';
      item.ruleProof = 'Cloud gate and branch issue absence';
      item.reason = 'Identical published patch verified by Cloud; local rule not reproduced';
    } else item.reason = ['gate failed', ...(gate.failures ?? [])].join('; ');
  } catch {
    log(dir, 'cloud-proof-unavailable', { issue: item.issue.id });
  }
}

type Push = ReturnType<typeof publishReview> & { until: number };
type Receipt = { commit: string; gate: Gate };

async function check(dir: string, run: Run, item: Evidence, refresh: boolean) {
  const cloud = run.target!.cloud!;
  const prefix = `evidence/${item.issue.id}`;
  const push = load<Push>(dir, `${prefix}-push.json`);
  if (push.commit !== item.commit || push.branch !== item.branch || push.remote !== cloud.remote) {
    throw new Error('Mismatched publication receipt');
  }
  const file = `${prefix}-gate.json`;
  const receipt = existsSync(join(dir, file)) ? load<Receipt>(dir, file) : undefined;
  if (receipt && receipt.commit !== push.commit) throw new Error('Mismatched gate receipt');
  let gate = receipt?.gate;
  if (!gate || (refresh && gate.status === 'gate pending')) {
    const end = refresh ? deadline(run) : Math.min(push.until, deadline(run));
    gate = await pollGate(cloud.projectKey, push.branch, push.commit, end, refresh);
    record(dir, file, { commit: push.commit, gate });
    log(dir, 'gate', { branch: push.branch, commit: push.commit, status: gate.status });
  }
  item.gate = gate;
  if (gate.status === 'gate failed') {
    item.status = 'needs-human';
    item.reason = ['gate failed', ...(gate.failures ?? [])].join('; ');
  }
}

export async function reviewStep(dir: string, run: Run, packet: Packet, publish = publishReview): Promise<Packet | Evidence> {
  const cloud = run.target!.cloud!;
  const prefix = `evidence/${packet.issue}`;
  const item = load<Evidence>(dir, `${prefix}-verified.json`);
  if (item.status !== 'accepted' || !item.commit || item.issue.id !== packet.issue || item.branch !== `night-crew/${packet.issue}`) {
    throw new Error('Missing accepted local commit');
  }
  if (packet.phase === 'gate') {
    if (item.ruleProof !== 'Cloud gate and branch issue absence') await check(dir, run, item, false);
    return item;
  }
  if (packet.phase !== 'push') throw new Error('Unexpected review phase');
  remaining(run);
  try {
    assertPublishable(item.issue.id, dir);
    if (item.ruleProof === 'Cloud gate and branch issue absence') return { ...packet, phase: 'gate' };
    const result = publish(run.target!.path, cloud, item.issue.id, item.commit);
    const file = `${prefix}-push.json`;
    if (!existsSync(join(dir, file))) record(dir, file, { ...result, until: Date.now() + (cloud.gateTimeoutMs ?? 600_000) });
    log(dir, 'push', result);
    return { ...packet, phase: 'gate' };
  } catch {
    item.status = 'needs-human';
    item.reason = 'Review branch push failed or conflicted; inspect remote before retrying';
    return item;
  }
}

export async function refreshPending(dir: string, run: Run, summaries: Summary[]) {
  let changed = false;
  for (const summary of summaries) {
    if ((summary.gate !== 'gate pending' && summary.integrationGate !== 'gate pending') || Date.now() >= deadline(run)) continue;
    const file = `evidence/${summary.id}.json`;
    const item = load<Evidence>(dir, file);
    if (summary.gate === 'gate pending') await check(dir, run, item, true);
    if (item.gate?.status === 'gate passed') await integrate(dir, run, item, git, pollGate, true);
    if (item.gate?.status === summary.gate && summary.integrationGate === item.integration?.gate?.status && item.status === summary.status) continue;
    summary.integrationGate = item.integration?.gate?.status;
    record(dir, file, item);
    Object.assign(summary, { status: item.status, reason: item.reason, gate: item.gate?.status });
    await remember(dir, summary, false);
    log(dir, 'updated-verdict', summary);
    changed = true;
  }
  return changed;
}
