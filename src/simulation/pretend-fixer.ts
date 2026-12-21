import { lstatSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { issueById } from './issues.js';

const edits = {
  'NC-001': ['enabled === true ? true : false', 'enabled === true'],
  'NC-002': ['(age >= 18)', 'age > 18'], // Deliberate regression in the simulation.
  'NC-003': ['let greeting', 'const greeting'],
};

const issue = issueById(readFileSync(0, 'utf8').trim());
const [before, after] = edits[issue.id];
if (!lstatSync(issue.file).isFile()) throw new Error('Expected a regular source file');
const source = readFileSync(issue.file, 'utf8');
if (source.includes(before)) {
  const temp = `${issue.file}.tmp`;
  writeFileSync(temp, source.replace(before, after));
  renameSync(temp, issue.file);
  console.log('simulated edit applied');
} else if (source.includes(after)) {
  console.log('simulated edit already present');
} else {
  throw new Error('Unexpected source; refusing to overwrite');
}
