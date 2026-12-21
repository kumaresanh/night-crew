export const issues = [
  { id: 'NC-001', file: 'active.ts', title: 'Remove the redundant boolean conditional' },
  { id: 'NC-002', file: 'admission.ts', title: 'Remove unnecessary parentheses without changing admission' },
  { id: 'NC-003', file: 'greeting.ts', title: 'Use a constant for the unchanged greeting' },
] as const;
export type Issue = typeof issues[number];

export function issueById(id: string): Issue {
  const issue = issues.find(item => item.id === id);
  if (!issue) throw new Error('Unknown simulated issue');
  return issue;
}
