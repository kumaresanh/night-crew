# Night Crew — process kill test

Run: 22e52d94-0003-4ff3-a359-96606c7aa265 (simulated issues, real SIGKILL and resume)

One cumulative demo. Tool steps were killed after their effects, before returning to Omega. Input and final were killed at dispatch.
Rows are recorded only after the next process proves recovery against checkpoint.json and events.jsonl.

| Interrupted step | Killed UTC | Killed PID | Resume PID | Previously saved steps | Repeated saved steps | Result |
|---|---|---:|---:|---:|---:|---|
| input | 2026-12-21T22:20:34.901Z | 10672 | 5220 | 0 | 0 | PASS |
| setup | 2026-12-21T22:20:40.084Z | 5220 | 23220 | 1 | 0 | PASS |
| plan1 | 2026-12-21T22:20:44.982Z | 23220 | 12092 | 2 | 0 | PASS |
| baseline1 | 2026-12-21T22:20:51.246Z | 12092 | 5444 | 3 | 0 | PASS |
| worktree1 | 2026-12-21T22:20:57.224Z | 5444 | 23088 | 4 | 0 | PASS |
| fix1 | 2026-12-21T22:21:03.022Z | 23088 | 2000 | 5 | 0 | PASS |
| verify1 | 2026-12-21T22:21:10.731Z | 2000 | 28188 | 6 | 0 | PASS |
| plan2 | 2026-12-21T22:21:17.987Z | 28188 | 24988 | 7 | 0 | PASS |
| baseline2 | 2026-12-21T22:21:23.730Z | 24988 | 24440 | 8 | 0 | PASS |
| worktree2 | 2026-12-21T22:21:29.931Z | 24440 | 15560 | 9 | 0 | PASS |
| fix2 | 2026-12-21T22:21:35.528Z | 15560 | 28024 | 10 | 0 | PASS |
| verify2 | 2026-12-21T22:21:42.788Z | 28024 | 11556 | 11 | 0 | PASS |
| plan3 | 2026-12-21T22:21:49.385Z | 11556 | 27176 | 12 | 0 | PASS |
| baseline3 | 2026-12-21T22:21:55.453Z | 27176 | 9660 | 13 | 0 | PASS |
| worktree3 | 2026-12-21T22:22:01.697Z | 9660 | 19244 | 14 | 0 | PASS |
| fix3 | 2026-12-21T22:22:07.447Z | 19244 | 3972 | 15 | 0 | PASS |
| verify3 | 2026-12-21T22:22:14.478Z | 3972 | 22180 | 16 | 0 | PASS |
| report | 2026-12-21T22:22:21.526Z | 22180 | 24464 | 17 | 0 | PASS |
| final | 2026-12-21T22:22:26.393Z | 24464 | 25880 | 18 | 0 | PASS |

19/19 recovered. No saved step repeated. Each of 3 edits applied once; retries left contents and modification times unchanged. Report verified: NC-001 and NC-003 accepted, NC-002 rejected (age 18).
