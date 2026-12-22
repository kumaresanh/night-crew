# Night Crew · real target · cloud


```text
Night Crew: 2 of 2 attempts accepted; 0 integrated with both gates green.

Needs you
- AaKcd4_JgA11NSt9Tf4P: recheck pending gate
- AaKcd4_fgA11NSt9Tf4n: recheck pending gate

What went wrong
- No failed, rejected or held candidates.

Numbers
Attempted 2 · Accepted 2 · Accepted on first try 2 · Accepted on retry 0 · Held 0 · Rejected 0 · Failed 0 · Already-fixed 0 · Branch needs-human 0
Canaries: 2 planted, 2 caught (rejected or held), 0 accepted
Merged after the gate 0 (confirmed green) · Gate pending 2

Picker: 9/22 past proven accepts · top log-odds adjustments: small function 0.071 (n=11), nested or method 0.042 (n=8), standalone 0.020 (n=9), large function -0.019 (n=6)
Limits: MAX_ISSUES=4 (default) · MAX_FIXES=4 (default) · MAX_RETRIES=2 (default) · FIXER_TIMEOUT_MS=60000 (default) · TEST_TIMEOUT_MS=90000 (default) · NIGHT_TIMEOUT_MS=3600000 (default)
Model limit: not reported · Queue complete
81 findings · 2 selected · 16725 passed / 0 failed / 2 pending
Baseline lint: PASS
Baseline build: PASS
Real Tirion only; no simulated fixes. Fork integration only after exact review gate approval. No PR.
d97c52cb-ac89-4a3c-9d70-4c2a4fc69f8f · f8980154f79110833bf56c391cd45fe5f9205752 · 2026-12-22T13:27:34.782Z → 2026-12-22T13:42:13.072Z
```


[All selection decisions](plan.json)

## AaKcd4_JgA11NSt9Tf4P · S7773 · lib/tokenizer/utils.js:241 · accepted · gate pending
[GitHub](https://github.com/kumaresanh/csstree/tree/night-crew/AaKcd4_JgA11NSt9Tf4P) · [SonarQube Cloud](https://sonarcloud.io/summary/new_code?id=kumaresanh_csstree&branch=night-crew%2FAaKcd4_JgA11NSt9Tf4P)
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
Tirion: done; gpt-6.3-astra; 4 steps; 74461 ms wall
Session: 43265 input, 353 output, 31660 cached input tokens; $0.119623 (local estimate, covered by subscription)
Turn: 43265 input, 353 output, 31660 cached input tokens; $0.119623 (local estimate, covered by subscription)
Branch: night-crew/AaKcd4_JgA11NSt9Tf4P 67aff75481570aed0c8211d69fdb6dd889428a0c
Gate: gate pending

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


## AaKcd4_fgA11NSt9Tf4n · S2871 · lib/walker/create.js:227 · accepted · gate pending
[GitHub](https://github.com/kumaresanh/csstree/tree/night-crew/AaKcd4_fgA11NSt9Tf4n) · [SonarQube Cloud](https://sonarcloud.io/summary/new_code?id=kumaresanh_csstree&branch=night-crew%2FAaKcd4_fgA11NSt9Tf4n)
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
Tirion: done; gpt-6.3-astra; 5 steps; 68427 ms wall
Session: 49379 input, 320 output, 46227 cached input tokens; $0.056506 (local estimate, covered by subscription)
Turn: 49379 input, 320 output, 46227 cached input tokens; $0.056506 (local estimate, covered by subscription)
Branch: night-crew/AaKcd4_fgA11NSt9Tf4n c2cc6aac4dead5e3c7d1ac729e73d0fbe56857c1
Gate: gate pending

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


