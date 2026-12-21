import { issues } from '../simulation/issues.js';

// Only this curated, single-file queue is eligible in the simulation.
export function pickIssue(completed: readonly string[], accepted: number, maxFixes: number) {
  if (accepted >= maxFixes) return undefined;
  return issues.find(issue => !completed.includes(issue.id));
}
