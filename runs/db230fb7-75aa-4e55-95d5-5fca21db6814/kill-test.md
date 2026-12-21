# Night Crew — process kill test

Run: db230fb7-75aa-4e55-95d5-5fca21db6814 (simulated issues, real SIGKILL and resume)

One cumulative demo. Tool steps were killed after their effects, before returning to Omega. Input and final were killed at dispatch.
Rows are recorded only after the next process proves recovery against checkpoint.json and events.jsonl.

| Interrupted step | Killed UTC | Killed PID | Resume PID | Previously saved steps | Repeated saved steps | Result |
|---|---|---:|---:|---:|---:|---|
| input | 2026-12-21T18:08:07.972Z | 14104 | 19224 | 0 | 0 | PASS |
| setup | 2026-12-21T18:08:13.112Z | 19224 | 20680 | 1 | 0 | PASS |
| plan1 | 2026-12-21T18:08:18.183Z | 20680 | 17336 | 2 | 0 | PASS |
| baseline1 | 2026-12-21T18:08:23.479Z | 17336 | 14748 | 3 | 0 | PASS |
| worktree1 | 2026-12-21T18:08:29.190Z | 14748 | 21484 | 4 | 0 | PASS |
| fix1 | 2026-12-21T18:08:34.837Z | 21484 | 3084 | 5 | 0 | PASS |
| verify1 | 2026-12-21T18:08:41.638Z | 3084 | 2000 | 6 | 0 | PASS |
| plan2 | 2026-12-21T18:08:48.168Z | 2000 | 18984 | 7 | 0 | PASS |
| baseline2 | 2026-12-21T18:08:53.513Z | 18984 | 19564 | 8 | 0 | PASS |
| worktree2 | 2026-12-21T18:08:59.451Z | 19564 | 15012 | 9 | 0 | PASS |
| fix2 | 2026-12-21T18:09:05.410Z | 15012 | 25060 | 10 | 0 | PASS |
| verify2 | 2026-12-21T18:09:12.195Z | 25060 | 11508 | 11 | 0 | PASS |
| plan3 | 2026-12-21T18:09:18.721Z | 11508 | 1540 | 12 | 0 | PASS |
| baseline3 | 2026-12-21T18:09:23.940Z | 1540 | 16348 | 13 | 0 | PASS |
| worktree3 | 2026-12-21T18:09:29.614Z | 16348 | 8172 | 14 | 0 | PASS |
| fix3 | 2026-12-21T18:09:35.145Z | 8172 | 14428 | 15 | 0 | PASS |
| verify3 | 2026-12-21T18:09:42.020Z | 14428 | 4716 | 16 | 0 | PASS |
| report | 2026-12-21T18:09:48.305Z | 4716 | 17084 | 17 | 0 | PASS |
| final | 2026-12-21T18:09:53.248Z | 17084 | 9920 | 18 | 0 | PASS |

19/19 recovered. No saved step repeated. Each of 3 edits applied once; retries left contents and modification times unchanged. Report verified: NC-001 and NC-003 accepted, NC-002 rejected (age 18).
