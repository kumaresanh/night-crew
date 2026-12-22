import type { Outcome } from './agents/verifier.js';
import type { Target } from './real/target.js';
import type { Limits } from './config.js';
import type { TestSummary } from './tools/tests.js';

export type Run = { id: string; started: string; limits: Limits; target?: Target; smoke?: string; pacing?: { anchor: number; slots: number; offset: number } };
export type Summary = { repaired?: boolean; integrationGate?: string; gate?: string; id: string; branch: string; status: Outcome['status']; reason: string };
export type Phase = 'plan' | 'baseline' | 'worktree' | 'fix' | 'canary' | 'probe' | 'verify' | 'repair' | 'recheck' | 'push' | 'gate' | 'merge' | 'report';
export type Packet = {
  base: string;
  phase: Phase;
  completed: Summary[];
  issue?: string;
  before?: TestSummary;
  session?: string;
  action?: string;
  failure?: string;
  stop?: string;
};
