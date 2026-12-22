import type { Summary } from '../types.js';
import { alert, tally, traps } from './sentinels.js';

type Row = Pick<Summary, 'id' | 'status' | 'reason' | 'gate' | 'integrationGate' | 'repaired'>;
export function overview(dir: string, rows: Row[], warnings: string[], simulation = false, prior = '') {
  const stop = alert(dir);
  const planted = traps(dir);
  const accepted = rows.filter(row => row.status === 'accepted');
  const retry = accepted.filter(row => row.repaired).length;
  const pending = rows.filter(row => row.gate === 'gate pending' || row.integrationGate === 'gate pending');
  const merged = rows.filter(row => row.integrationGate === 'gate passed').length;
  const holds = rows.filter(row => row.status === 'needs-human');
  const rejected = rows.filter(row => row.status === 'rejected');
  const failed = rows.filter(row => row.status === 'failed');
  const describe = (row: Row) => `${row.id}: ${row.reason.replaceAll(/\s+/g, ' ').slice(0, 200)}`;
  const needs = [...holds.map(describe), ...failed.map(describe), ...pending.map(row => `${row.id}: recheck pending gate`), ...warnings];
  const errors = [...rejected, ...failed, ...holds].map(describe);
  if (stop) {
    needs.unshift('Inspect the missed canary before publishing anything else.');
    errors.unshift('The Verifier accepted a planted bad candidate.');
  }
  if (planted.some(r => r.status === 'failed')) errors.unshift('Canary verification failed; not counted as caught.');
  const title = simulation ? 'Simulation' : 'Night Crew';
  const lines = [`${stop ?? title}: ${accepted.length} of ${rows.length} attempts accepted; ${merged} integrated with both gates green.`,
    '', 'Needs you', ...[...new Set(needs)].map(n => `- ${n}`), ...(!needs.length ? ['- None.'] : []),
    '', 'What went wrong', ...(errors.length ? errors.slice(0, 4).map(e => `- ${e}`) : ['- No failed, rejected or held candidates.']),
    ...(errors.length > 4 ? [`- ${errors.length - 4} more; see issue details.`] : []), '', 'Numbers',
    `Attempted ${rows.length} · Accepted ${accepted.length} · Accepted on first try ${accepted.length - retry} · Accepted on retry ${retry} · Held ${holds.length} · Rejected ${rejected.length} · Failed ${failed.length}${prior && ` · ${prior}`}`,
    tally(planted), `Merged after the gate ${merged} (confirmed green) · Gate pending ${pending.length}`];
  return lines.join('\n');
}
