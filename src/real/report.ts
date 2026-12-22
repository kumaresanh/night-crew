import { integration } from './integration.js';
import { overview } from './overview.js';
import { describeLimits } from '../config.js';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { save } from '../tools/logger.js';
import type { Check, Outcome } from '../tools/proof.js';
import type { TestSummary } from '../tools/tests.js';
import type { Packet, Run } from '../types.js';
import { formatting, type Cloud } from './target.js';
import type { Model } from './picker.js';
import type { Queue } from './queue.js';
import type { Attempt } from './tirion.js';
import type { Evidence } from './operations.js';
import { baselineEvidence, load, record, type Plan } from './prepare.js';

function escape(text: string) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}
const count = (t?: TestSummary) => t ? `${t.passed} passed / ${t.failed.length} failed / ${t.pending?.length ?? 0} pending` : 'not run';

export function describeAttempt(a: Attempt) {
  const label = a.billing === 'subscription' ? 'local estimate, covered by subscription' : 'local estimate';
  const rows = [`Tirion: ${a.reason}; ${a.model ?? 'unknown model'}; ${a.requests ?? '?'} steps; ${a.elapsedMs} ms wall`];
  for (const [name, usage] of [['Session', a.sessionUsage], ['Turn', a.turn]] as const) {
    if (!usage) continue;
    const tokens = `${usage.inputTokens ?? '?'} input, ${usage.outputTokens ?? '?'} output, ${usage.cachedInputTokens ?? '?'} cached input`;
    const usd = usage.estimatedMicros === undefined ? 'cost unavailable' : `$${(usage.estimatedMicros / 1e6).toFixed(6)} (${label})`;
    rows.push(`${name}: ${tokens} tokens; ${usd}`);
  }
  if (!a.sessionUsage && !a.turn) rows.push(a.costUSD === undefined ? 'cost unavailable' : '$' + a.costUSD);
  return rows.join('\n');
}

function verdict(item?: Evidence) {
  if (!item) return 'not attempted';
  return item.gate ? `${item.status} · ${item.gate.status}` : item.status;
}

const gatePolicy = 'SonarQube Cloud gates every fix through a pull request inside our fork; Night Crew merges only into night-crew/integration after the PR gate is OK at the exact commit; it never merges the PR itself or touches upstream.';

function card(item: Evidence, before?: TestSummary) {
  const checks = item.checks?.map(check => `${check.ok ? 'PASS' : 'FAIL'} ${check.name}: ${check.detail}`) ?? [];
  const attempts = item.attempts?.map(describeAttempt);
  const { issue, after } = item;
  const changed = item.checks?.find(c => c.name === 'Diff budget')?.raw;
  return [`Issue source: ${issue.source} · ${issue.id}`, issue.message, item.reason,
    `Rule proof: ${item.ruleProof ?? 'not proven'}`, `Tests: ${count(before)} → ${count(after)}`,
    `Changed lines: ${changed ? JSON.stringify(changed) : 'not checked'} (removed: baseline; added: post-fix)`,
    ...checks, ...(attempts ?? ['Tirion: not run']), `Branch: ${item.branch ?? 'none'} ${item.commit ?? ''}`.trimEnd(),
    `Gate: ${item.gate?.status ?? 'gate not checked'}${item.gate?.pullRequest ? ` · PR #${item.gate.pullRequest}` : item.gate?.path === 'branch' ? ' · branch' : ''}`,
    ...(item.integration?.merge ? [`Integration: ${item.integration.merge} · ${item.integration.gate?.status ?? 'push unconfirmed'} · revert ${item.integration.revert ?? 'none'}`] : []),
    '', item.diff || 'No diff recorded'].join('\n');
}

type Card = { title: string; text: string; links?: [string, string][] };
function reviewLinks(item?: Evidence, cloud?: Cloud): [string, string][] {
  if (!cloud || !item?.branch || !item.gate) return [];
  const query = new URLSearchParams({ id: cloud.projectKey });
  if (item.gate.pullRequest) query.set('pullRequest', String(item.gate.pullRequest));
  else query.set('branch', item.branch);
  const fork = cloud.remote.slice(0, -4);
  const links: [string, string][] = [['GitHub', `${fork}/tree/${item.branch}`],
    ['SonarQube Cloud', `https://sonarcloud.io/summary/new_code?${query}`]];
  if (item.gate.pullRequest) links.push([`Review PR #${item.gate.pullRequest}`, `${fork}/pull/${item.gate.pullRequest}`]);
  if (item.integration?.pushed) {
    const number = item.integration.pullRequest;
    query.delete('branch');
    query.delete('pullRequest');
    if (number) {
      query.set('pullRequest', String(number));
      links.push([`Integration PR #${number}`, `${fork}/pull/${number}`]);
    } else query.set('branch', integration);
    links.push(['Integration branch', `${fork}/tree/${integration}`], ['Integration commit', `${fork}/commit/${item.integration.merge}`],
      ['Integration gate', `https://sonarcloud.io/summary/new_code?${query}`]);
  }
  return links;
}

function page(title: string, summary: string, cards: Card[]) {
  const articles = cards.map(c => {
    const links = c.links?.map(([name, url]) => `<a href="${escape(url)}">${name}</a>`).join(' · ');
    return `<article><h2>${escape(c.title)}</h2>${links ?? ''}<pre>${escape(c.text)}</pre></article>`;
  });
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>${escape(title)}</title><style>body{background:#f4f6fa;color:#142737;font:16px/1.5 system-ui;max-width:68rem;margin:auto;padding:3vw}
header,article{padding:1.3rem 2rem;border-radius:12px;margin:1rem 0;background:white}header{background:#143649;color:white}
h1,h2{margin:0;font-size:1.2rem;overflow-wrap:anywhere}h1{font-size:1.8rem}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.6 monospace}
header pre{font:inherit}article{border-left:5px solid #387b83}</style><header><h1>${escape(title)}</h1><pre>${escape(summary)}</pre></header>
${articles.join('\n')}</html>\n`;
}

const sourceLabel = (plan: Plan) => plan.source === 'local' ? 'Local SonarJS (local)' : plan.source;

function pickerLine(dir: string) {
  if (!existsSync(join(dir, 'picker.json'))) return 'Picker: no fitted evidence available';
  const { trials, accepted, features } = load<Model>(dir, 'picker.json');
  const top = features.slice(0, 4).map(f => `${f.name} ${f.adjustment.toFixed(3)} (n=${f.trials})`);
  return `Picker: ${accepted}/${trials} past proven accepts · top log-odds adjustments: ${top.join(', ') || 'none'}`;
}

function priorCounts(rows: Iterable<Plan['decisions'][number]>) {
  const all = [...rows];
  const fixed = all.filter(d => d.prior?.status === 'already-fixed').length;
  return `Already-fixed ${fixed} · Branch needs-human ${all.length - fixed}`;
}

export function morning(dir: string, run: Run, p: Packet, plan: Plan) {
  const items = p.completed.map(s => load<Evidence>(dir, `evidence/${s.id}.json`));
  const before = existsSync(join(dir, 'baseline.json')) ? baselineEvidence(dir) : undefined;
  const checks = existsSync(join(dir, 'baseline-checks.json')) ? load<Check[]>(dir, 'baseline-checks.json') : [];
  const stopped = p.stop ?? items.find(i => i.reason === 'model limit reached')?.reason;
  const prior = plan.decisions.filter(d => d.prior);
  const title = `Night Crew · real target · ${sourceLabel(plan)}`;
  const summary = [overview(dir, p.completed, [
    ...prior.filter(row => row.prior?.status === 'needs-human').map(row => row.reason),
    ...(stopped ? [stopped] : []),
  ], false, priorCounts(prior.values())), '',
    pickerLine(dir),
    describeLimits(run.limits),
    `Model limit: ${stopped?.includes('model limit') ? 'reached' : 'not reported'} · ${stopped ?? 'Queue complete'}`,
    `${plan.decisions.length} findings · ${plan.decisions.filter(d => d.chosen).length} selected · ${count(before)}`,
    ...(plan.flaky?.length ? [`Warning: flaky baseline tests: ${plan.flaky.join(', ')}`] : []),
    ...checks.map(c => `Baseline ${c.name}: ${c.ok ? 'PASS' : c.detail}`),
    'Real Tirion only; no simulated fixes.', ...(run.target?.cloud ? [gatePolicy] : []),
    `${run.id} · ${p.base} · ${run.started} → ${new Date().toISOString()}`].join('\n');
  const cards: Card[] = plan.decisions.filter(d => d.chosen).map(({ issue }) => {
    const item = items.find(i => i.issue.id === issue.id);
    const label = `${issue.id} · ${issue.rule} · ${issue.file}:${issue.line} · ${verdict(item)}`;
    const text = card(item ?? { issue, reason: stopped ?? 'Not reached', status: 'needs-human' }, before);
    return { title: label, text, links: reviewLinks(item, run.target?.cloud) };
  });
  for (const row of prior) cards.push({ title: `${row.issue.id} · ${row.issue.file}`, text: row.reason });
  record(dir, 'summary.json', { completed: p.completed, stop: stopped });
  writeReport(dir, title, summary, cards, '[All selection decisions](plan.json)');
}

function writeReport(dir: string, title: string, summary: string, cards: Card[], links: string) {
  const fence = (text: string) => `\n\`\`\`text\n${text.replaceAll('```', '` ` `')}\n\`\`\`\n`;
  save(join(dir, 'morning-report.md'), [`# ${title}`, fence(summary), links,
    ...cards.map(c => `## ${escape(c.title)}\n${c.links?.map(([name, url]) => `[${name}](${url})`).join(' · ') ?? ''}${fence(c.text)}`), ''].join('\n\n'));
  save(join(dir, 'morning-report.html'), page(title, summary, cards));
  console.log(summary);
}

export function queueReport(dir: string, queue: Queue, stop: string) {
  const batches = queue.rounds.flatMap(round => round.batches);
  const items = batches.flatMap(batch => batch.completed ?? []);
  const cards = [], notes = [], links = [], warnings: string[] = [];
  const prior = new Map<string, Plan['decisions'][number]>();
  for (const batch of batches) {
    const path = join(dir, 'batches', batch.id);
    if (!existsSync(join(path, 'plan.json'))) continue;
    const plan = load<Plan>(path, 'plan.json');
    for (const row of plan.decisions) {
      if (row.prior && !batches.some(b => b.name === batch.name && b.completed?.some(s => s.id === row.issue.id))) {
        prior.set(`${batch.name} · ${row.issue.id}`, row);
      }
    }
    if (batch.stop ?? plan.stop) warnings.push(`${batch.name}: ${batch.stop ?? plan.stop}`);
    if (plan.flaky?.length) notes.push(`${batch.name} · warning: flaky baseline tests: ${plan.flaky.join(', ')}`);
    notes.push(`${batch.name} · ${sourceLabel(plan)} · ${batch.completed?.length ?? 0} attempted · ${batch.stop ?? plan.stop ?? batch.revision}`);
    links.push(`[${batch.name}: plan](batches/${batch.id}/plan.json)`);
    for (const item of batch.completed ?? []) {
      const proof = load<Evidence>(path, `evidence/${item.id}.json`);
      const { rule, file, line } = proof.issue;
      const title = `${batch.name} · ${item.id} · ${rule} · ${file}:${line} · ${verdict(proof)}`;
      const cloud = queue.targets.find(t => t.name === batch.name)?.target.cloud;
      cards.push({ title, text: card(proof, baselineEvidence(path)), style: formatting(rule), links: reviewLinks(proof, cloud) });
    }
  }
  for (const row of prior.values()) if (row.prior?.status === 'needs-human') warnings.push(row.reason);
  const summary = [overview(dir, items, warnings, false, priorCounts(prior.values())), '',
    pickerLine(dir),
    describeLimits(queue.limits),
    ...(queue.targets.some(t => t.target.cloud) ? [gatePolicy] : []),
    `Model limit: ${stop.includes('model limit') ? 'reached' : 'not reported'} · ${stop}`,
    `${queue.id} · ${queue.started} → ${new Date().toISOString()}`, ...notes].join('\n');
  for (const [key, row] of prior) cards.push({ title: `${key} · ${row.issue.file}`, text: row.reason, style: formatting(row.issue.rule) });
  cards.sort((a, b) => Number(a.style) - Number(b.style));
  writeReport(dir, 'Night Crew · real target queue', summary, cards, links.join(' · '));
}

export function simulatedPage(dir: string, p: Packet, summary: string) {
  const cards = p.completed.map(s => {
    const item = load<Outcome & { before?: TestSummary; title: string }>(dir, `evidence/${s.id}.json`);
    return { title: `${s.id} · ${item.title} · ${s.status}`, text: [s.reason, s.branch,
      `Tests: ${count(item.before)} → ${count(item.after)}`, ...item.checks?.map(c => `${c.name}: ${c.detail}`) ?? [], item.diff].join('\n') };
  });
  save(join(dir, 'morning-report.html'), page('Night Crew · simulation', summary, cards));
}
