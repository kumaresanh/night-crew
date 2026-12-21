# Night Crew · real target queue


```text
Attempted 4 · Accepted 1 · Rejected 1 · Needs-human 1 · Failed 1
Model limit: not reported · Night issue cap · no merge approval
100eecfc-1d20-4a2f-9477-7f63d0ba9d93 · 2026-12-21T22:31:28.418Z → 2026-12-21T22:35:30.286Z
css-tree · Local SonarJS (no Cloud project configured) · 2 attempted · f8980154f79110833bf56c391cd45fe5f9205752
decimal · Local SonarJS (no Cloud project configured) · 1 attempted · b7de465205579ae728b9dd73b20b5670ff8adc72
fast-xml-parser · Local SonarJS (no Cloud project configured) · 1 attempted · d92f44ff1046c42f6d67889737365e75ba664cf4
```


[css-tree: plan](batches/c43e40d8-ff09-42a3-a290-8f3278d4957a/plan.json) · [decimal: plan](batches/83be1d11-291b-47db-9462-4ac271219725/plan.json) · [fast-xml-parser: plan](batches/199f58e7-6fef-4eb3-a5d2-67f60781a0fc/plan.json)

## css-tree · local-2ead47d79c2b79e9 · S1488 · lib/parser/SyntaxError.js:53 · needs-human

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


## css-tree · local-13f044e7a6a931a6 · S1066 · lib/utils/names.js:20 · accepted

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


## decimal · local-c3191e9383325765 · S1940 · decimal.js:1710 · failed

```text
Use the opposite operator (<=) instead.
fix: Error: Error: Branch already exists
Tests: 28831 passed / 0 failed / 0 pending → not run
Changed lines: not checked (removed: baseline; added: post-fix)
Tirion: not run
Branch: none
Gate: gate not checked · no merge approval

No diff recorded
```


## fast-xml-parser · local-0e9dc7a6b6f8f541 · S1128 · src/xmlparser/OptionsBuilder.js:2 · rejected

```text
Remove this unused import of 'COMMON_HTML'.
Issue remains or recurs: S1128 line 2
Tests: 341 passed / 0 failed / 2 pending → 341 passed / 0 failed / 2 pending
Changed lines: {"added":[2],"removed":[2]} (removed: baseline; added: post-fix)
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
PASS typecheck: pass
PASS lint: lint: pre-existing failure; no new errors in src/xmlparser/OptionsBuilder.js
PASS build: pass
FAIL Rule rescan: Issue remains or recurs: S1128 line 2
PASS Coverage: pass
FAIL Behaviour identity: behaviour identity not proven: module scope
PASS Integrity: pass
Tirion: done; gpt-6.3-astra; 4 steps; 41090 ms wall
Session: 37157 input, 233 output, 34786 cached input tokens; $0.042201 (local estimate, covered by subscription)
Turn: 37157 input, 233 output, 34786 cached input tokens; $0.042201 (local estimate, covered by subscription)
Branch: none
Gate: gate not checked · no merge approval

diff --git a/src/xmlparser/OptionsBuilder.js b/src/xmlparser/OptionsBuilder.js
index 0822b99..fa67e2c 100644
--- a/src/xmlparser/OptionsBuilder.js
+++ b/src/xmlparser/OptionsBuilder.js
@@ -1,5 +1,5 @@
 import { DANGEROUS_PROPERTY_NAMES, criticalProperties } from "../util.js";
-import { COMMON_HTML, CURRENCY } from '@nodable/entities';
+import { CURRENCY } from '@nodable/entities';
 
 const defaultOnDangerousProperty = (name) => {
   if (DANGEROUS_PROPERTY_NAMES.includes(name)) {
```


