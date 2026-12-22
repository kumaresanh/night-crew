# Night Crew — morning report (simulation)

Simulation: 2 of 3 attempts accepted; 0 integrated with both gates green.

Needs you
- None.

What went wrong
- NC-002: Post-fix tests failed or incomplete: admission includes age 18

Numbers
Attempted 3 · Accepted 2 · Accepted on first try 2 · Accepted on retry 0 · Held 0 · Rejected 1 · Failed 0
Canaries: 4 planted, 4 caught (rejected or held), 0 accepted
Merged after the gate 0 (confirmed green) · Gate pending 0

- Run: 9347aad5-c010-4893-9f65-25e3c7ad8543
- Started: 2026-12-22T18:49:23.161Z
- Finished: 2026-12-22T18:50:18.447Z
- Limits: MAX_ISSUES=3 (default) · MAX_FIXES=3 (default) · MAX_RETRIES=2 (default) · FIXER_TIMEOUT_MS=60000 (default) · TEST_TIMEOUT_MS=60000 (default) · NIGHT_TIMEOUT_MS=600000 (default)
- Issues attempted: 3
- Baseline: `ac7857026c4c37b3d3c904266c310ce9189045aa`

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
