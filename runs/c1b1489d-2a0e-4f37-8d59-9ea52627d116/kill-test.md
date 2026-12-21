# Night Crew — process kill test

Run: c1b1489d-2a0e-4f37-8d59-9ea52627d116 (simulated issues, real SIGKILL and resume)

One cumulative demo. Tool steps were killed after their effects, before returning to Omega. Input and final were killed at dispatch.
Rows are recorded only after the next process proves recovery against checkpoint.json and events.jsonl.

| Interrupted step | Killed UTC | Killed PID | Resume PID | Previously saved steps | Repeated saved steps | Result |
|---|---|---:|---:|---:|---:|---|
| input | 2026-12-21T23:21:18.632Z | 13336 | 3008 | 0 | 0 | PASS |
| setup | 2026-12-21T23:21:23.959Z | 3008 | 6664 | 1 | 0 | PASS |
| plan1 | 2026-12-21T23:21:28.906Z | 6664 | 23992 | 2 | 0 | PASS |
| baseline1 | 2026-12-21T23:21:34.615Z | 23992 | 8852 | 3 | 0 | PASS |
| worktree1 | 2026-12-21T23:21:40.722Z | 8852 | 24740 | 4 | 0 | PASS |
| fix1 | 2026-12-21T23:21:46.249Z | 24740 | 15416 | 5 | 0 | PASS |
| verify1 | 2026-12-21T23:21:53.199Z | 15416 | 12556 | 6 | 0 | PASS |
| plan2 | 2026-12-21T23:21:59.694Z | 12556 | 9568 | 7 | 0 | PASS |
| baseline2 | 2026-12-21T23:22:05.288Z | 9568 | 16168 | 8 | 0 | PASS |
| worktree2 | 2026-12-21T23:22:11.538Z | 16168 | 2172 | 9 | 0 | PASS |
| fix2 | 2026-12-21T23:22:17.135Z | 2172 | 26168 | 10 | 0 | PASS |
| verify2 | 2026-12-21T23:22:24.312Z | 26168 | 22352 | 11 | 0 | PASS |
| plan3 | 2026-12-21T23:22:31.109Z | 22352 | 24992 | 12 | 0 | PASS |
| baseline3 | 2026-12-21T23:22:36.795Z | 24992 | 5576 | 13 | 0 | PASS |
| worktree3 | 2026-12-21T23:22:42.922Z | 5576 | 20620 | 14 | 0 | PASS |
| fix3 | 2026-12-21T23:22:48.522Z | 20620 | 23376 | 15 | 0 | PASS |
| verify3 | 2026-12-21T23:22:55.713Z | 23376 | 25060 | 16 | 0 | PASS |
| report | 2026-12-21T23:23:02.624Z | 25060 | 21292 | 17 | 0 | PASS |
| final | 2026-12-21T23:23:07.515Z | 21292 | 20872 | 18 | 0 | PASS |

19/19 recovered. No saved step repeated. Each of 3 edits applied once; retries left contents and modification times unchanged. Report verified: NC-001 and NC-003 accepted, NC-002 rejected (age 18).
