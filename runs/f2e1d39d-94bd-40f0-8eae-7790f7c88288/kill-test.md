# Night Crew — process kill test

Run: f2e1d39d-94bd-40f0-8eae-7790f7c88288 (simulated issues, real SIGKILL and resume)

One cumulative demo. Tool steps were killed after their effects, before returning to Omega. Input and final were killed at dispatch.
Rows are recorded only after the next process proves recovery against checkpoint.json and events.jsonl.

| Interrupted step | Killed UTC | Killed PID | Resume PID | Previously saved steps | Repeated saved steps | Result |
|---|---|---:|---:|---:|---:|---|
| input | 2026-12-21T22:49:02.511Z | 27488 | 3968 | 0 | 0 | PASS |
| setup | 2026-12-21T22:49:07.703Z | 3968 | 28096 | 1 | 0 | PASS |
| plan1 | 2026-12-21T22:49:12.455Z | 28096 | 2076 | 2 | 0 | PASS |
| baseline1 | 2026-12-21T22:49:18.348Z | 2076 | 21376 | 3 | 0 | PASS |
| worktree1 | 2026-12-21T22:49:24.569Z | 21376 | 11464 | 4 | 0 | PASS |
| fix1 | 2026-12-21T22:49:30.341Z | 11464 | 5700 | 5 | 0 | PASS |
| verify1 | 2026-12-21T22:49:37.457Z | 5700 | 7352 | 6 | 0 | PASS |
| plan2 | 2026-12-21T22:49:44.345Z | 7352 | 5364 | 7 | 0 | PASS |
| baseline2 | 2026-12-21T22:49:50.044Z | 5364 | 15124 | 8 | 0 | PASS |
| worktree2 | 2026-12-21T22:49:56.342Z | 15124 | 17424 | 9 | 0 | PASS |
| fix2 | 2026-12-21T22:50:02.161Z | 17424 | 21896 | 10 | 0 | PASS |
| verify2 | 2026-12-21T22:50:09.268Z | 21896 | 6712 | 11 | 0 | PASS |
| plan3 | 2026-12-21T22:50:15.872Z | 6712 | 7044 | 12 | 0 | PASS |
| baseline3 | 2026-12-21T22:50:21.837Z | 7044 | 21808 | 13 | 0 | PASS |
| worktree3 | 2026-12-21T22:50:28.481Z | 21808 | 9720 | 14 | 0 | PASS |
| fix3 | 2026-12-21T22:50:34.098Z | 9720 | 27432 | 15 | 0 | PASS |
| verify3 | 2026-12-21T22:50:41.346Z | 27432 | 8624 | 16 | 0 | PASS |
| report | 2026-12-21T22:50:48.194Z | 8624 | 21652 | 17 | 0 | PASS |
| final | 2026-12-21T22:50:52.862Z | 21652 | 17696 | 18 | 0 | PASS |

19/19 recovered. No saved step repeated. Each of 3 edits applied once; retries left contents and modification times unchanged. Report verified: NC-001 and NC-003 accepted, NC-002 rejected (age 18).
