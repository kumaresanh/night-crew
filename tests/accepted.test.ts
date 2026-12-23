import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { basename, join } from 'node:path';
import test from 'node:test';
import { accepted } from '../src/checks/accepted.js';
import { loadTarget } from '../src/real/target.js';

test('reconstructs committed acceptances, not attempts, prior branches or duplicate reports', () => {
  const targets = ['css-tree', 'decimal', 'fast-xml-parser'].map(loadTarget);
  const absent = targets.filter(t => !existsSync(join(t.path, '.git')));
  if (absent.length) {
    // Fresh clones have the evidence but not the ignored, separately pinned upstream repositories.
    assert.throws(accepted, (error: Error) => {
      assert.match(error.message, /^Missing \d+ accepted patches:/);
      for (const target of absent) assert.ok(error.message.includes(target.revision));
      return true;
    });
    return;
  }
  const fixes = accepted();
  checkProvenance(fixes);
  checkTargets(fixes);
});

function checkProvenance(fixes: ReturnType<typeof accepted>) {
  const sources = fixes.flatMap(f => f.sources);
  assert.ok(sources.length >= 32, `expected at least the 32 reviewed sources, got ${sources.length}`);
  assert.equal(new Set(sources).size, sources.length);
  assert.ok(fixes.length >= 11, `expected at least the 11 reviewed fixes, got ${fixes.length}`);
  const active = fixes.find(f => f.file === 'active.ts')!;
  assert.ok(active.sources.length >= 9);
  assert.ok(active.sources.every(s => s.endsWith('/evidence/NC-001.json')));
  assert.equal(active.after, active.before.replace(' === true ? true : false', ' === true'));
  const greet = fixes.find(f => f.file === 'greeting.ts')!;
  assert.ok(greet.sources.filter(s => s.endsWith('/smoke.json')).length >= 5);
  assert.ok(greet.sources.filter(s => s.endsWith('/evidence/NC-003.json')).length >= 9);
  assert.equal(greet.after, greet.before.replace('let greeting', 'const greeting'));
  assert.ok(!fixes.some(f => f.file === 'admission.ts'));
}

function checkTargets(fixes: ReturnType<typeof accepted>) {
  const counts: Record<string, number> = {};
  for (const { issue, target, file, before, after, sources } of fixes) {
    assert.notEqual(before, after);
    const finalLF = !['src/validator.js', 'src/xmlparser/OptionsBuilder.js', 'src/xmlparser/OrderedObjParser.js'].includes(file);
    assert.equal(before.endsWith('\n'), finalLF, file);
    assert.equal(after.endsWith('\n'), finalLF, file);
    if (!target) continue;
    assert.equal(issue?.file, file);
    assert.ok(issue?.source === 'local' || issue?.source === 'cloud', `unexpected source ${issue?.source}`);
    // A rerun of the same issue on a later night may accept the identical patch again.
    assert.ok(sources.length >= 1);
    assert.ok(sources.every(s => s.endsWith(`/morning-report.md#${issue?.id}`)), file);
    const name = basename(target.path);
    const configured = loadTarget(name === 'decimal.js' ? 'decimal' : name);
    assert.deepEqual({ ...target, revision: configured.revision }, configured);
    assert.match(target.revision, /^[0-9a-f]{40}$/);
    counts[name] = (counts[name] ?? 0) + 1;
  }
  // Reviewed live evidence at the time of writing; later nights only add to it.
  for (const [name, least] of Object.entries({ 'css-tree': 6, 'decimal.js': 1, 'fast-xml-parser': 2 })) {
    assert.ok((counts[name] ?? 0) >= least, `${name}: expected at least ${least}, got ${counts[name] ?? 0}`);
  }
  const syntax = fixes.find(f => f.file === 'lib/parser/SyntaxError.js')!;
  const first = syntax.before.replace('const error = Object.assign', 'return Object.assign');
  assert.equal(syntax.after, first.replace('\n    return error;\n', ''));
}
