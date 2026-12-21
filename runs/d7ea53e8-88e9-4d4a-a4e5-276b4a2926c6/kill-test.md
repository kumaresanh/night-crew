# Night Crew — process kill test

Run: d7ea53e8-88e9-4d4a-a4e5-276b4a2926c6 (simulated issues, real SIGKILL and resume)

One cumulative demo. Tool steps were killed after their effects, before returning to Omega. Input and final were killed at dispatch.
Rows are recorded only after the next process proves recovery against checkpoint.json and events.jsonl.

| Interrupted step | Killed UTC | Killed PID | Resume PID | Previously saved steps | Repeated saved steps | Result |
|---|---|---:|---:|---:|---:|---|
| input | 2026-12-21T17:42:37.901Z | 11844 | 13244 | 0 | 0 | PASS |
| setup | 2026-12-21T17:42:43.315Z | 13244 | 14108 | 1 | 0 | PASS |
| plan1 | 2026-12-21T17:42:48.293Z | 14108 | 21520 | 2 | 0 | PASS |
| baseline1 | 2026-12-21T17:42:53.718Z | 21520 | 14820 | 3 | 0 | PASS |
| worktree1 | 2026-12-21T17:42:59.595Z | 14820 | 19520 | 4 | 0 | PASS |
| fix1 | 2026-12-21T17:43:05.511Z | 19520 | 24704 | 5 | 0 | PASS |
| verify1 | 2026-12-21T17:43:12.170Z | 24704 | 2064 | 6 | 0 | PASS |
| plan2 | 2026-12-21T17:43:18.536Z | 2064 | 21612 | 7 | 0 | PASS |
| baseline2 | 2026-12-21T17:43:23.945Z | 21612 | 18868 | 8 | 0 | PASS |
| worktree2 | 2026-12-21T17:43:29.798Z | 18868 | 19852 | 9 | 0 | PASS |
| fix2 | 2026-12-21T17:43:35.446Z | 19852 | 9220 | 10 | 0 | PASS |
| verify2 | 2026-12-21T17:43:42.418Z | 9220 | 27156 | 11 | 0 | PASS |
| plan3 | 2026-12-21T17:43:48.953Z | 27156 | 24360 | 12 | 0 | PASS |
| baseline3 | 2026-12-21T17:43:54.271Z | 24360 | 11820 | 13 | 0 | PASS |
| worktree3 | 2026-12-21T17:44:00.075Z | 11820 | 7136 | 14 | 0 | PASS |
| fix3 | 2026-12-21T17:44:05.546Z | 7136 | 6080 | 15 | 0 | PASS |
| verify3 | 2026-12-21T17:44:12.408Z | 6080 | 13016 | 16 | 0 | PASS |
| report | 2026-12-21T17:44:18.889Z | 13016 | 14372 | 17 | 0 | PASS |
| final | 2026-12-21T17:44:23.870Z | 14372 | 16536 | 18 | 0 | PASS |

19/19 recovered. No saved step repeated. Each of 3 edits applied once; retries left contents and modification times unchanged. Report verified: NC-001 and NC-003 accepted, NC-002 rejected (age 18).
