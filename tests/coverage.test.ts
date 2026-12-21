import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { coveredLines, uncoveredLines } from '../src/tools/coverage.js';

const { syntax, names } = JSON.parse(readFileSync('tests/fixtures/css-tree-v8.json', 'utf8'));
function replay(text: string, first: number, rows: number[][], changed: number[], blank?: number) {
  const ranges = rows.map(([startOffset, endOffset, count]) => ({ startOffset, endOffset, count }));
  const prefix = '\n'.repeat(first - 1).padStart(ranges[0].startOffset - text.indexOf('function'));
  const source = prefix + text;
  assert.equal(source.length, ranges[0].endOffset);
  const hits = coveredLines(source, ranges);
  if (blank) assert.deepEqual(changed.filter(line => !hits.includes(line)), [blank]);
  assert.deepEqual(uncoveredLines('file.js', source, changed, hits), []);
  const startOffset = source.indexOf(source.includes('return error;') ? 'return error;' : 'return ');
  const missed = coveredLines(source, [...ranges, { startOffset, endOffset: startOffset + 6, count: 0 }]);
  assert.ok(uncoveredLines('file.js', source, changed, missed).length);
}

test('CSS Tree S1488 deletion of blank line 68 does not hide a missed return', () => {
  replay(syntax.text, 52, syntax.before, [53, 68, 69], 68);
  replay(syntax.text.replace('const error =', 'return').replace('\n\n    return error;', ''), 52, syntax.after, [53]);
});

test('CSS Tree S1066 blank line 26 on both sides of the merged condition', () => {
  replay(names.text, 16, names.before, [20, 22, 23, 24, 25, 26, 27, 28, 29], 26);
  const after = names.text.replace('3) {', '3 &&').replace('if (str.char', 'str.char')
    .replace(/\n            /g, '\n        ').replace('\n        }\n        }', '\n        }');
  replay(after, 16, names.after, [20, 22, 23, 24, 25, 26, 27, 28], 26);
});

test('ignore only trivia and delimiters, not code after comments or inside template literals', () => {
  const text = '/*\n comment\n */ call(\n // test\n );\n{\n x++;\n}\nconst s = `\n// value\n`;';
  assert.deepEqual(uncoveredLines('a.ts', text, text.split('\n').map((_, i) => i + 1)), [3, 7, 9, 10, 11]);
});
