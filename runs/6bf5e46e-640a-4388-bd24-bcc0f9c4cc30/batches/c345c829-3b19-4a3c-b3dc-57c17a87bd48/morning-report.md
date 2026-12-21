# Night Crew · real target · Local SonarJS (no Cloud project configured)


```text
Attempted 2 · Accepted 1 · Rejected 1 · Needs-human 0 · Failed 0 · Already-fixed 1 · Branch needs-human 0
Model limit: not reported · Queue complete
941 findings · 2 selected · 16725 passed / 0 failed / 2 pending
Baseline lint: PASS
Baseline build: PASS
Real Tirion only; no simulated fixes. No push, PR or merge. Local branches are not merge approvals.
c345c829-3b19-4a3c-b3dc-57c17a87bd48 · f8980154f79110833bf56c391cd45fe5f9205752 · 2026-12-21T22:55:49.791Z → 2026-12-21T22:58:26.273Z
```


[All selection decisions](plan.json)

## local-2ead47d79c2b79e9 · S1488 · lib/parser/SyntaxError.js:53 · accepted

```text
Immediately return this expression instead of assigning it to the temporary variable "error".
16725/16725 tests passed; rule cleared; 4 changed lines; executable lines covered
Tests: 16725 passed / 0 failed / 2 pending → 16725 passed / 0 failed / 2 pending
Changed lines: {"added":[53],"removed":[53,68,69]} (removed: baseline; added: post-fix)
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
PASS Behaviour identity: structural: inline const return
PASS Integrity: pass
Tirion: done; gpt-6.3-astra; 3 steps; 20814 ms wall
Session: 28682 input, 238 output, 18689 cached input tokens; $0.096939 (local estimate, covered by subscription)
Turn: 28682 input, 238 output, 18689 cached input tokens; $0.096939 (local estimate, covered by subscription)
Branch: night-crew/local-2ead47d79c2b79e9 4b33572c05d01927d020eb97795e50a50261589a
Gate: gate not checked · no merge approval

diff --git a/lib/parser/SyntaxError.js b/lib/parser/SyntaxError.js
index 55e01c1..61bc902 100644
--- a/lib/parser/SyntaxError.js
+++ b/lib/parser/SyntaxError.js
@@ -50,7 +50,7 @@ function sourceFragment({ source, line, column, baseLine, baseColumn }, extraLin
 }
 
 export function SyntaxError(message, source, offset, line, column, baseLine = 1, baseColumn = 1) {
-    const error = Object.assign(createCustomError('SyntaxError', message), {
+    return Object.assign(createCustomError('SyntaxError', message), {
         source,
         offset,
         line,
@@ -65,6 +65,4 @@ export function SyntaxError(message, source, offset, line, column, baseLine = 1,
             );
         }
     });
-
-    return error;
 }
```


## local-30f4b683c3a9703e · S1066 · lib/lexer/match.js:222 · rejected

```text
Merge this if statement with the nested one.
New issue: S3776 line 92
Tests: 16725 passed / 0 failed / 2 pending → 16725 passed / 0 failed / 2 pending
Changed lines: {"added":[222,223,224,225,226],"removed":[222,223,224,225,226,227]} (removed: baseline; added: post-fix)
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
FAIL Rule rescan: New issue: S3776 line 92
PASS Coverage: pass
PASS Behaviour identity: structural: redundant parentheses, merge nested if
PASS Integrity: pass
Tirion: done; gpt-6.3-astra; 3 steps; 21575 ms wall
Session: 28168 input, 302 output, 25565 cached input tokens; $0.043129 (local estimate, covered by subscription)
Turn: 28168 input, 302 output, 25565 cached input tokens; $0.043129 (local estimate, covered by subscription)
Branch: none
Gate: gate not checked · no merge approval

diff --git a/lib/lexer/match.js b/lib/lexer/match.js
index 5ac9c48..1b84340 100644
--- a/lib/lexer/match.js
+++ b/lib/lexer/match.js
@@ -219,12 +219,11 @@ function internalMatch(tokens, state, syntaxes) {
             case 'Match':
                 if (thenStack === null) {
                     // turn to MISMATCH when some tokens left unmatched
-                    if (token !== null) {
-                        // doesn't mismatch if just one token left and it's an IE hack
-                        if (tokenIndex !== tokens.length - 1 || (token.value !== '\\0' && token.value !== '\\9')) {
-                            state = MISMATCH;
-                            break;
-                        }
+                    // doesn't mismatch if just one token left and it's an IE hack
+                    if (token !== null &&
+                        (tokenIndex !== tokens.length - 1 || (token.value !== '\\0' && token.value !== '\\9'))) {
+                        state = MISMATCH;
+                        break;
                     }
 
                     // break the main loop, return a result - MATCH
```


## local-13f044e7a6a931a6 · lib/utils/names.js

```text
already-fixed: night-crew/local-13f044e7a6a931a6 ff476639630468f6cf1204c1685ae656649cc39d
```


