# Night Crew — morning report (simulation)

- Run: c1b1489d-2a0e-4f37-8d59-9ea52627d116
- Started: 2026-12-21T23:21:18.587Z
- Finished: 2026-12-21T23:23:07.354Z
- Limits: MAX_ISSUES=3 (default) · MAX_FIXES=3 (default) · MAX_RETRIES=2 (default) · FIXER_TIMEOUT_MS=60000 (default) · TEST_TIMEOUT_MS=60000 (default) · NIGHT_TIMEOUT_MS=600000 (default)
- Issues attempted: 3
- Baseline: `4dd9bb00fc08aef9f55b79c943af8327344698c9`

## Locally verified
- [NC-001](evidence/NC-001.json) (`night-crew/NC-001`): 5/5 tests passed; rule cleared; 2 changed lines; executable lines covered
- [NC-003](evidence/NC-003.json) (`night-crew/NC-003`): 5/5 tests passed; rule cleared; 2 changed lines; executable lines covered

## Rejected
- [NC-002](evidence/NC-002.json) (`night-crew/NC-002`): Post-fix tests failed or incomplete: admission includes age 18

## Needs human
None.

## Failures
None.

## Human review
Investigate NC-002.

Simulated issues and Fixer; real local checks. No production approval.

- SonarQube: Not run — simulation.
- Merge status: Nothing merged.
