import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

// Offline transport fixture: no provider or Tirion binary involved.
const argv = process.argv.slice(2);
const value = (flag: string) => argv[argv.indexOf(flag) + 1];
const result = value('--result-file');
assert.equal(value('--session-storage-dir'), join(dirname(result), 'tirion-sessions'));
assert.ok(argv.includes('--no-memory-auto-save'));
assert.equal(process.env.GIT_ALLOW_PROTOCOL, 'file');
assert.equal(process.env.GIT_CONFIG_KEY_0, 'credential.helper');
assert.equal(process.env.SONAR_TOKEN, undefined);
assert.equal(value('--max-model-requests'), '25');
for (const dir of ['.tirion', '.agents']) mkdirSync(dir);
writeFileSync('greeting.ts', readFileSync('greeting.ts', 'utf8').replace('let greeting', 'const greeting'));
writeFileSync(result, JSON.stringify({ outcome: { status: 'completed' }, exit_code: 0, model_steps: 0 }));
