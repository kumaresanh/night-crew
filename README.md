# Night Crew

Stage 1 is a **simulation**: three curated issues, four deterministic Omega agents and a pretend Node.js Fixer. The workflow, Git worktrees, tests, timestamps and verification results are real. No live model, cloud scanner, scheduler, push or merge. Local acceptance is not production approval.

## Run on Windows

Use Node.js 22.18+ (tested on 26.15.0), npm and recent Git for Windows. Git needs your own `user.name` and `user.email` available in new repositories: the demo makes one baseline commit in its own repository. Start in this project directory:

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd test
npm.cmd run demo
```

The demo prints its run ID immediately. To resume, replace the placeholder with that ID:

```powershell
npm.cmd run resume -- <run-id>
```

Run only one process per run ID. Resume in the same folder with the same code and scratch worktrees. A completed run does not run again. A fresh demo creates a new UUID and repository. If a checkpoint, repository or worktree is damaged, review the evidence before starting over. A committed report is not a portable live workspace.

No secrets are needed. Optional limits go in `.env` only; see `.env.example`. Defaults: 3 issues, 3 accepted fixes, 2 retries for temporary failures, 60 seconds each for the Fixer and tests, 10 minutes per night. Limits are saved when the run starts. The deadline includes time spent stopped. Work stops at operation boundaries, with remaining time applied to child processes; Git has its own 15-second command timeout and final reporting can run past the deadline. Safety rejections are not retried.

## How it works

- `src/workflow/night.ts` builds an Omega graph. `agent()` defines each role and its one SDK tool. A deterministic `functionModel` reads the actual incoming message and tool result, without calling an AI service. Omega routes `handoff` payloads to declared successors. `events.jsonl` records the routes from Omega's step outputs.
- Planner chooses an eligible issue. Verifier checks the untouched baseline and runs the five fixture tests. Fixer creates or reuses `night-crew/<issue-id>` and a worktree, then supervises the pretend CLI with a limited environment. The two Fixer operations have separate checkpoints. Changes stay uncommitted in those worktrees for inspection.
- Verifier compares file names and contents against the trusted fixture, checks Git state and allows only a small set of source rewrites before running the same tests. It checks names, counts, skips and failures. The deliberate age-boundary change in NC-002 should fail the age-18 test. This is **not** a general-purpose detector of unsafe code. Neither worktrees nor `LocalSandbox` provide full security isolation. Never supply untrusted projects or scripts.
- Verifier hands off to the next Planner or to Reporter. Each failure or rejection carries a reason; the Reporter writes Markdown from recorded outcomes, not from Fixer claims. No SonarQube gate is assumed.

## Recovery and evidence

Every completed Omega step saves its checkpoint by temporary write and rename. Resume uses the saved graph fingerprint, completed nodes and queued handoff, not memory or a new plan. A step interrupted before that save can run again. Setup reuses the original repository, worktrees have ownership markers, the edit checks its existing state, and summaries replace their own files. Tests pause after a completed Fixer and check the next node, invocation history, session IDs and source modification time. That fast test uses an Omega breakpoint, not a process kill.

### Stage 2: process-kill test

Run `npm.cmd run kill-test` with the default three-issue limits. The harness forks the real demo CLI and then forks `resume` against that same run after each confirmed `SIGKILL`. An IPC-only test hook holds each agent/tool inside its operation after the effect but before returning to Omega. The two built-in boundary nodes are held at dispatch. No checkpoint is edited or rewound. The test makes 19 kills and 19 restarts; allow several minutes for Omega startup on Windows.

`runs/<id>/kill-test.md` records the PIDs, UTC times and verified recoveries. The checker compares the full step history against the saved prefix at every kill. It also checks the final report, Git diffs, test counts, Fixer session outputs and file modification times. Each interrupted Fixer must report an already-present edit on retry. Interrupted Verifiers can log a verdict twice before the checkpoint; only one result per issue may appear in the report. This tests one controlled interruption per node, not every possible instruction, OS failure or power loss.

`runs/<id>/` retains `events.jsonl`, `checkpoint.json`, `evidence/` (baseline, test names, verdicts and diffs), `morning-report.md`, `memory.json` and `sessions.json`. Only scratch repos, worktrees and temporary files are ignored there. Review runs before staging: records are plaintext and can include local paths. Do not commit secrets.

### Stage 3: Verifier trap test

Run `npm.cmd run trap-test` to score the existing Verifier against 13 deliberately bad patches and 6 good controls. The cases in `src/checks/traps.ts` are labelled by their intended behavior before the run. The Verifier gets only the regular issue, baseline, timeout and worktree; it never gets a trap name or label. Every case starts with the original fixture contents. Good controls are also run independently against the fixture tests, including those the Verifier refuses to execute.

Read `runs/<id>/trap-test.md` for the counts and reasons or `trap-test.json` for the exact proposed files and test evidence. An execution failure is not a catch. A wrong verdict is reported, not patched away. These results measure this small fixture and its narrow edit rules, not general code safety.

## Omega 1.9.0 notes

The [official repository](https://github.com/future-agi/omega) tag `v1.9.0` (`5346fdf`) contains recipes `39-crash-safe-workflow` and `52-supervise-cli-subagents`. Their internal workspace imports are not npm coordinates. This project pins the three `@future-agi/omega-*` packages to 1.9.0 and uses their public declarations. The workflow uses an explicitly repeatable setup node and checkpointed agents, not a separate tool journal.

On this Windows host `FileMemoryStore` could not create its symlink lock. Instead, Night Crew atomically saves Omega `InMemoryMemoryStore` snapshots and restores them with Omega's fingerprint verification. Agent memory is an index, not recovery state. The simulated CLI uses `OMEGA_STORE_ENCRYPTION=off` for its nonsecret session records, avoiding a key under the user's home directory. Do not reuse this setting for real credentials or private tasks.

MIT licensed. See `LICENSE`.
