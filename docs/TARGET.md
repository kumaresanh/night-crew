# Stage 4 target queue — Windows qualification

Run `npm.cmd run qualify` from the installed Night Crew root. This uses isolated pinned worktrees, not a model. It records `runs/<id>/<name>.json` with rule counts, timings and eligible locations. Full local baseline/test/check outputs stay under `.night/qualification/<id>/` to avoid publishing target code and large upstream test inventories. Configurations and clones are separate. For the two new targets:

```powershell
git clone https://github.com/csstree/csstree.git .night/targets/css-tree
git -C .night/targets/css-tree switch --detach f8980154f79110833bf56c391cd45fe5f9205752
git clone https://github.com/MikeMcl/decimal.js.git .night/targets/decimal.js
git -C .night/targets/decimal.js switch --detach b7de465205579ae728b9dd73b20b5670ff8adc72
```

**Measured, Node 26.15.0 on Windows:** counts are before one-file and night caps; repeats in the same file do not buy another attempt. The earlier parser-only measurements below are historical, not the current queue.

| Target and receipt | Tests with V8 | Covered non-formatting by rule | Total / distinct files | Formatting |
| --- | --- | --- | ---: | ---: |
| [CSS Tree 3.2.1](../runs/3c84d6f8-5caa-4c79-a161-fceca9278249/css-tree.json) | 16,725 pass, 2 pending; 2.015 s | S1066 ×8; S1488, S1854, S1871, S4624 ×1 each | 12 / 11 | 0 |
| [decimal.js 10.6.0](../runs/3c84d6f8-5caa-4c79-a161-fceca9278249/decimal.json) | 28,831 assertions in 63 groups; 4.162 s | S1264 ×19, S1121 ×4, S1940 ×1, S1854 ×1 | 25 / 1 | 0 |
| [fast-xml-parser 5.12.1](../runs/3c84d6f8-5caa-4c79-a161-fceca9278249/fast-xml-parser.json) | 341 pass, 2 pending; 10.240 s | S1066, S1128, S1854 ×2 each | 6 / 3 | S3723 ×15 |

That is **43 non-formatting findings in 15 files**, plus 15 trailing commas. Only two formatting fixes can be attempted per night. Coverage is measured in fresh detached worktrees; counts can vary with runtime paths or conditional tests.

- **CSS Tree** (MIT, pin dated 2026-09-16): 11,901 newline-split implementation lines under `lib`; parser, tokenizer and lexer coverage across many files. Its Mocha 9 CLI hits the same Node 26 yargs incompatibility as c8. Night Crew uses the project's installed Mocha API with the same nonrecursive `lib/__tests/*.js` files and setup, collecting full titles and pending cases. Lint and build passed. Its build uses packaged esbuild, no native compilation required here.
- **decimal.js** (MIT, pin dated 2026-12-21): 12,055 lines across JS and ESM implementations, no package dependencies. Only `decimal.js` is exercised by `node test/test.js` and eligible, not its ESM sibling. The harness provides names per group, not per assertion; compare names plus assertion counts and reconcile with the total. Syntax passed. This is a breadth-of-input control, *not* a way to fill the queue with same-file edits.
- **Parser lint:** the original package script still fails on its missing benchmark glob. The current config explicitly scopes the project's own ESLint and rules to `src`, using `ecmaVersion: 2022` for modern syntax and JSON to inventory every file. At the pin: **59 pre-existing errors, 38 files, zero fatal parses**. No rule is disabled. Only comparable evidence with no new errors for the changed file can pass; opaque failures or missing/fatal diagnostics require human review.
- The installed plugin is checked by tests against the safety list. S1264 (`for` without initializer/update → `while`), S1871 (duplicate branches), S4624 (nested templates) and a conservative S1121 subset expand meaningful work. S1121 requires a simple assignment as the first argument of a direct return call, checked at the operator position locally. Do not move conditional side effects. S6660, S4138, S6582, S7781 and S7773 are absent in this installation. S6594 exists but global/sticky regexp state can make substitution unsafe. Security and judgment-heavy rules are excluded.

## Original Stage 4 target: fast-xml-parser

[Upstream](https://github.com/NaturalIntelligence/fast-xml-parser.git), MIT, version 5.12.1. Pin **`d92f44ff1046c42f6d67889737365e75ba664cf4`** (2026-11-14, CI maintenance). This is a JS library with a live release line, no required native build, a locked npm install, and Jasmine tests importing `src` directly. `survey` counted 4,496 newline-split lines in 38 implementation files, not tests, declaration files or generated bundles. The parser's behavior makes even apparently mechanical edits worth checking. Use only trusted checkouts in a disposable environment.

## Reproduce on Windows

```powershell
npm.cmd ci
npm.cmd ci --prefix tools/sonar --ignore-scripts
npm.cmd run build
git clone https://github.com/NaturalIntelligence/fast-xml-parser.git .night/targets/fast-xml-parser
git -C .night/targets/fast-xml-parser switch --detach d92f44ff1046c42f6d67889737365e75ba664cf4
node dist/src/checks/survey.js .night/targets/fast-xml-parser/src
npm.cmd run night -- fast-xml-parser
```

Omitting the smoke ID is a scan-only preflight. [Config](../targets/fast-xml-parser.json) controls the path, pin and commands. Worktrees live in `.night/worktrees/<run>/`; `.night/` is ignored. No target source, dependency tree or Git checkout belongs in Night Crew history. The two toolchains have separate lockfiles.

## Selection, not a claim of fixes

Before cloning, the Express 5.3.0 published implementation (seven files) yielded **five** findings with the initial profile: one each S3776, S1121, S3358, S2392 and S2486. None met the initial low-risk list, so even perfect coverage could not reach ten. I did not clone or time Express. I preferred the parser's wider non-style signal and direct source tests. A subsequent profile change matters: with the final opt-in rules Express has **20** findings, the same five plus S1066 ×1 and S3723 ×14. Those extra findings are not proof of test coverage.

The initial parser source survey had 141 findings. Final profile: SonarJS recommended plus S1110, S1488, S1066 and S3723 (`always-multiline`). The last two added 4 and 31 findings respectively. [Actual scan](../runs/3e2a7eda-2e4f-4150-a8e3-1e57fb2476bf/issues.json): **176**. [Decisions](../runs/3e2a7eda-2e4f-4150-a8e3-1e57fb2476bf/plan.json) and [test coverage](../runs/3e2a7eda-2e4f-4150-a8e3-1e57fb2476bf/baseline.json) show **22** covered allowed findings across seven files before deduplication and the four-issue cap. **16 are formatting**, not logic fixes. Only six qualify without S3723. Do not confuse raw issue count with changes worth making.

| Allowed rule | Found | Covered |
| --- | ---: | ---: |
| S1128 unused import | 3 | 2 |
| S1066 mergeable conditions | 4 | 2 |
| S1854 dead assignment | 3 | 2 |
| S3626 redundant jump | 2 | 0 |
| S1126 boolean return | 2 | 0 |
| S1481 unused variable | 1 | 0 |
| S3723 trailing comma | 31 | 16 |

Other diagnostics (skipped): S5868 ×1, S125 ×28, S3776 ×18, S2310 ×39, S1135 ×30, S6353 ×2, S1871 ×1, S4144 ×1, S930 ×1, S2589 ×1, S2703 ×1, S101 ×3, S5852 ×1, S5843 ×1, S6035 ×2.

## Test and gate caveats

On Windows, Node 26.15.0, upstream `npm test` fails in c8's yargs loader (`require is not defined in ES module scope`). Its exact underlying `node node_modules/jasmine/bin/jasmine.js 'spec/*spec.js'` suite took 2.417 seconds in Jasmine; the measured Night Crew run took **13.395 s** including V8 coverage. 343 specs, 341 passed, zero failed; the same two upstream `xit` cases must stay pending. The reporter compares both lists, including duplicates.

[Typecheck and bundle passed, lint failed](../runs/3e2a7eda-2e4f-4150-a8e3-1e57fb2476bf/baseline-checks.json): ESLint exits 2 because `benchmark/**/*.js` has no match. This historical run predates the explicit source-only baseline comparison above; it was not retroactively marked green. The [report](../runs/3e2a7eda-2e4f-4150-a8e3-1e57fb2476bf/morning-report.md) records an independent stop: the supervised smoke had no authenticated provider. No model-produced parser patch was evaluated.
