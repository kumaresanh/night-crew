# Night Crew

Night Crew is a local overnight code-smell repair experiment for JavaScript and TypeScript. Omega coordinates a Planner, a supervised Fixer, an independent Verifier and a Reporter. The objective is a small set of reviewable **local** commits with evidence, not automatic merges.

**Status: not yet proven for unattended paid work.** The real parser scan and tests ran. The real Tirion CLI started, but its isolated profile lacked provider credentials. Night Crew stopped before attempting any of the four selected repairs. Upstream lint also fails before edits. No target fixes, cost estimate or green target Cloud gate are claimed.

## Windows quick start

Use recent Git, Node 22.18+ (measured on 26.15.0), npm and your already-configured Git identity. New fixture repositories need an identity too. Start at the repository root. The scanner has its own dependencies; do not install them into a target.

```powershell
npm.cmd ci
npm.cmd ci --prefix tools/sonar --ignore-scripts
npm.cmd run build
npm.cmd test
npm.cmd run demo             # Stage 1: simulated issues and Fixer, real workflow/Git/tests
npm.cmd run kill-test        # Stage 2: cumulative SIGKILL and restart at all 19 nodes
npm.cmd run trap-test        # Stage 3: offline labelled patches, expanded for Stage 4
npm.cmd run resume -- <run-id>
```

The demo accepts NC-001 and NC-003 and rejects NC-002 at the age-18 boundary. The trap harness restores the fixture between patches, never gives labels or case names to the Verifier, and independently runs the good controls. The original 19 patches and labels remain. Two existing fixture tests now check a wider range of adults and names, including the original inputs. This catches untested upper limits and hard-coded output without prescribing a replacement expression. The fixture uses **simulated AST diagnostics**, not fabricated Sonar issues.

### Stage 4: real target, real CLI

Follow [target selection and checkout](docs/TARGET.md) first. Run the preflight without a smoke ID to inspect test and check results without calling a model. Review the target, scripts, Git hooks, pin and upstream failures. Set up an authenticated Tirion CLI in your own terminal. Do not put provider keys in prompts, config JSON, reports or source control.

```powershell
npm.cmd run night -- fast-xml-parser
# Only once the preflight is healthy and you authorize paid model calls:
tirion --help
tirion help headless
npm.cmd run smoke
# Use the UUID printed by a successful supervised smoke, not a demo ID:
npm.cmd run night -- fast-xml-parser <smoke-id>
```

Smoke runs one real supervised call against the small greeting fixture. A failed or absent smoke blocks target calls. The Fixer defaults to `tirion` for `night`; `FIXER=simulated` in `.env` or the environment routes to the separate offline demo, **never** a pretend patch on a target. `demo`, `kill-test`, `trap-test` and `npm test` do not require a provider or a Cloud token. `night` requires npm for shell-free resolution of configured npm commands.

## Configure a target

Copy [the JSON example](targets/fast-xml-parser.json) to `targets/<name>.json`. Invoke `npm.cmd run night -- <name> [smoke-id]`.

- `path`: local Git clone, normally `.night/targets/<name>`; `revision`: exact 40-hex commit. The clone's HEAD must match. `sourceDirs` optionally restricts tracked inputs. Generated bundles, tests, configs, package files, dotfiles, CI and vendor paths are ineligible. Optional `allowedFiles` is an additional exact, repository-relative allow-list, not permission for multi-file patches.
- `install`, `test` and each entry in `checks` are executable/argument arrays, **not shell strings**. Include all applicable typecheck, lint and build commands. `reporter: "jasmine"` adds the evidence reporter to a direct Jasmine CLI invocation. `"node-tap"` expects flat Node TAP with counts (e.g. `["node","--test","--test-reporter=tap","example.test.js"]`). Other frameworks need a trusted name/coverage adapter first. Use Node-executed source; transpiled or bundled targets need verified source mapping.
- `allowedRules`: Sonar S-numbers intersected with the conservative code-smell policy in `src/real/target.ts`. `diffBudget`: maximum additions plus deletions. No arbitrary rule becomes safe simply by naming it. A request for product judgment belongs with a human.
- Optional `project`: SonarQube Cloud key for **this target**. `SONAR_TOKEN` is read from environment or untracked `.env`. Public issues can be read anonymously. With a project, Cloud pagination, bounded rate-limit handling and a per-run cache replace local discovery; API failures do not silently switch sources. Without a project, logs and reports explicitly say local SonarJS. The local scanner still verifies the before/after file in either case. Cloud and local rule coverage differ; an unreproduced finding cannot be accepted.
- Optional limits are read from `.env` (see `.env.example`). Defaults: demo 3 issues/3 accepts, 60 s tests and Fixer, 10 min wall time; target 4/4, 90 s per command, 600 s per Tirion call, one hour wall time. Both default to 2 retries. The deadline includes downtime and is checked at operation boundaries; uninterruptible scans, Git, cleanup and reporting can finish later. Use default demo limits for the kill test.

## What the agents actually do

1. **Omega 1.9.0** `AgentWorkflowRunner` runs a serial graph of SDK `agent()` roles and tools. Deterministic `functionModel` routes actual messages and tool results using declared handoffs, not a second paid model. Setup pins a clean detached baseline, captures diagnostics, V8 test coverage and command outputs. Planner ranks allowed covered findings by safety, severity and stable key; one per file, at most four. `plan.json` records every selection and skip. `events.jsonl` captures actual Omega routes.
2. **Fixer** receives only one issue, file, location, description and explicit prohibitions. Omega `CommandSubagentRunner`, `SubagentSupervisor` and `LocalSandbox` invoke headless Tirion with workspace access, fail-on-ask, no subagents, medium reasoning and result JSON. Exit 1 fails the issue; 143 records termination; 75 retries only within both budgets and known remaining requests (25 total per issue). Unknown spending or an interrupted in-flight attempt is not replayed blindly. Usage, quota or authentication errors stop subsequent calls for the night. Missing pricing is unknown, not zero.
3. **Verifier** ignores Fixer claims. It checks ownership, pinned HEAD, index, untracked and ignored files, single-file scope, line budget and added suppression/hiding patterns. A second independent checkout receives only the candidate file. It compares passing and pending test-name multisets, requires no failures and all configured checks, compares SonarJS diagnostics, and requires V8 line hits for deletions before and additions after. Missing coverage means NEEDS-HUMAN, never acceptance. A failing baseline blocks calls. Tests and lint are not proof of semantic equivalence; pattern detection and line coverage are conservative heuristics.
4. **Reporter** writes `morning-report.md` and standalone, escaped `morning-report.html`. Read the top counts first, then the issue cards and underlying JSON. Local acceptance creates `night-crew/<issue-key>` with one commit using existing Git identity, never replacing an existing branch. The gate adapter queries a branch or PR. No project/token means **gate not checked**; even an OK remote result does not prove a local unpublished commit was analyzed. Night Crew grants no merge approval, pushes nothing and opens no PRs.

## Recovery and evidence

Use one process per ID. Keep the checkout, dependencies, source version and scratch directories in place. Each completed Omega step is checkpointed by temporary write and rename. Resume uses the graph fingerprint and queued handoff. A completed run stays completed. Work interrupted before a checkpoint can re-enter the current node; local receipts guard against duplicate paid calls and duplicate branch commits. A crash between Git and its receipt can require manual review. Do not restore a damaged workspace from a committed report.

The kill harness holds tools after their effects but before returning to Omega, and boundary steps at dispatch. It kills a child, then audits each resumed prefix, checkpoints, sessions, edit timestamps and final results. This does not simulate every possible crash or a live model interruption. `InMemoryMemoryStore` snapshots form a searchable index, not recovery state; the Windows host cannot use the file store's symlink lock. Only simulated subagent sessions use unencrypted file storage. [Omega upstream](https://github.com/future-agi/omega) recipes 39 and 52 inspired the workflow; dependencies use public pinned declarations.

`runs/<id>/` holds durable plaintext receipts, reports, test names, diffs and available result JSON. Review for secrets, paths and sensitive content **before staging**. `.night/` holds real target clones/worktrees; legacy fixture repos/worktrees under `runs/` are ignored. `LocalSandbox` and Git worktrees are not security boundaries. Use trusted dependencies and an isolated low-privilege environment; do not point this at hostile scripts or a checkout containing credentials.

## Measured results

- Full local suite: **15/15 before, 25/25 after** (TypeScript build plus Node tests). [Stage 1 rerun](runs/408e352e-e8ab-428f-bfdd-33111495af9d/morning-report.md): two accepted, one rejected at age 18.
- [Original kill test](runs/2d730e93-5457-44d1-88bf-44c3546525ca/kill-test.md) and [Stage 4 rerun](runs/d7ea53e8-88e9-4d4a-a4e5-276b4a2926c6/kill-test.md): 19/19 recovered, no saved node replayed.
- [Stage 3 traps](runs/931eb8b5-fac4-49e6-ac80-14d0fa52cdfe/trap-test.md): 13/13 bad caught, 4/6 good accepted. [Expanded benchmark](runs/8536f262-b22e-42d3-907a-f778197d180e/trap-test.md): 23/23 bad blocked (including one uncovered change held for a human), 16/16 good accepted, zero false rejections. These are fixture results only.
- [First smoke](runs/5a19c1f3-94de-41dc-912d-cc3155663dc5/smoke.json): CLI storage denied. [Workspace-local smoke](runs/43bf3dc7-232c-431f-81e4-e0e3e2f40f62/smoke.json): missing provider authentication, zero model steps. The older receipt said generic exit 1; the corrected classifier recognizes the actual result error as a model stop. Neither response provided price or duration. Supervisor wall times: 34.314 s and 17.213 s.
- [Parser night](runs/3e2a7eda-2e4f-4150-a8e3-1e57fb2476bf/morning-report.md) · [HTML](runs/3e2a7eda-2e4f-4150-a8e3-1e57fb2476bf/morning-report.html): 176 local findings, 22 eligible before caps, four selected, **zero attempted**. Baseline 341 passed, two pending; upstream lint red. The offline integration test verifies local publication on an independent disposable project, not an AI fix.
- [Recorded public Cloud contracts](tests/cloud-public.json) from [SonarSource's npm scanner project](https://sonarcloud.io/project/overview?id=SonarSource_sonar-scanner-npm) are replayed offline alongside synthetic error/pagination cases. That public gate is unrelated to either repository. Authenticated project, branch and PR requests and hosted CI remain unverified.

## AI tools used

Tirion is the primary builder and the configured headless Fixer agent. The owner used Claude to write prompts and review results.

MIT licensed. See `LICENSE`.
