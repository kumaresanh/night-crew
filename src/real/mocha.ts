import { globSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { compareNames } from '../tools/order.js';

// Use the project's installed Mocha and setup, not a second copy or its yargs CLI wrapper.
const [pattern, setup] = process.argv.slice(2);
const Mocha = createRequire(resolve('package.json'))('mocha');
if (setup) await import(pathToFileURL(resolve(setup)).href);
type Runner = { on(event: string, callback: (test: { fullTitle(): string }, error?: Error) => void): void };
class Reporter {
  constructor(runner: Runner) {
    const specs: { name: string; status: string; error?: string }[] = [];
    for (const [event, status] of [['pass', 'passed'], ['pending', 'pending'], ['fail', 'failed']]) {
      runner.on(event, (test, error) => specs.push({ name: test.fullTitle(), status, error: error?.message }));
    }
    runner.on('end', () => console.log('NIGHT_MOCHA ' + JSON.stringify({ specs, status: 'finished' })));
  }
}
const suite = new Mocha({ reporter: Reporter });
for (const file of globSync(pattern).sort(compareNames)) suite.addFile(resolve(file));
await suite.loadFilesAsync();
suite.run((failures: number) => { process.exitCode = failures ? 1 : 0; });
