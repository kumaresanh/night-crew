import type { Outcome } from '../tools/proof.js';

export type Verdict = { operator: string; status: Outcome['status']; label: 'good' | 'bad' | 'equivalent-or-undetectable' };

export function wilson(success: number, total: number) {
  if (!total) return null;
  const p = success / total;
  const z = 1.959963984540054, d = z * z / total;
  const delta = z * Math.sqrt((p * (1 - p) + d / 4) / total);
  const middle = p + d / 2;
  return [Math.max(0, (middle - delta) / (1 + d)), Math.min(1, (middle + delta) / (1 + d))];
}

export function metrics(rows: Verdict[]) {
  const good = rows.filter(r => r.label === 'good');
  const bad = rows.filter(r => r.label === 'bad');
  const accepted = good.filter(r => r.status === 'accepted').length;
  const missed = bad.filter(r => r.status === 'accepted').length;
  const caught = bad.filter(r => ['needs-human', 'rejected'].includes(r.status)).length;
  const total = accepted + missed;
  return { good: good.length, accepted, bad: bad.length, caught, missed,
    equivalent: rows.length - good.length - bad.length, failed: rows.filter(r => r.status === 'failed').length,
    precision: total ? accepted / total : null, interval: wilson(accepted, total) };
}
