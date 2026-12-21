# Night Crew — process kill test

Run: b637aa63-804c-4895-8ea4-1bf132856093 (simulated issues, real SIGKILL and resume)

One cumulative demo. Tool steps were killed after their effects, before returning to Omega. Input and final were killed at dispatch.
Rows are recorded only after the next process proves recovery against checkpoint.json and events.jsonl.

| Interrupted step | Killed UTC | Killed PID | Resume PID | Previously saved steps | Repeated saved steps | Result |
|---|---|---:|---:|---:|---:|---|
| input | 2026-12-21T17:37:07.378Z | 23928 | 14592 | 0 | 0 | PASS |
| setup | 2026-12-21T17:37:12.813Z | 14592 | 25800 | 1 | 0 | PASS |
| plan1 | 2026-12-21T17:37:18.419Z | 25800 | 2196 | 2 | 0 | PASS |
| baseline1 | 2026-12-21T17:37:24.069Z | 2196 | 21492 | 3 | 0 | PASS |
| worktree1 | 2026-12-21T17:37:29.935Z | 21492 | 16888 | 4 | 0 | PASS |
| fix1 | 2026-12-21T17:37:35.843Z | 16888 | 6084 | 5 | 0 | PASS |
| verify1 | 2026-12-21T17:37:42.931Z | 6084 | 1320 | 6 | 0 | PASS |
| plan2 | 2026-12-21T17:37:49.651Z | 1320 | 17920 | 7 | 0 | PASS |
| baseline2 | 2026-12-21T17:37:55.332Z | 17920 | 12228 | 8 | 0 | PASS |
| worktree2 | 2026-12-21T17:38:01.364Z | 12228 | 23284 | 9 | 0 | PASS |
| fix2 | 2026-12-21T17:38:07.201Z | 23284 | 26984 | 10 | 0 | PASS |
| verify2 | 2026-12-21T17:38:14.490Z | 26984 | 8808 | 11 | 0 | PASS |
| plan3 | 2026-12-21T17:38:21.033Z | 8808 | 8516 | 12 | 0 | PASS |
| baseline3 | 2026-12-21T17:38:26.587Z | 8516 | 25624 | 13 | 0 | PASS |
| worktree3 | 2026-12-21T17:38:32.936Z | 25624 | 7304 | 14 | 0 | PASS |
| fix3 | 2026-12-21T17:38:38.647Z | 7304 | 18756 | 15 | 0 | PASS |
| verify3 | 2026-12-21T17:38:45.838Z | 18756 | 9720 | 16 | 0 | PASS |
| report | 2026-12-21T17:38:52.219Z | 9720 | 16056 | 17 | 0 | PASS |
| final | 2026-12-21T17:38:57.119Z | 16056 | 1640 | 18 | 0 | PASS |

19/19 recovered. No saved step repeated. Each of 3 edits applied once; retries left contents and modification times unchanged. Report verified: NC-001 and NC-003 accepted, NC-002 rejected (age 18).
