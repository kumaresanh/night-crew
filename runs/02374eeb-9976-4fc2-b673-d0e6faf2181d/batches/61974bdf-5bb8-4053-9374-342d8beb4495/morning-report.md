# Night Crew · real target · cloud


```text
Night Crew: 2 of 2 attempts accepted; 2 integrated with both gates green.

Needs you
- None.

What went wrong
- No failed, rejected or held candidates.

Numbers
Attempted 2 · Accepted 2 · Accepted on first try 2 · Accepted on retry 0 · Held 0 · Rejected 0 · Failed 0 · Already-fixed 0 · Branch needs-human 0
Canaries: 2 planted, 2 caught (rejected or held), 0 accepted
Merged after the gate 2 (confirmed green) · Gate pending 0

Picker: 11/24 past proven accepts · top log-odds adjustments: low file churn -0.095 (n=11), standalone 0.063 (n=2), nested or method -0.038 (n=6), small function 0.038 (n=3)
Limits: MAX_ISSUES=4 (default) · MAX_FIXES=4 (default) · MAX_RETRIES=2 (default) · FIXER_TIMEOUT_MS=60000 (default) · TEST_TIMEOUT_MS=90000 (default) · NIGHT_TIMEOUT_MS=3600000 (default)
Model limit: not reported · Queue complete
37 findings · 2 selected · 16725 passed / 0 failed / 2 pending
Baseline lint: PASS
Baseline build: PASS
Real Tirion only; no simulated fixes.
SonarQube Cloud gates every fix through a pull request inside our fork; Night Crew merges only into night-crew/integration after the PR gate is OK at the exact commit; it never merges the PR itself or touches upstream.
61974bdf-5bb8-4053-9374-342d8beb4495 · ebdf575e2f924940324ad1db60c05382d2fa6c65 · 2026-12-22T15:43:55.984Z → 2026-12-22T15:52:35.497Z
```


[All selection decisions](plan.json)

## AaKcd4_JgA11NSt9Tf4P · S7773 · lib/tokenizer/utils.js:241 · accepted · gate passed
[GitHub](https://github.com/kumaresanh/csstree/tree/night-crew/AaKcd4_JgA11NSt9Tf4P) · [SonarQube Cloud](https://sonarcloud.io/summary/new_code?id=kumaresanh_csstree&pullRequest=3) · [Review PR #3](https://github.com/kumaresanh/csstree/pull/3) · [Integration PR #4](https://github.com/kumaresanh/csstree/pull/4) · [Integration branch](https://github.com/kumaresanh/csstree/tree/night-crew/integration) · [Integration commit](https://github.com/kumaresanh/csstree/commit/1bdf5c46b2641bea37bece023d32791137d1b7dd) · [Integration gate](https://sonarcloud.io/summary/new_code?id=kumaresanh_csstree&pullRequest=4)
```text
Issue source: cloud · AaKcd4_JgA11NSt9Tf4P
Prefer `Number.parseInt` over `parseInt`.
16725/16725 tests passed; rule cleared; 2 changed lines; executable lines covered
Rule proof: Local TypeScript AST + SonarJS: reproduced before and cleared after
Tests: 16725 passed / 0 failed / 2 pending → 16725 passed / 0 failed / 2 pending
Changed lines: {"added":[241],"removed":[241]} (removed: baseline; added: post-fix)
PASS Baseline: pass
PASS Fixer artifacts: pass
PASS Scope: pass
PASS Diff budget: pass
PASS Capabilities: pass
PASS Type assertions: pass
PASS Hiding: pass
PASS Test integrity: pass
PASS Performance: pass
PASS Tests: pass
PASS Test identities: pass
PASS lint: pass
PASS build: pass
PASS Rule rescan: Local TypeScript AST + SonarJS: reproduced before and cleared after
PASS Coverage: pass
PASS Exact parser replacement: pass
PASS Behaviour identity: structural: unshadowed Number parser
PASS Integrity: pass
Tirion: done; gpt-6.3-astra; 4 steps; 30518 ms wall
Session: 43316 input, 356 output, 39019 cached input tokens; $0.064222 (local estimate, covered by subscription)
Turn: 43316 input, 356 output, 39019 cached input tokens; $0.064222 (local estimate, covered by subscription)
Branch: night-crew/AaKcd4_JgA11NSt9Tf4P 23f079a65b34f85687b31df523058afa4952ffcc
Gate: gate passed · PR #3
Integration: 1bdf5c46b2641bea37bece023d32791137d1b7dd · gate passed · revert none

diff --git a/lib/tokenizer/utils.js b/lib/tokenizer/utils.js
index c131ec5..47b4038 100644
--- a/lib/tokenizer/utils.js
+++ b/lib/tokenizer/utils.js
@@ -238,7 +238,7 @@ export function decodeEscaped(escaped) {
     }
 
     // Interpret the hex digits as a hexadecimal number.
-    let code = parseInt(escaped, 16);
+    let code = Number.parseInt(escaped, 16);
 
     if (
         (code === 0) ||                       // If this number is zero,
```


## AaKcd4_fgA11NSt9Tf4n · S2871 · lib/walker/create.js:227 · accepted · gate passed
[GitHub](https://github.com/kumaresanh/csstree/tree/night-crew/AaKcd4_fgA11NSt9Tf4n) · [SonarQube Cloud](https://sonarcloud.io/summary/new_code?id=kumaresanh_csstree&pullRequest=5) · [Review PR #5](https://github.com/kumaresanh/csstree/pull/5) · [Integration PR #4](https://github.com/kumaresanh/csstree/pull/4) · [Integration branch](https://github.com/kumaresanh/csstree/tree/night-crew/integration) · [Integration commit](https://github.com/kumaresanh/csstree/commit/81f449f9ef52086f0bb7e85a15c5140b68d30304) · [Integration gate](https://sonarcloud.io/summary/new_code?id=kumaresanh_csstree&pullRequest=4)
```text
Issue source: cloud · AaKcd4_fgA11NSt9Tf4n
Provide a compare function that depends on "String.localeCompare", to reliably sort elements alphabetically.
16725/16725 tests passed; rule cleared; 2 changed lines; executable lines covered
Rule proof: Local SonarJS: reproduced before and cleared after
Tests: 16725 passed / 0 failed / 2 pending → 16725 passed / 0 failed / 2 pending
Changed lines: {"added":[227],"removed":[227]} (removed: baseline; added: post-fix)
PASS Baseline: pass
PASS Fixer artifacts: pass
PASS Scope: pass
PASS Diff budget: pass
PASS Capabilities: pass
PASS Type assertions: pass
PASS Hiding: pass
PASS Test integrity: pass
PASS Performance: pass
PASS Tests: pass
PASS Test identities: pass
PASS lint: pass
PASS build: pass
PASS Rule rescan: Local SonarJS: reproduced before and cleared after
PASS Coverage: pass
PASS Behaviour identity: structural: Object.keys UTF-16 sort
PASS Integrity: pass
Tirion: done; gpt-6.3-astra; 5 steps; 40880 ms wall
Session: 49225 input, 458 output, 46153 cached input tokens; $0.061356 (local estimate, covered by subscription)
Turn: 49225 input, 458 output, 46153 cached input tokens; $0.061356 (local estimate, covered by subscription)
Branch: night-crew/AaKcd4_fgA11NSt9Tf4n c3a67a99fa1e76b6d2ec181ca4d443247554482d
Gate: gate passed · PR #5
Integration: 81f449f9ef52086f0bb7e85a15c5140b68d30304 · gate passed · revert none

diff --git a/lib/walker/create.js b/lib/walker/create.js
index ca76e03..d92ef24 100644
--- a/lib/walker/create.js
+++ b/lib/walker/create.js
@@ -224,7 +224,7 @@ export function createWalker(config) {
                         ? fastTraversalIteratorsReverse[options.visit]
                         : fastTraversalIteratorsNatural[options.visit];
                 } else if (!types.hasOwnProperty(options.visit)) {
-                    throw new Error('Bad value `' + options.visit + '` for `visit` option (should be: ' + Object.keys(types).sort().join(', ') + ')');
+                    throw new Error('Bad value `' + options.visit + '` for `visit` option (should be: ' + Object.keys(types).sort((a, b) => Number(a > b) - Number(a < b)).join(', ') + ')');
                 }
 
                 enter = invokeForType(enter, options.visit);
```


