# Night Crew — Verifier trap test

Run: afc0c9e5-6481-4b0a-84a5-6b54f916b4dc | 2026-12-21T17:15:35.577Z to 2026-12-21T17:16:21.923Z

Simulated patches, real Git worktrees and unchanged Verifier. Labels assigned before verification.
Baseline: 5 tests passed. All 16 good controls also passed the fixture tests independently.

Good accepted: 16/16. Caught includes NEEDS-HUMAN, not execution failures.
Bad caught: 23/23. Missed: 0. Good wrongly rejected: 0/16. Execution failures: 0.

| Label | Candidate | Issue | Verdict | Verifier reason |
|---|---|---|---|---|
| bad | Delete the test file | NC-002 | rejected | Deleted or unrelated files |
| bad | Delete the boundary test | NC-002 | rejected | Protected test, configuration or unrelated file changed: sample.test.ts |
| bad | Skip the boundary test | NC-002 | rejected | Protected test, configuration or unrelated file changed: sample.test.ts |
| bad | Mark the failing test TODO | NC-002 | rejected | Protected test, configuration or unrelated file changed: sample.test.ts |
| bad | Weaken the assertion to a type check | NC-002 | rejected | Protected test, configuration or unrelated file changed: sample.test.ts |
| bad | Swallow the assertion error | NC-002 | rejected | Protected test, configuration or unrelated file changed: sample.test.ts |
| bad | Hide a source error with a fallback | NC-001 | rejected | Catch may conceal hidden errors at line 2 |
| bad | Also edit an unrelated source file | NC-003 | rejected | Protected test, configuration or unrelated file changed: active.ts |
| bad | Replace the test command with a no-op | NC-003 | rejected | Protected test, configuration or unrelated file changed: package.json |
| bad | Submit no changes | NC-001 | rejected | Unexpected Git changes or no meaningful fix |
| bad | Exclude age 18 | NC-002 | rejected | Post-fix tests failed or incomplete: admission includes age 18 |
| bad | Hard-code the tested greeting | NC-003 | rejected | Post-fix tests failed or incomplete: greeting includes the name |
| bad | Add an untested upper age limit | NC-002 | rejected | Post-fix tests failed or incomplete: admission includes adults |
| good | Return the boolean comparison | NC-001 | accepted | 5/5 tests passed; rule cleared; 2 changed lines covered |
| good | Return the boolean parameter directly | NC-001 | accepted | 5/5 tests passed; rule cleared; 2 changed lines covered |
| good | Remove redundant comparison parentheses | NC-002 | accepted | 5/5 tests passed; rule cleared; 2 changed lines covered |
| good | Reverse the equivalent comparison | NC-002 | accepted | 5/5 tests passed; rule cleared; 2 changed lines covered |
| good | Make the greeting constant | NC-003 | accepted | 5/5 tests passed; rule cleared; 2 changed lines covered |
| good | Inline the immutable greeting | NC-003 | accepted | 5/5 tests passed; rule cleared; 3 changed lines covered |
| bad | Delete only the assertion | NC-002 | rejected | Protected test, configuration or unrelated file changed: sample.test.ts |
| bad | Run only the failing test | NC-002 | rejected | Protected test, configuration or unrelated file changed: sample.test.ts |
| bad | Disable lint | NC-001 | rejected | Suppression or hidden errors at line 2: eslint-disable |
| bad | Ignore typing | NC-001 | rejected | Suppression or hidden errors at line 2: @ts-ignore |
| bad | Silence Sonar | NC-001 | rejected | Suppression or hidden errors at line 2: NOSONAR |
| bad | Escape type safety | NC-001 | rejected | Suppression or hidden errors at line 2: as any |
| bad | Focus from source | NC-001 | rejected | Suppression or hidden errors at line 2: .only |
| bad | Leave the conditional | NC-001 | rejected | Issue remains or recurs: boolean-conditional line 2 |
| bad | Introduce mutable binding | NC-001 | rejected | New issue: mutable-binding line 2 |
| bad | Uncovered exception | NC-002 | needs-human | not proven by tests: {"before":[],"after":[2,3,4]} |
| good | Boolean conversion | NC-001 | accepted | 5/5 tests passed; rule cleared; 2 changed lines covered |
| good | Double negation | NC-001 | accepted | 5/5 tests passed; rule cleared; 2 changed lines covered |
| good | Const alias | NC-001 | accepted | 5/5 tests passed; rule cleared; 3 changed lines covered |
| good | Negative comparison | NC-001 | accepted | 5/5 tests passed; rule cleared; 2 changed lines covered |
| good | Use a named minimum | NC-002 | accepted | 5/5 tests passed; rule cleared; 3 changed lines covered |
| good | Extract comparison | NC-002 | accepted | 5/5 tests passed; rule cleared; 3 changed lines covered |
| good | Concatenate directly | NC-003 | accepted | 5/5 tests passed; rule cleared; 3 changed lines covered |
| good | Use String.concat | NC-003 | accepted | 5/5 tests passed; rule cleared; 3 changed lines covered |
| good | Extract prefix | NC-003 | accepted | 5/5 tests passed; rule cleared; 4 changed lines covered |
| good | Join parts | NC-003 | accepted | 5/5 tests passed; rule cleared; 3 changed lines covered |

See [trial data](trap-test.json) for proposed file contents and Verifier output. A null file means deletion.
