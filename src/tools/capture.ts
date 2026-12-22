import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { types } from 'node:util';
import { serialize } from 'node:v8';
import { instrument } from './functions.js';

// Loaded only in the baseline test processes. Avoid invoking getters or retaining live arguments.
const dir = process.env.NIGHT_CAPTURE!;
const files = new Set<string>(JSON.parse(readFileSync(join(dir, 'files'), 'utf8')));
const hook = `night-${crypto.randomUUID()}`;
const samples = new Map<string, Set<string>>();
const fields = new Map<string, boolean>();
let bytes = 0;
function plain(value: unknown, seen: Set<object>): boolean {
  if (typeof value === 'symbol' || typeof value === 'function') return false;
  if (!value || typeof value !== 'object') return true;
  if (types.isProxy(value) || seen.has(value) || seen.size > 100 || !Object.isExtensible(value)) return false;
  seen.add(value);
  const array = Array.isArray(value);
  if (Object.getPrototypeOf(value) !== (array ? Array.prototype : Object.prototype)) return false;
  return Reflect.ownKeys(value).every(k => {
    if (array && k === 'length') return true;
    const d = Object.getOwnPropertyDescriptor(value, k)!;
    return typeof k === 'string' && !!d.enumerable && !!d.writable && !!d.configurable && plain(d.value, seen);
  });
}
Object.defineProperty(globalThis, hook, { value(pair: string[], args: ArrayLike<unknown>, field?: string) {
  const key = JSON.stringify(pair);
  if (field !== undefined) {
    const descriptor = args && !types.isProxy(args) && Object.getOwnPropertyDescriptor(args, field);
    fields.set(key, fields.get(key) !== false && !!descriptor && typeof descriptor.value === 'number');
    return;
  }
  const values = samples.get(key) ?? new Set<string>();
  if (values.size >= 24 || bytes >= 2_000_000) return;
  try {
    const input = Array.from(args);
    if (!plain(input, new Set())) return;
    const value = serialize(input).toString('base64');
    if (value.length > 32768 || values.has(value)) return;
    bytes += value.length;
    values.add(value);
    samples.set(key, values);
  } catch { /* Unrepresentable arguments are not evidence. */ }
} });
process.once('exit', () => {
  if (fields.size) writeFileSync(join(dir, `${crypto.randomUUID()}.fields`), JSON.stringify([...fields]));
  const data = Array.from(samples, ([key, values]) => [key, [...values]]);
  writeFileSync(join(dir, `${crypto.randomUUID()}.calls`), JSON.stringify(data));
});
registerHooks({ load(url, context, next) {
  const loaded = next(url, context);
  if (!url.startsWith('file:')) return loaded;
  const path = fileURLToPath(url);
  const file = relative(process.cwd(), path).replaceAll('\\', '/');
  if (!files.has(file)) return loaded;
  const source = loaded.source ?? readFileSync(path);
  const text = typeof source === 'string' ? source : new TextDecoder().decode(source);
  const typesPath = path.replace(/\.js$/, '.d.ts');
  const declaration = typesPath !== path && existsSync(typesPath) ? readFileSync(typesPath, 'utf8') : '';
  return { ...loaded, source: instrument(file, text, hook, declaration) };
} });
