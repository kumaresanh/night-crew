# Night Crew — process kill test

Run: a27c35bf-92c7-4ed8-b47d-b40c63eeca1c (simulated issues, real SIGKILL and resume)

One cumulative demo. Tool steps were killed after their effects, before returning to Omega. Input and final were killed at dispatch.
Rows are recorded only after the next process proves recovery against checkpoint.json and events.jsonl.

| Interrupted step | Killed UTC | Killed PID | Resume PID | Previously saved steps | Repeated saved steps | Result |
|---|---|---:|---:|---:|---:|---|
| input | 2026-12-22T12:49:37.408Z | 27640 | 18456 | 0 | 0 | PASS |
| setup | 2026-12-22T12:49:43.257Z | 18456 | 30968 | 1 | 0 | PASS |
| plan1 | 2026-12-22T12:49:48.774Z | 30968 | 29736 | 2 | 0 | PASS |
| baseline1 | 2026-12-22T12:49:55.027Z | 29736 | 17424 | 3 | 0 | PASS |
| worktree1 | 2026-12-22T12:50:01.838Z | 17424 | 2736 | 4 | 0 | PASS |
| fix1 | 2026-12-22T12:50:07.609Z | 2736 | 14476 | 5 | 0 | PASS |
| canary1 | 2026-12-22T12:50:16.776Z | 14476 | 9944 | 6 | 0 | PASS |
| verify1 | 2026-12-22T12:50:23.690Z | 9944 | 3868 | 7 | 0 | PASS |
| push1 | 2026-12-22T12:50:30.073Z | 3868 | 27336 | 8 | 0 | PASS |
| gate1 | 2026-12-22T12:50:35.139Z | 27336 | 30836 | 9 | 0 | PASS |
| merge1 | 2026-12-22T12:50:40.258Z | 30836 | 26728 | 10 | 0 | PASS |
| plan2 | 2026-12-22T12:50:45.565Z | 26728 | 3356 | 11 | 0 | PASS |
| baseline2 | 2026-12-22T12:50:51.490Z | 3356 | 28508 | 12 | 0 | PASS |
| worktree2 | 2026-12-22T12:50:57.926Z | 28508 | 14996 | 13 | 0 | PASS |
| fix2 | 2026-12-22T12:51:03.691Z | 14996 | 30160 | 14 | 0 | PASS |
| canary2 | 2026-12-22T12:51:12.080Z | 30160 | 14160 | 15 | 0 | PASS |
| verify2 | 2026-12-22T12:51:18.869Z | 14160 | 29576 | 16 | 0 | PASS |
| repair2 | 2026-12-22T12:51:26.847Z | 29576 | 4208 | 17 | 0 | PASS |
| probe2 | 2026-12-22T12:51:34.255Z | 4208 | 30296 | 18 | 0 | PASS |
| recheck2 | 2026-12-22T12:51:41.173Z | 30296 | 5092 | 19 | 0 | PASS |
| plan3 | 2026-12-22T12:51:47.867Z | 5092 | 7308 | 20 | 0 | PASS |
| baseline3 | 2026-12-22T12:51:53.793Z | 7308 | 8688 | 21 | 0 | PASS |
| worktree3 | 2026-12-22T12:52:00.627Z | 8688 | 12184 | 22 | 0 | PASS |
| fix3 | 2026-12-22T12:52:05.915Z | 12184 | 6832 | 23 | 0 | PASS |
| canary3 | 2026-12-22T12:52:13.456Z | 6832 | 1396 | 24 | 0 | PASS |
| verify3 | 2026-12-22T12:52:19.992Z | 1396 | 16124 | 25 | 0 | PASS |
| push3 | 2026-12-22T12:52:26.634Z | 16124 | 29764 | 26 | 0 | PASS |
| gate3 | 2026-12-22T12:52:31.983Z | 29764 | 20216 | 27 | 0 | PASS |
| merge3 | 2026-12-22T12:52:37.194Z | 20216 | 30028 | 28 | 0 | PASS |
| report | 2026-12-22T12:52:42.591Z | 30028 | 11380 | 29 | 0 | PASS |
| final | 2026-12-22T12:52:47.882Z | 11380 | 30692 | 30 | 0 | PASS |

31/31 recovered. No saved step repeated. Three first edits, one repair session, four canaries and two simulated integrations; no duplicate effects. Report verified: NC-001 and NC-003 accepted, NC-002 rejected (age 18).
