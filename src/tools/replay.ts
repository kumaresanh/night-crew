import { readFileSync } from 'node:fs';
import { inspect, isDeepStrictEqual, types } from 'node:util';
import { deserialize } from 'node:v8';

export type Probe = { key: string; before: string; after: string; observed: string[]; typed: boolean[] };
export type Replay = { compared: number; difference?: string; unknown: string[] };

function boundaries(value: unknown): unknown[] {
  if (typeof value === 'number') return [0, -0, 1, -1, 0.5, Number.MAX_SAFE_INTEGER, Number.MAX_VALUE,
    Number.NaN, Infinity, -Infinity, value - 1, value + 1, value - 0.5, value + 0.5];
  if (typeof value === 'string') return ['', ' ', ` ${value}`, `${value} `, ' é🚀雪 ', 'é𝄞', 'x'.repeat(16384)];
  if (typeof value === 'boolean') return [false, true];
  if (Array.isArray(value)) return [[]];
  if (value && typeof value === 'object') return [{}];
  return [null, undefined];
}

// Display and deduplication only. Inputs stay data, including signed zero and sparse arrays.
function literal(value: unknown): string {
  if (typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'bigint') return `${value}n`;
  if (Array.isArray(value)) return `[${value.map(literal).join(',')}${value.length ? ',' : ''}]`;
  if (value && typeof value === 'object') {
    return `{${Object.entries(value).map(([k, v]) => `[${JSON.stringify(k)}]:${literal(v)}`).join(',')}}`;
  }
  return Object.is(value, -0) ? '-0' : String(value);
}

function inputs(probe: Probe) {
  const calls = probe.observed.map(data => deserialize(Buffer.from(data, 'base64')) as unknown[]);
  const cases = new Map(calls.map(args => [literal(args), args]));
  for (const args of calls) {
    for (const [index, value] of args.entries()) {
      const values = boundaries(value);
      if (!probe.typed[index]) values.push(null, undefined, [], {});
      for (const variant of values) {
        const next = args.slice();
        next[index] = variant;
        cases.set(literal(next), next);
        if (cases.size >= 1024) return cases;
      }
    }
  }
  return cases;
}

async function evaluator(url: string) {
  const { default: candidate } = await import(url);
  return (input: unknown[]) => {
    const args = structuredClone(input);
    const seen = new Map<object, number>();
    function snapshot(value: unknown): unknown {
      if (typeof value === 'function' || typeof value === 'symbol') throw Error('opaque result');
      if (value === null || typeof value !== 'object') return value;
      if (types.isProxy(value)) throw Error('proxy');
      if (seen.has(value)) return { ref: seen.get(value) };
      seen.set(value, seen.size);
      const proto = Object.getPrototypeOf(value);
      if (proto !== Object.prototype && proto !== Array.prototype && proto !== null) throw Error('stateful result');
      const entries = Reflect.ownKeys(value).map(key => {
        const d = Object.getOwnPropertyDescriptor(value, key)!;
        if (typeof key === 'symbol' || !('value' in d)) throw Error('opaque property');
        return [key, snapshot(d.value), d.enumerable, d.writable, d.configurable];
      });
      return { type: proto === Array.prototype ? 'array' : proto === null ? 'dictionary' : 'object', entries, extensible: Object.isExtensible(value) };
    }
    let value: unknown, thrown: unknown, failed = false;
    try { value = candidate(...args); }
    catch (error) {
      failed = true;
      if (types.isNativeError(error)) {
        if (error.name === 'ReferenceError' && /is not defined/.test(error.message)) throw Error('unbound dependency');
        thrown = { type: error.constructor.name, name: error.name, message: error.message };
      } else thrown = snapshot(error);
    }
    const state = snapshot(args);
    const result = failed ? { thrown } : { returned: snapshot(value) };
    return { state, result, description: () => describe({ ...(failed ? { thrown } : { returned: value }), args }) };
  };
}

function describe(value: unknown) {
  return inspect(value, { customInspect: false, getters: false, maxStringLength: 120, maxArrayLength: 10,
    breakLength: Infinity, depth: 4 }).slice(0, 600);
}

const probes: Probe[] = JSON.parse(readFileSync(0, 'utf8'));
const report: Replay = { compared: 0, unknown: [] };
for (const probe of probes) {
  try {
    const original = await evaluator(probe.before), patched = await evaluator(probe.after);
    for (const [input, args] of inputs(probe)) {
      const a = original(args), b = patched(args);
      report.compared++;
      if (!isDeepStrictEqual(a.state, b.state) || !isDeepStrictEqual(a.result, b.result)) {
        report.difference = `behaviour changed for input ${input.slice(0, 250)}: before ${a.description()}, after ${b.description()} (${probe.key})`;
        break;
      }
    }
  } catch { report.unknown.push(probe.key); }
  if (report.difference) break;
}
process.stdout.write(JSON.stringify(report));
