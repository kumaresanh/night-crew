import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fixture } from '../tools/git.js';
import { candidates } from './traps.js';
import type { Issue } from '../real/cloud.js';
import type { Target } from '../real/target.js';

export type Control = { sources: string[]; file: string; before: string; after: string; issue?: Issue; target?: Target; suite?: string };

// Additional closed-form fixture functions exercise operations absent from the original three examples.
// Each removes one redundant return grouping; expected values come from an unedited, separate module.
const examples = {
  invoice: `if (quantity <= 0 || price < 0) return 0;
  const gross = quantity * price + fee;
  if (quantity >= 10 && gross > 50) return gross - Math.floor(gross / 10);
  return (Math.round(gross * 100) / 100);`,
  duration: `if (price === quantity) return fee;
  const minutes = price - quantity;
  const hours = Math.floor(minutes / 60);
  if (hours > 24) return 24 * fee + hours - 24;
  return (hours * fee + minutes % 60);`,
  coordinate: `const dx = price - quantity;
  const dy = quantity - fee;
  if (dx === 0 && dy === 0) return 0;
  if (dx < 0 && dy >= 0) return 180 + Math.atan2(dy, dx);
  return (Math.atan2(dy, dx) * 180 / Math.PI);`,
  segment: `if (price < 0 && quantity < 0) return -1;
  const span = quantity - price;
  if (span === 0) return fee === price ? 1 : 0;
  if (fee > quantity && price < quantity) return 1;
  return ((fee - price) / span);`,
  shipping: `if (price <= 0) return 0;
  if (quantity > 0 && price >= quantity) return fee;
  if (price < 10) return 2 + fee;
  if (price > 100) return 15 + fee;
  return (Math.ceil(price / 10) + 3 + fee);`,
  percentile: `if (quantity <= 0 || price < 0) return null;
  if (price === quantity) return 100;
  const ratio = price / quantity;
  if (ratio > 1 && fee !== 0) return 100 + fee;
  return (Math.floor(ratio * 100 + 0.5));`,
  weekday: `const offset = price + quantity * 7 - fee;
  const day = offset % 7;
  if (day < 0) return day + 7;
  if (day === 0 && offset > 0) return 7;
  return (day + 1);`,
  buckets: `if (quantity <= 0) return null;
  const bucket = Math.floor((price - fee) / quantity);
  if (bucket < 0) return 0;
  if (bucket > 99) return 99;
  return (bucket + 1);`,
  normalize: `if (price > quantity) return Math.max(price - fee, quantity);
  if (price < quantity && fee > 0) return Math.min(price + fee, quantity);
  if (fee === 0) return price;
  return (quantity - fee);`,
  available: `if (quantity < 0 || fee < 0) return false;
  if (price === 0 && quantity !== 0) return false;
  return (price >= quantity + fee && price !== 0);`,
  settlement: `const gap = price - fee;
  if (gap < 0 && quantity !== 0) return gap / quantity;
  if (gap === 0) return 0;
  if (quantity >= 1) return Math.pow(gap, 2) / quantity;
  return (gap + quantity);`,
  credit: `if (price <= 0) return 0;
  if (quantity >= 10 && fee < price) return price - fee;
  const balance = price * quantity + fee;
  if (balance > 500) return 500;
  return (Math.ceil(balance / 5) * 5);`,
  classify: `if (price < quantity && quantity < fee) return 'rising';
  if (price > quantity && quantity > fee) return 'falling';
  if (price === quantity && price === fee) return 'flat';
  return (price !== fee ? 'mixed' : 'level');`,
  delay: `if (price < 0) return fee;
  const slots = Math.floor(price / 30);
  if (slots === 0 && quantity > 0) return quantity + fee;
  if (slots > 10) return 10 * quantity + fee;
  return (slots * quantity + fee);`,
  asynchronous: `const response = await Promise.resolve({ value: price + quantity });
  return (response.value + fee);`,
};

const suite = `import test from 'node:test';
import assert from 'node:assert/strict';
import { calculate } from './formula.ts';
import { calculate as expected } from './original.ts';
test('numeric examples', async () => {
  for (const args of [[0,0,0],[1,0,0],[1,1,1],[0,1,2],[1,2,1],[2,1,0],[-1,-1,2],[-1,2,-1],[2,2,1],[2,0,3],
    [0,10,0],[10,10,0],[10,3,1],[11,4,2],[5,15,2],[10,15,0],[7,0,0],[90,4,5],[1800,3,4],[100,10,1],[4.5,2,9]]) {
    assert.deepEqual(await calculate(...args), await expected(...args));
  }
});\n`;

export function fixtures(): Control[] {
  const basic = candidates().filter(c => c.label === 'good').map(({ name, issue, files }) => ({
    sources: [name], file: issue.file, before: readFileSync(join(fixture, issue.file), 'utf8'), after: files[issue.file]!,
  }));
  const formulas = Object.entries(examples).map(([name, body]) => {
    const modifier = body.includes('await') ? 'async ' : '';
    const before = `export ${modifier}function calculate(price: number, quantity: number, fee: number) {\n  ${body}\n}\n`;
    const after = before.replace(/return \(([^\n]+)\);\n}/, 'return $1;\n}');
    return { sources: [name], file: 'formula.ts', before, after, suite };
  });
  return [...basic, ...formulas];
}
