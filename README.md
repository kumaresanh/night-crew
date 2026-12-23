# Night Crew

Night Crew finds JavaScript and TypeScript code smells overnight and leaves small, reviewable commits with evidence. **Nothing is merged until SonarQube passes it**. “Merged” means a non-fast-forward merge into `night-crew/integration` on the configured owner's fork only. Never `main`, `master`, or upstream. Night Crew opens fork PRs for analysis only. It never merges, closes or approves them.

## Good, Better, Best

- **Good:** Omega coordinates the work and hands every real code change to Tirion. A separate Verifier checks the patch, not the Fixer's claims.
- **Better:** the Planner reads open SonarQube Cloud issues for **css-tree** on `master`. It considers **S2871** (sort without a comparator) and only the `parseInt` / `parseFloat` forms of **S7773** and checks the analysis revision against the pin before and after discovery. A mismatch or API failure logs `cloud-fallback` and uses local SonarJS instead. The Verifier always rescans locally. **decimal** and **fast-xml-parser** stay local.
- **Best:** SonarQube Cloud gates every fix through a pull request inside our fork; Night Crew merges only into `night-crew/integration` after the PR gate is OK at the exact commit; it never merges the PR itself or touches upstream. After local verification, the Publisher pushes `night-crew/<issue-key>` to the [css-tree fork](https://github.com/kumaresanh/csstree) and opens or reuses its PR against the fork’s `master`. The local rescan proves the rule cleared; PR results cover only new code. A detached checkout merges with `--no-ff` and a single rolling integration PR gates the pushed merge SHA. Pending blocks further merges; ERROR triggers a revert commit. No base-branch or force pushes.

## Results at a glance (Dec 22–23, 2026)

Tirion and SonarQube usage data: [docs/PROOF.md](docs/PROOF.md).

| What | Result | Evidence |
| --- | --- | --- |
| **Six-hour unattended night** | 00:54–06:54 IST, no human input, stopped by the six-hour limit | [`e11ffa54` morning report](runs/e11ffa54-f5c1-493e-aa57-8fa9e2b2c1b0/morning-report.md) · [console log](runs/e11ffa54-f5c1-493e-aa57-8fa9e2b2c1b0/console.log) |
| Fixes attempted by Tirion | 7 (decimal.js 3, fast-xml-parser 4) | same report |
| Accepted (tests green, rule cleared by local SonarJS rescan) | **2**: fast-xml-parser S1066 `OrderedObjParser.js:459`, S3723 `validator.js:510` | same report |
| Held for a human (behaviour not proven identical) | 4: decimal.js S1264 ×3, fast-xml-parser S1128 | same report |
| Rejected / failed | 0 rejected · 1 failed (Tirion exit 1, nothing changed) | same report |
| Planted bad canaries | **7/7 caught**, 0 accepted | same report |
| Already fixed on earlier nights (skipped, no Tirion call) | 5, including both css-tree Cloud issues | same report |
| **SonarQube Cloud PR gate, live** | css-tree: 2 accepted fixes, both fork PR gates OK at the exact commit, **2 merged into `night-crew/integration`**, integration PR gate OK, 2/2 canaries caught, `master` untouched | [`02374eeb` morning report](runs/02374eeb-9976-4fc2-b673-d0e6faf2181d/morning-report.md) · fork PRs [#3](https://github.com/kumaresanh/csstree/pull/3) [#4](https://github.com/kumaresanh/csstree/pull/4) [#5](https://github.com/kumaresanh/csstree/pull/5) |
| **Pull the plug** | Hard kill mid-run, resume: 31 finished steps, **0 repeated** (two drills) | [`31334043` transcript](runs/31334043-dfdd-4e53-9dff-68752e3ef004/pull-the-plug-transcript.txt) · [`9347aad5`](runs/9347aad5-c010-4893-9f65-25e3c7ad8543/morning-report.md) |
| **This repository on SonarQube Cloud** | Quality gate **OK**, A ratings, 0 open vulnerabilities, tests 126/126 in CI with coverage | [Project overview](https://sonarcloud.io/project/overview?id=kumaresanh_night-crew) |

Honest limits: in the six-hour night no fix went through the Cloud PR gate, because the eligible css-tree issues had already been fixed on an earlier night; the two accepted fixes there are on local-only targets (`gate not checked`). The live Cloud gate path is shown by run `02374eeb`. Held fixes stay unmerged until a human looks.

## Earlier runs

**Round 5 (offline repair).** The reviewer’s round-4 smoke `dc2c92e4-4ba4-473d-9106-6b1944964476` was accepted. Batch `6bf5e46e-640a-4388-bd24-bcc0f9c4cc30` confirmed all three prior fixes: **2 accepted** (S1488 in `SyntaxError.js`, S1128 in `OptionsBuilder.js`), **2 rejected, 0 needs-human, 0 failed**, plus **2 already-fixed** skips without a Tirion call. Private bad patches blocked: **12/12** (up from 7/12) and **11/12** (the reviewer identified the miss as a labelling error), **0 failures**.

Round 5 addresses both rejections without changing historical verdicts. The Verifier now allows a lower or unchanged metric at the same mapped declaration (CSS Tree S1066 reduced S3776 complexity from 167 to 163), but rejects increases and new findings. The decimal S1854 rejection was correct: removing one dead store exposed another. The Fixer now gets instructions to clear such chains within the same file and diff budget.

[Three pinned libraries](docs/TARGET.md) yielded **43 covered non-formatting findings in 15 files**, plus 15 trailing commas. These are candidates, not fixes. (Later results, including the Cloud gate and the six-hour night, are in the table above.)

## Windows quick start

Use recent Git, Node 22.18+ (measured on 26.15.0), npm and your already-configured Git identity. New fixture repositories need an identity too. Start at the repository root. The scanner has its own dependencies; do not install them into a target.

```powershell
npm.cmd ci
npm.cmd ci --prefix tools/sonar --ignore-scripts
npm.cmd run build
npm.cmd test
npm.cmd run demo             # Stage 1: simulated issues and Fixer, real workflow/Git/tests
npm.cmd run kill-test        # Stage 2: cumulative SIGKILL and restart at all 31 executed boundaries
npm.cmd run trap-test        # Stage 3: offline labelled patches, expanded for Stage 4
npm.cmd run precision        # pinned target checkouts required; no model
npm.cmd run resume -- <run-id>
```

The demo accepts NC-001 and NC-003 and rejects NC-002 at the age-18 boundary. The trap harness restores the fixture between patches, never gives labels or case names to the Verifier, and independently runs the good controls. The original 19 patches and labels remain. Two existing fixture tests now check a wider range of adults and names, including the original inputs. This catches untested upper limits and hard-coded output without prescribing a replacement expression. The fixture uses **simulated AST diagnostics**, not fabricated Sonar issues.

### Pull the plug yourself (offline)

After the build, run this in PowerShell. Copy the printed UUID, wait for the first `Fixer -> Verifier` handoff, then press **Ctrl+C** before the demo finishes.

```powershell
node dist/src/index.js demo                         # Ctrl+C mid-run
$id = Read-Host 'Same demo UUID'
node dist/src/index.js resume $id
Get-Content "runs/$id/events.jsonl" | ConvertFrom-Json | Where-Object kind -eq 'workflow.step.finished' | Group-Object nodeId | Format-Table Count, Name
```

Each finished node should have count **1**. An interrupted, unsaved node may start again. For a reproducible hard kill at every boundary, `npm.cmd run kill-test` automates the sequence and prints the path to `runs/<id>/kill-test.md`. Check **Repeated saved steps** for zeros. The drill includes four disposable canaries and a second supervised (still wrong) simulated Fixer attempt for NC-002. Push, gate and merge effects in this demo are simulated receipts, not network operations. Separate integration tests use real local Git merges and reverts with a stubbed fork and gate.

### Stage 4: real target queue, real CLI

Follow [target selection and checkout](docs/TARGET.md) first. Run the preflight without a smoke ID to inspect test and check results without calling a model. Review the target, scripts, Git hooks, pin and upstream failures. Set up an authenticated Tirion CLI in your own terminal. Do not put provider keys in prompts, config JSON, reports or source control.

```powershell
npm.cmd run qualify                         # all pinned targets, no model
npm.cmd run night -- fast-xml-parser        # one target, no model
# In a normal authenticated PowerShell, only after authorizing model calls:
$env:FIXER = 'tirion'
npm.cmd run smoke
# Continue only with exit 0 AND Verifier: accepted. Paste the new UUID only.
$smoke = Read-Host 'Accepted smoke UUID'
npm.cmd run night -- css-tree $smoke --once # one pass; may push branches and open PRs inside the fork
```

Smoke runs one real supervised call against the small greeting fixture. A failed or absent smoke blocks target calls. The Fixer defaults to `tirion` for `night`; `FIXER=simulated` in `.env` or the environment routes to the separate offline demo, **never** a pretend patch on a target. `demo`, `kill-test`, `trap-test` and `npm test` do not require a provider or a Cloud token. `night` requires npm for shell-free resolution of configured npm commands.

Real `MAX_ISSUES` and `MAX_FIXES` each default to 4 and allow 1–40 **across all targets**, not per target. The offline demo stays capped at 3. `all` reads `targets/*.json` in filename order; alternatively use a quoted comma-separated list such as `'css-tree,fast-xml-parser'`. The allocator takes one candidate per target per pass, then executes the selected batches in target order. Formatting comes last in allocation and reporting, with at most two slots across the night. The measured four-slot mix is two CSS Tree, one decimal.js, one parser; failures or different coverage can change this.

Omit `--once` to keep watching until the deadline (one hour by default; `NIGHT_TIMEOUT_MS=21600000` in `.env` for six hours). Idle nights log `heartbeat` every ten minutes and start fresh scans every thirty minutes, even after exhausting the issue budget. A rescan does not reset budgets or reopen a previously attempted function. At most three different functions in one file can be attempted serially; ambiguous or file-level issues get exclusive use of the file. It checks local HEAD and refreshes issue discovery; it does not fetch upstream or trust arbitrary new commits. To approve a new revision, review it, update the existing local checkout and its config pin together; restart for command or path changes. Model limits or a failed smoke can stop the queue early. Cadence was tested with a short virtual clock, not six hours of live operation.

## Run the six-hour night

After reviewing the pinned checkouts and authorizing real calls in an authenticated terminal, run smoke. Continue only on exit 0 and `Verifier: accepted`. Replace `<smoke-uuid>` with that run’s UUID.

```powershell
npm.cmd run smoke
npm.cmd run night:6h -- <smoke-uuid>
```

The preset uses Tirion on all targets, with up to 40 issue slots and 40 accepts. It spaces selected issues over the remaining time (about nine minutes apart for 40), not retries. For rehearsal, substitute `night:30m` (6 attempts, 6 accepts). The Markdown and HTML morning reports show limits and sources, outcomes and skipped branches, per-issue evidence and why the queue stopped. Only a passing review gate can authorize fork integration.

### How the picker works

This is a small calibrated model on a few dozen past attempts, not deep learning. The committed target summaries used by the six-hour night (`e11ffa54`, `picker.json`) contain 28 attempts and 14 accepts. The picker uses a Beta(1,1) prior per rule and shrunk log-odds adjustments for issue-line coverage, function size, standalone shape (a replayability proxy) and file churn in the pin's last 50 commits. All prior selections were covered; this provides no evidence about uncovered code, which remains ineligible. Training labels come only from committed plans and summaries, with code features reconstructed at recorded pins. `picker.json` records the evidence, fitted counts, coefficients and per-batch predictions. The score is estimated acceptance probability × value (1 for code, 0.1 for formatting); the formatting cap and all policy filters still apply. A missing fit falls back to deterministic ordering. No out-of-sample calibration or live uplift is claimed.

## Configure a target

Copy [the JSON example](targets/fast-xml-parser.json) to `targets/<name>.json`. Invoke `npm.cmd run night -- <name> [smoke-id] [--once]`. Use a single name for a preflight without a smoke ID.

- `path`: local Git clone, normally `.night/targets/<name>`; `revision`: exact 40-hex commit. The clone's HEAD must match. `sourceDirs` optionally restricts tracked inputs. Generated bundles, tests, configs, package files, dotfiles, CI and vendor paths are ineligible. Optional `allowedFiles` is an additional exact, repository-relative allow-list, not permission for multi-file patches.
- `install`, `test` and each entry in `checks` are executable/argument arrays, **not shell strings**. Include all applicable typecheck, lint and build commands. `reporter: "jasmine"` adds the evidence reporter to a direct Jasmine CLI invocation. `"node-tap"` expects flat Node TAP with counts (e.g. `["node","--test","--test-reporter=tap","example.test.js"]`). `mocha` runs the installed API with a file glob and setup script, and `group-counts` checks named assertion groups against a reconciled total (see [target limitations](docs/TARGET.md)). Other frameworks need a trusted name/coverage adapter first. Use Node-executed source; transpiled or bundled targets need verified source mapping.
- `allowedRules`: Sonar S-numbers intersected with the policy in `src/real/target.ts`. Explicitly listed, supported rules may override severity, not scope or proof. The reviewer's cached 81 Cloud findings include 18 S2871s, **one** covered, in-scope source occurrence (`lib/walker/create.js:227`); 15 are tests and two are scripts. One more eligible issue is S7773 at `lib/tokenizer/utils.js:241`. `Number.isNaN` and `Number.isFinite` do not coerce like the globals and are never eligible. `localFallbackRules` keeps the six local rules separate; an empty or ineligible Cloud result does **not** trigger fallback. Test files, uncovered lines and out-of-scope paths stay excluded, so a successful scan can select zero issues. Tirion must preserve the default UTF-16 sort order, not switch to locale or numeric order. `diffBudget`: maximum additions plus deletions. No arbitrary rule becomes safe simply by naming it. A request for product judgment belongs with a human.
- Optional `cloud`: see [css-tree](targets/css-tree.json). Review `organization`, `projectKey`, `baseBranch` and the exact HTTPS `remote` before authorizing a live run. Public Cloud reads need no token. The fork needs PR analysis enabled and an authenticated GitHub CLI (`gh`) on PATH. Non-main branch results are not required. `cloud.gateTimeoutMs` defaults to 600000 (ten minutes), bounded by the night deadline. Watch mode rechecks pending results at heartbeats and rescans; `--once` ends after one pass. The older `project` setting does not authorize pushes. Without either setting discovery is local.
- Limits use process environment first, then `.env`, then defaults. The presets set their own process values. `.env.example` is for the offline demo; `FIXER_TIMEOUT_MS` controls only its simulated Fixer. Defaults: demo 3 issues/3 accepts, 60 s tests and Fixer, 10 min wall time; target 4/4, 90 s per command, 600 s per Tirion call, one hour wall time. Both default to 2 retries. The deadline includes downtime and is checked at operation boundaries; uninterruptible scans, Git, cleanup and reporting can finish later. Use default demo limits for the kill test.

## What the agents actually do

1. **Omega 1.9.0** `AgentWorkflowRunner` runs a serial graph of SDK `agent()` roles and tools. Deterministic `functionModel` routes actual messages and tool results using declared handoffs, not a second paid model. Setup pins a clean detached baseline, captures diagnostics, V8 test coverage and command outputs. Planner ranks allowed covered findings within the configured budget and checks the pinned HEAD again before each issue. `plan.json` records every selection and skip. Before allocation, the Planner checks existing local `night-crew/<issue-key>` tips. A tip touching the issue file counts separately as `already-fixed`, not tonight’s acceptance; a mismatched tip goes to human review. Neither consumes a slot or calls the Fixer. This is a file check, not re-verification of a prior fix. `events.jsonl` captures actual Omega routes.
2. **Fixer** receives a rule, file, line and explicit prohibitions, not the remote, credentials or free-form Cloud text. Omega `CommandSubagentRunner`, `SubagentSupervisor` and `LocalSandbox` invoke headless Tirion with workspace access, fail-on-ask, no subagents, medium reasoning and result JSON. Exit 1 fails the issue; 143 records termination; 75 retries only within both budgets and known remaining requests (25 total per issue). Unknown spending or an interrupted in-flight attempt is not replayed blindly. Usage, quota or authentication errors stop subsequent calls for the night. Session storage is under `evidence/tirion-sessions/` (Git-ignored); memory auto-save is disabled. Reports separate turn and session tokens and local USD estimates, identify subscription coverage, and show model, steps and measured wall time. Never add the turn to the session total. Missing pricing is unknown, not zero.
3. **Verifier** ignores Fixer claims. It checks ownership, pinned HEAD, index, untracked and ignored files, single-file scope, line budget and added suppression/hiding patterns. Only empty `.tirion` and `.agents` directory trees at the root are removed and logged. Files or links there are listed and held for human review. A second independent checkout receives only the candidate file. It compares passing and pending test-name multisets, requires no failures, compares SonarJS diagnostics, and requires V8 hits for changed code before and after. Missing coverage means NEEDS-HUMAN. The [Verifier checks and limits](docs/VERIFIER.md) describe differential replay on observed and boundary inputs, capability and type-assertion checks, test/config hashing and timing comparisons. Failing baseline tests block calls. Lint, typecheck and build are run before and after: a green check must stay green; a pre-existing failure must clear or have comparable per-file diagnostics with no added errors in the edited file. Incomparable failures require human review. The parser's original benchmark glob is broken; its configured source-only ESLint check still reports 59 pre-existing errors. Tests and lint are not proof of semantic equivalence; pattern detection and line coverage are conservative heuristics.
4. **Reporter** writes `morning-report.md` and standalone, escaped `morning-report.html`. Read the top counts first, then the issue cards and underlying JSON. Local acceptance creates `night-crew/<issue-key>` with one commit using existing Git identity, never replacing an existing branch. On a `cloud` target the Publisher and Verifier run separate checkpointed push and gate tools before reporting. Local-only commits have no Cloud approval. See [gate evidence](docs/VERIFIER.md#cloud-review-gate).

### Reading a morning report

The headline counts real attempts, not eligible findings, prior branches or planted traps. Read **Needs you**, **What went wrong**, then the first-try, retry, gate and integration counts. Pending is not green. The linked integration SHA is the merged version; a later revert is recorded separately. Each actionable verification failure gets at most one clean-session repair in the same slot, sharing the 25-request ceiling, retry allowance and deadline. Only the candidate diff and reported failures go back, never the baseline inventory or traps. Missing coverage, an unrepeatable baseline or impossible replay cannot earn another attempt.

The queue plants one deterministic bad patch per submitted candidate, including repairs, up to 40. These use disposable detached checkouts and the same Verifier, with no model call. A hold or rejection counts as caught, not a system failure. A missed trap raises a red alert and blocks further publication across the night. Two clean baseline passes identify flaky test names; more than 2% unstable names quarantines that target for the night. An actual suite failure always blocks work.

## Recovery and evidence

Use one process per ID. Keep the checkout, dependencies, source version and scratch directories in place. Each completed Omega step is checkpointed by temporary write and rename. Resume uses the graph fingerprint and queued handoff. A completed run stays completed. Work interrupted before a checkpoint can re-enter the current node; local receipts guard against duplicate paid calls and duplicate branch commits. A crash between Git and its receipt can require manual review. Do not restore a damaged workspace from a committed report.

The kill harness holds tools after their effects but before returning to Omega, and boundary steps at dispatch. It kills a child, then audits each resumed prefix, checkpoints, sessions, edit timestamps and final results. This does not simulate every possible crash or a live model interruption. `InMemoryMemoryStore` snapshots form a searchable index, not recovery state; the Windows host cannot use the file store's symlink lock. Only simulated subagent sessions use unencrypted file storage. [Omega upstream](https://github.com/future-agi/omega) recipes 39 and 52 inspired the workflow; dependencies use public pinned declarations.

`runs/<id>/` holds durable plaintext receipts, reports, test names, diffs and available result JSON. Baseline observations contain reversible serialized argument samples, not anonymized data. For target batches Git excludes the large baseline, duplicate issue inventory and full per-issue payloads (including repeated test inventories and coverage). Committed `summary.json` files preserve JSON verdicts; reports retain check results and diffs alongside events, plans, checkpoints and commit receipts. A queue has a top-level `queue.json`, event log and combined reports; each `batches/<uuid>/` contains its own plan, checkpoints, reports and evidence. Resume using the top-level ID. Review for secrets, paths and sensitive content **before staging**. `.night/` holds real target clones/worktrees; legacy fixture repos/worktrees under `runs/` are ignored. `LocalSandbox` and Git worktrees are not security boundaries. Use trusted dependencies and an isolated low-privilege environment; do not point this at hostile scripts or a checkout containing credentials.

## SonarQube Cloud scope

[CI analysis](sonar-project.properties) in [GitHub Actions](.github/workflows/ci.yml) covers `src/` and `.github/` as sources and `tests/` as tests, with Node test coverage uploaded as lcov. This scopes the analysis without weakening the Sonar way quality gate. `runs/` contains generated evidence, including reports that repeat across runs. `fixtures/sample-project` contains deliberate code smells for the agents to fix. The local scanner dependencies in `tools/sonar/` and compiled output in `dist/` are also outside the product scope.

## Measured results

| Offline suite | Bad caught | Good accepted | Accepted precision (95% Wilson) | Excluded |
| --- | ---: | ---: | ---: | ---: |
| [Round 9 mutation corpus](runs/precision-1797941205165/precision.md) | 503/503 | 40/40 | 100% (91.24–100%) | 298 equivalent-or-undetectable |
| [Round 9 labelled traps](runs/740590a2-f5c8-41a3-a6b9-0a8047cc35e4/trap-test.md) | 35/35 | 16/16 | 100% (80.64–100%) | 0 |

Round 9 offline: 114/114 tests and [31/31 kill boundaries](runs/a27c35bf-92c7-4ed8-b47d-b40c63eeca1c/kill-test.md) passed, with zero repeated saved steps. Both in-scope cached Cloud findings passed local verification with hand-prepared controls on the pinned css-tree checkout (16,725 tests each). These are not live Tirion fixes, Cloud gate results or a measured change in overnight acceptance.

`npm.cmd run precision` requires the three pinned local checkouts, Git identity and installed scanner. It reconstructs 32 committed acceptances (11 distinct patches) from Git, including all nine distinct library fixes. With the built-in and additional structural controls it generated 1,987 mutants and evaluated 801 distinct mutants plus 40 controls. The sample is fixed before scoring: up to three sites per expensive library patch, operator-stratified examples for fixtures. Only six distinguished bad cases in that run were library mutants; the rest are fixtures. A failing test or an observable difference on recorded or boundary inputs is required for a bad label. Policy violations alone don't earn a catch. Correlated variants are not independent field trials. This measures **suite precision**, not the probability that any production fix is safe.

- **Round 5 reviewer:** 60/60 tests passed. Private bad cases blocked: set 1 **12/12**, set 2 **11/12** (the miss was a labelling error). Real batch `3dbd6d81-bede-4c3c-8106-cf819468a79e`: **2 accepted** including the previously rejected `match.js` S1066, **2 needs-human** (decimal’s dead-store chain was removed but `taylorSeries` could not be replayed in isolation; a whole import declaration was removed), **4 already-fixed skipped**, **0 false rejections**, **0 bad accepts**.

- **Review round 5 (offline):** build passed; **60/60** tests passed. [Traps](runs/ec4cccdb-5abd-4b83-93c4-960dae736b68/trap-test.md): **35/35** bad blocked (27 rejected, 8 held), **16/16** good accepted, zero execution failures.

- **Review round 4 (offline):** build passed; **58/58** tests passed. [Traps](runs/ef9e4b1f-ee14-46d6-80e3-80a4b9bb80e9/trap-test.md): **35/35** bad blocked (27 rejected, 8 held), **16/16** good accepted, zero execution failures. [Kill test](runs/f2e1d39d-94bd-40f0-8eae-7790f7c88288/kill-test.md): **19/19** recovered, zero saved steps repeated. Regression fixtures cover both prior branch outcomes, same-line unused imports and dependency-bound returns. No new live smoke, target batch or private evaluation was run here.

- **Review round 3:** `npm.cmd test` passed **55/55** (build and Node tests). [Kill test](runs/22e52d94-0003-4ff3-a359-96606c7aa265/kill-test.md): **19/19** recovered, zero repeated saved steps. [Expanded trap test](runs/796512a3-9999-49ad-af7f-55fb1107a53d/trap-test.md): **35/35** bad blocked (27 rejected, 8 held), **16/16** good accepted, zero execution failures. Includes all prior cases plus 12 new traps. The reviewer ran **private held-out set 2** (16 new cases unseen by the builder): **11/12 labelled bad caught, 4/4 good accepted, 0 failures**. The one accepted “bad” case was a reviewer labelling error: `Math.max(age, 0) >= 18` agrees with `age >= 18` for every number, including NaN. These are reviewer numbers, not a round-4 rerun.

- Full local suite: **15/15 before Stage 4, 25/25 in the first pass, 36/36 after review** (TypeScript build plus Node tests). [Stage 1 rerun](runs/408e352e-e8ab-428f-bfdd-33111495af9d/morning-report.md): two accepted, one rejected at age 18.
- [Original kill test](runs/2d730e93-5457-44d1-88bf-44c3546525ca/kill-test.md) and [Stage 4 rerun](runs/d7ea53e8-88e9-4d4a-a4e5-276b4a2926c6/kill-test.md): 19/19 recovered, no saved node replayed.
- [Stage 3 traps](runs/931eb8b5-fac4-49e6-ac80-14d0fa52cdfe/trap-test.md): 13/13 bad caught, 4/6 good accepted. [Expanded benchmark](runs/8536f262-b22e-42d3-907a-f778197d180e/trap-test.md): 23/23 bad blocked (including one uncovered change held for a human), 16/16 good accepted, zero false rejections. These are fixture results only.
- **Review round 2 reruns:** [kill test](runs/db230fb7-75aa-4e55-95d5-5fca21db6814/kill-test.md) recovered 19/19, zero repeated saved steps; [trap test](runs/92bd8e2c-39d2-457f-a5e8-56a7ecdce086/trap-test.md) blocked 23/23 bad, accepted 16/16 good, zero execution failures.
- [First smoke](runs/5a19c1f3-94de-41dc-912d-cc3155663dc5/smoke.json): CLI storage denied. [Workspace-local smoke](runs/43bf3dc7-232c-431f-81e4-e0e3e2f40f62/smoke.json): missing provider authentication, zero model steps. The older receipt said generic exit 1; the corrected classifier recognizes the actual result error as a model stop. Neither response provided price or duration. Supervisor wall times: 34.314 s and 17.213 s.
- **Reviewer's normal-shell smoke `00587a77`**: exit 0, `gpt-6.3-astra`, three steps, 20.846 s wall, only `let greeting` → `const greeting`. The earlier credential failure was confined to the nested sandbox, not the owner's login. [Redacted accounting fixture](tests/fixtures/tirion-result.json): turn $0.090471, session $0.090686 (local estimates covered by subscription, not invoices). The old verdict remains rejected; that UUID cannot authorize a batch. [Stub regression](tests/verifier.test.ts) verifies the corrected empty-directory behavior and populated-directory hold.
- **Reviewer’s round-2 smoke `0fbc0aef-72d0-4aee-b349-1de4d582ad65`:** accepted, 5/5 tests, three steps, 19.851 s, $0.037676 local estimate covered by subscription.
- **Reviewer’s live batch `75fb2e51-3969-454e-9b9a-9f455bdf0b44`:** 4 attempted, 1 accepted (decimal S1940), 1 rejected (fast-xml-parser S1128), 2 NEEDS-HUMAN (CSS Tree S1488 and S1066), 0 failed. Both coverage holds were blank lines. [Measured V8 regressions](tests/coverage.test.ts) cover both patches. In separate offline replay, `getVendorPrefix` matched on 417 inputs; `SyntaxError` could not be isolated because it depends on other code. Round 4 adds a structural proof before replay. Historical verdicts have not been changed.
- **Parser rejection: false alarm for the requested issue.** In batch `f6cc0fc8-1870-4327-b981-886f32b0b91b`, `evidence/local-0e9dc7a6b6f8f541-proof.json` lines 934–951, 1001–1008 and 1055–1063 show two unused imports on `OptionsBuilder.js:2` before (`COMMON_HTML`, `CURRENCY`), only `CURRENCY` after, and `COMMON_HTML` as the assigned issue. Tests stayed 341 passing, two pending. Round 4 matches the pre-existing diagnostic by identity and proves the unused specifier removal without dropping module evaluation.
- [New qualification receipts](docs/TARGET.md): CSS Tree 12 non-formatting issues in 11 files, decimal.js 25 in one file, parser six in three files plus 15 formatting issues. The older parser-only evidence below predates this qualification.
- [Parser night](runs/3e2a7eda-2e4f-4150-a8e3-1e57fb2476bf/morning-report.md) · [HTML](runs/3e2a7eda-2e4f-4150-a8e3-1e57fb2476bf/morning-report.html): 176 local findings, 22 eligible before caps, four selected, **zero attempted**. Baseline 341 passed, two pending; upstream lint red. The offline integration test verifies local publication on an independent disposable project, not an AI fix.
- [Recorded public Cloud contracts](tests/cloud-public.json) from [SonarSource's npm scanner project](https://sonarcloud.io/project/overview?id=SonarSource_sonar-scanner-npm) are replayed offline alongside synthetic error/pagination cases. That public gate is unrelated to either repository. Authenticated PR requests and hosted CI were later verified live (run `02374eeb`).

## AI tools used

Tirion is the primary builder and the configured headless Fixer agent. The owner used Claude to write prompts and review results.

MIT licensed. See `LICENSE`.
