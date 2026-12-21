# Night Crew · real target · Local SonarJS (no Cloud project configured)


```text
Attempted 2 · Accepted 1 · Rejected 0 · Needs-human 1 · Failed 0
Model limit: not reported · Queue complete
941 findings · 2 selected · 16725 passed / 0 failed / 2 pending
Baseline lint: PASS
Baseline build: PASS
Real Tirion only; no simulated fixes. No push, PR or merge. Local branches are not merge approvals.
c43e40d8-ff09-42a3-a290-8f3278d4957a · f8980154f79110833bf56c391cd45fe5f9205752 · 2026-12-21T22:31:28.418Z → 2026-12-21T22:34:21.484Z
```


[All selection decisions](plan.json)

## local-2ead47d79c2b79e9 · S1488 · lib/parser/SyntaxError.js:53 · needs-human

```text
Immediately return this expression instead of assigning it to the temporary variable "error".
behaviour identity not proven: SyntaxError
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
FAIL Behaviour identity: behaviour identity not proven: SyntaxError
PASS Integrity: pass
Tirion: done; gpt-6.3-astra; 3 steps; 23491 ms wall
Session: 28677 input, 235 output, 25849 cached input tokens; $0.042363 (local estimate, covered by subscription)
Turn: 28677 input, 235 output, 25849 cached input tokens; $0.042363 (local estimate, covered by subscription)
Branch: none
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


## local-13f044e7a6a931a6 · S1066 · lib/utils/names.js:20 · accepted

```text
Merge this if statement with the nested one.
16725/16725 tests passed; rule cleared; 17 changed lines; executable lines covered
Tests: 16725 passed / 0 failed / 2 pending → 16725 passed / 0 failed / 2 pending
Changed lines: {"added":[20,22,23,24,25,26,27,28],"removed":[20,22,23,24,25,26,27,28,29]} (removed: baseline; added: post-fix)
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
PASS Behaviour identity: 417 inputs compared
PASS Integrity: pass
Tirion: done; gpt-6.3-astra; 3 steps; 37272 ms wall
Session: 28432 input, 518 output, 25586 cached input tokens; $0.053722 (local estimate, covered by subscription)
Turn: 28432 input, 518 output, 25586 cached input tokens; $0.053722 (local estimate, covered by subscription)
Branch: night-crew/local-13f044e7a6a931a6 ff476639630468f6cf1204c1685ae656649cc39d
Gate: gate not checked · no merge approval

diff --git a/lib/utils/names.js b/lib/utils/names.js
index b4f74b9..79bd098 100644
--- a/lib/utils/names.js
+++ b/lib/utils/names.js
@@ -17,16 +17,15 @@ function getVendorPrefix(str, offset) {
     offset = offset || 0;
 
     // verdor prefix should be at least 3 chars length
-    if (str.length - offset >= 3) {
+    if (str.length - offset >= 3 &&
         // vendor prefix starts with hyper minus following non-hyper minus
-        if (str.charCodeAt(offset) === HYPHENMINUS &&
-            str.charCodeAt(offset + 1) !== HYPHENMINUS) {
-            // vendor prefix should contain a hyper minus at the ending
-            const secondDashIndex = str.indexOf('-', offset + 2);
-
-            if (secondDashIndex !== -1) {
-                return str.substring(offset, secondDashIndex + 1);
-            }
+        str.charCodeAt(offset) === HYPHENMINUS &&
+        str.charCodeAt(offset + 1) !== HYPHENMINUS) {
+        // vendor prefix should contain a hyper minus at the ending
+        const secondDashIndex = str.indexOf('-', offset + 2);
+
+        if (secondDashIndex !== -1) {
+            return str.substring(offset, secondDashIndex + 1);
         }
     }
```


