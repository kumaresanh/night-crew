import { existsSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { log } from '../tools/logger.js';
import { load, record } from './prepare.js';
import type { Outcome } from '../tools/proof.js';

type Trap = { id: string; status: Outcome['status']; reason: string };
export const nightRoot = (dir: string) => basename(dirname(dir)) === 'batches' ? dirname(dirname(dir)) : dir;
export function traps(dir: string) {
  const root = nightRoot(dir);
  return existsSync(join(root, 'canaries.json')) ? load<Trap[]>(root, 'canaries.json') : [];
}
export function tally(rows: Trap[]) {
  const caught = rows.filter(row => row.status === 'needs-human' || row.status === 'rejected').length;
  const accepted = rows.filter(row => row.status === 'accepted').length;
  const failed = rows.length - caught - accepted;
  return `Canaries: ${rows.length} planted, ${caught} caught (rejected or held), ${accepted} accepted${failed ? `, ${failed} failed` : ''}`;
}
export function register(dir: string, trap: Trap) {
  const root = nightRoot(dir);
  const rows = traps(dir);
  if (rows.some(row => row.id === trap.id) || rows.length >= 40) return;
  rows.push(trap);
  record(root, 'canaries.json', rows);
  log(root, 'canary', { ...trap, summary: tally(rows) });
}
export function alert(dir: string) {
  if (traps(dir).some(row => row.status === 'accepted')) return 'RED ALERT: canary accepted — publishing stopped';
}
export function assertPublishable(id: string, dir?: string) {
  if (/^(?:canary(?:-|$)|integration$)/i.test(id)) throw new Error('Reserved or canary id cannot be published');
  const stop = dir && alert(dir);
  if (stop) throw new Error(stop);
}
