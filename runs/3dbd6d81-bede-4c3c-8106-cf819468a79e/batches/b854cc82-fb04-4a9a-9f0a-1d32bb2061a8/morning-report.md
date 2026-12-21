# Night Crew · real target · Local SonarJS (no Cloud project configured)


```text
Attempted 2 · Accepted 2 · Rejected 0 · Needs-human 0 · Failed 0 · Already-fixed 2 · Branch needs-human 0
Model limit: not reported · Queue complete
941 findings · 2 selected · 16725 passed / 0 failed / 2 pending
Baseline lint: PASS
Baseline build: PASS
Real Tirion only; no simulated fixes. No push, PR or merge. Local branches are not merge approvals.
b854cc82-fb04-4a9a-9f0a-1d32bb2061a8 · f8980154f79110833bf56c391cd45fe5f9205752 · 2026-12-21T23:09:48.048Z → 2026-12-21T23:12:37.646Z
```


[All selection decisions](plan.json)

## local-30f4b683c3a9703e · S1066 · lib/lexer/match.js:222 · accepted

```text
Merge this if statement with the nested one.
16725/16725 tests passed; rule cleared; 12 changed lines; executable lines covered
Tests: 16725 passed / 0 failed / 2 pending → 16725 passed / 0 failed / 2 pending
Changed lines: {"added":[221,222,223,224,225],"removed":[221,222,223,224,225,226,227]} (removed: baseline; added: post-fix)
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
PASS Rule rescan: pass
PASS Coverage: pass
PASS Behaviour identity: structural: redundant parentheses, merge nested if
PASS Integrity: pass
Tirion: done; gpt-6.3-astra; 3 steps; 25758 ms wall
Session: 28855 input, 352 output, 25921 cached input tokens; $0.047920 (local estimate, covered by subscription)
Turn: 28855 input, 352 output, 25921 cached input tokens; $0.047920 (local estimate, covered by subscription)
Branch: night-crew/local-30f4b683c3a9703e 139fa6fd271565d108e22e43fd03c21698178a2b
Gate: gate not checked · no merge approval

diff --git a/lib/lexer/match.js b/lib/lexer/match.js
index 5ac9c48..24f3f5c 100644
--- a/lib/lexer/match.js
+++ b/lib/lexer/match.js
@@ -218,13 +218,11 @@ function internalMatch(tokens, state, syntaxes) {
         switch (state.type) {
             case 'Match':
                 if (thenStack === null) {
-                    // turn to MISMATCH when some tokens left unmatched
-                    if (token !== null) {
-                        // doesn't mismatch if just one token left and it's an IE hack
-                        if (tokenIndex !== tokens.length - 1 || (token.value !== '\\0' && token.value !== '\\9')) {
-                            state = MISMATCH;
-                            break;
-                        }
+                    // Unmatched tokens cause a mismatch unless only a trailing IE hack remains
+                    if (token !== null &&
+                        (tokenIndex !== tokens.length - 1 || (token.value !== '\\0' && token.value !== '\\9'))) {
+                        state = MISMATCH;
+                        break;
                     }
 
                     // break the main loop, return a result - MATCH
```


## local-5001b543686e2663 · S1066 · lib/tokenizer/TokenStream.js:172 · accepted

```text
Merge this if statement with the nested one.
16725/16725 tests passed; rule cleared; 6 changed lines; executable lines covered
Tests: 16725 passed / 0 failed / 2 pending → 16725 passed / 0 failed / 2 pending
Changed lines: {"added":[172,173],"removed":[172,173,174,175]} (removed: baseline; added: post-fix)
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
PASS Rule rescan: pass
PASS Coverage: pass
PASS Behaviour identity: structural: merge nested if
PASS Integrity: pass
Tirion: done; gpt-6.3-astra; 5 steps; 32879 ms wall
Session: 51026 input, 474 output, 46979 cached input tokens; $0.070126 (local estimate, covered by subscription)
Turn: 51026 input, 474 output, 46979 cached input tokens; $0.070126 (local estimate, covered by subscription)
Branch: night-crew/local-5001b543686e2663 ce9606e3a0d1847235d2ca3a03969f365b56ed55
Gate: gate not checked · no merge approval

diff --git a/lib/tokenizer/TokenStream.js b/lib/tokenizer/TokenStream.js
index 7b16b58..dcdd44d 100644
--- a/lib/tokenizer/TokenStream.js
+++ b/lib/tokenizer/TokenStream.js
@@ -169,10 +169,8 @@ export class TokenStream {
         for (let offset = this.tokenIndex; offset < this.tokenCount; offset++) {
             const tokenType = this.offsetAndType[offset] >> TYPE_SHIFT;
 
-            if (tokenType !== WhiteSpace && tokenType !== Comment) {
-                if (idx-- === 0) {
-                    return offset - this.tokenIndex;
-                }
+            if (tokenType !== WhiteSpace && tokenType !== Comment && idx-- === 0) {
+                return offset - this.tokenIndex;
             }
         }
```


## local-2ead47d79c2b79e9 · lib/parser/SyntaxError.js

```text
already-fixed: night-crew/local-2ead47d79c2b79e9 4b33572c05d01927d020eb97795e50a50261589a
```


## local-13f044e7a6a931a6 · lib/utils/names.js

```text
already-fixed: night-crew/local-13f044e7a6a931a6 ff476639630468f6cf1204c1685ae656649cc39d
```


