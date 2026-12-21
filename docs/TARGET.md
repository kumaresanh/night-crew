# Stage 4 target: fast-xml-parser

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

[Typecheck and bundle passed, lint failed](../runs/3e2a7eda-2e4f-4150-a8e3-1e57fb2476bf/baseline-checks.json): ESLint exits 2 because `benchmark/**/*.js` has no match. This is not bypassed. No fix can be locally accepted while that check fails. Resolve upstream or review a new pin and repeat qualification before a paid night. The [report](../runs/3e2a7eda-2e4f-4150-a8e3-1e57fb2476bf/morning-report.md) records an independent stop: the supervised smoke had no authenticated provider. No model-produced parser patch was evaluated.
