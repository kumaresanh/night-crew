# Night Crew — process kill test

Run: 2d730e93-5457-44d1-88bf-44c3546525ca (simulated issues, real SIGKILL and resume)

One cumulative demo. Tool steps were killed after their effects, before returning to Omega. Input and final were killed at dispatch.
Rows are recorded only after the next process proves recovery against checkpoint.json and events.jsonl.

| Interrupted step | Killed UTC | Killed PID | Resume PID | Previously saved steps | Repeated saved steps | Result |
|---|---|---:|---:|---:|---:|---|
| input | 2026-12-21T16:54:34.900Z | 14100 | 24872 | 0 | 0 | PASS |
| setup | 2026-12-21T16:54:53.145Z | 24872 | 18660 | 1 | 0 | PASS |
| plan1 | 2026-12-21T16:55:09.130Z | 18660 | 23876 | 2 | 0 | PASS |
| baseline1 | 2026-12-21T16:55:29.852Z | 23876 | 27032 | 3 | 0 | PASS |
| worktree1 | 2026-12-21T16:55:51.152Z | 27032 | 25052 | 4 | 0 | PASS |
| fix1 | 2026-12-21T16:56:04.130Z | 25052 | 4840 | 5 | 0 | PASS |
| verify1 | 2026-12-21T16:56:13.131Z | 4840 | 25288 | 6 | 0 | PASS |
| plan2 | 2026-12-21T16:56:30.878Z | 25288 | 20792 | 7 | 0 | PASS |
| baseline2 | 2026-12-21T16:56:47.543Z | 20792 | 26320 | 8 | 0 | PASS |
| worktree2 | 2026-12-21T16:56:59.927Z | 26320 | 8740 | 9 | 0 | PASS |
| fix2 | 2026-12-21T16:57:16.786Z | 8740 | 7516 | 10 | 0 | PASS |
| verify2 | 2026-12-21T16:57:32.261Z | 7516 | 3844 | 11 | 0 | PASS |
| plan3 | 2026-12-21T16:57:40.224Z | 3844 | 23880 | 12 | 0 | PASS |
| baseline3 | 2026-12-21T16:57:47.275Z | 23880 | 12020 | 13 | 0 | PASS |
| worktree3 | 2026-12-21T16:57:54.454Z | 12020 | 2840 | 14 | 0 | PASS |
| fix3 | 2026-12-21T16:58:01.177Z | 2840 | 3408 | 15 | 0 | PASS |
| verify3 | 2026-12-21T16:58:13.648Z | 3408 | 25320 | 16 | 0 | PASS |
| report | 2026-12-21T16:58:21.922Z | 25320 | 15072 | 17 | 0 | PASS |
| final | 2026-12-21T16:58:28.261Z | 15072 | 19820 | 18 | 0 | PASS |

19/19 recovered. No saved step repeated. Each of 3 edits applied once; retries left contents and modification times unchanged. Report verified: NC-001 and NC-003 accepted, NC-002 rejected (age 18).
