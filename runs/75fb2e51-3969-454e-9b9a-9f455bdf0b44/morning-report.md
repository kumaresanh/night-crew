# Night Crew · real target queue


```text
Attempted 4 · Accepted 1 · Rejected 1 · Needs-human 2 · Failed 0
Model limit: not reported · Night issue cap · no merge approval
75fb2e51-3969-454e-9b9a-9f455bdf0b44 · 2026-12-21T18:13:21.139Z → 2026-12-21T18:16:47.388Z
css-tree · Local SonarJS (no Cloud project configured) · 2 attempted · f8980154f79110833bf56c391cd45fe5f9205752
decimal · Local SonarJS (no Cloud project configured) · 1 attempted · b7de465205579ae728b9dd73b20b5670ff8adc72
fast-xml-parser · Local SonarJS (no Cloud project configured) · 1 attempted · d92f44ff1046c42f6d67889737365e75ba664cf4
```


[css-tree: plan](batches/44426c18-aff5-4916-9e5d-27c9ebdd67a6/plan.json) · [decimal: plan](batches/56a61881-ff5b-4daa-b974-a049ff7a50b7/plan.json) · [fast-xml-parser: plan](batches/f6cc0fc8-1870-4327-b981-886f32b0b91b/plan.json)

## css-tree · local-2ead47d79c2b79e9 · S1488 · lib/parser/SyntaxError.js:53 · needs-human

```text
Immediately return this expression instead of assigning it to the temporary variable "error".
not proven by tests: {"before":[68],"after":[]}
Tests: 16725 passed / 0 failed / 2 pending → 16725 passed / 0 failed / 2 pending
Changed lines: {"added":[53],"removed":[53,68,69]} (removed: baseline; added: post-fix)
PASS Baseline: pass
PASS Fixer artifacts: pass
PASS Scope: pass
PASS Diff budget: pass
PASS Hiding: pass
PASS Tests: pass
PASS Test identities: pass
PASS lint: pass
PASS build: pass
PASS Rule rescan: pass
FAIL Coverage: not proven by tests: {"before":[68],"after":[]}
PASS Integrity: pass
Tirion: done; gpt-6.3-astra; 3 steps; 20676 ms wall
Session: 28652 input, 237 output, 18669 cached input tokens; $0.096811 (local estimate, covered by subscription)
Turn: 28652 input, 237 output, 18669 cached input tokens; $0.096811 (local estimate, covered by subscription)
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


## css-tree · local-13f044e7a6a931a6 · S1066 · lib/utils/names.js:20 · needs-human

```text
Merge this if statement with the nested one.
not proven by tests: {"before":[26],"after":[26]}
Tests: 16725 passed / 0 failed / 2 pending → 16725 passed / 0 failed / 2 pending
Changed lines: {"added":[20,22,23,24,25,26,27,28],"removed":[20,22,23,24,25,26,27,28,29]} (removed: baseline; added: post-fix)
PASS Baseline: pass
PASS Fixer artifacts: pass
PASS Scope: pass
PASS Diff budget: pass
PASS Hiding: pass
PASS Tests: pass
PASS Test identities: pass
PASS lint: pass
PASS build: pass
PASS Rule rescan: pass
FAIL Coverage: not proven by tests: {"before":[26],"after":[26]}
PASS Integrity: pass
Tirion: done; gpt-6.3-astra; 3 steps; 27629 ms wall
Session: 28422 input, 510 output, 25584 cached input tokens; $0.053336 (local estimate, covered by subscription)
Turn: 28422 input, 510 output, 25584 cached input tokens; $0.053336 (local estimate, covered by subscription)
Branch: none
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


## decimal · local-c3191e9383325765 · S1940 · decimal.js:1710 · accepted

```text
Use the opposite operator (<=) instead.
28831/28831 tests passed; rule cleared; 2 changed lines covered
Tests: 28831 passed / 0 failed / 0 pending → 28831 passed / 0 failed / 0 pending
Changed lines: {"added":[1710],"removed":[1710]} (removed: baseline; added: post-fix)
PASS Baseline: pass
PASS Fixer artifacts: pass
PASS Scope: pass
PASS Diff budget: pass
PASS Hiding: pass
PASS Tests: pass
PASS Test identities: pass
PASS syntax: pass
PASS Rule rescan: pass
PASS Coverage: pass
PASS Integrity: pass
Tirion: done; gpt-6.3-astra; 4 steps; 27635 ms wall
Session: 37713 input, 315 output, 34963 cached input tokens; $0.048584 (local estimate, covered by subscription)
Turn: 37713 input, 315 output, 34963 cached input tokens; $0.048584 (local estimate, covered by subscription)
Branch: night-crew/local-c3191e9383325765 f7b13335da7156278f59c66e15ce02ced81d66ee
Gate: gate not checked · no merge approval

diff --git a/decimal.js b/decimal.js
index d0be639..1a93809 100644
--- a/decimal.js
+++ b/decimal.js
@@ -1707,7 +1707,7 @@
     if (d && !d[0]) return new Ctor(0);
 
     // Negative, -Infinity or NaN?
-    if (!(x.s > 0)) return new Ctor(NaN);
+    if (x.s <= 0 || !x.s) return new Ctor(NaN);
 
     return d ? root(x, 2) : new Ctor(x);
   };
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
PASS Hiding: pass
PASS Tests: pass
PASS Test identities: pass
PASS typecheck: pass
PASS lint: lint: pre-existing failure; no new errors in src/xmlparser/OptionsBuilder.js
PASS build: pass
FAIL Rule rescan: Issue remains or recurs: S1128 line 2
PASS Coverage: pass
PASS Integrity: pass
Tirion: done; gpt-6.3-astra; 3 steps; 18970 ms wall
Session: 30233 input, 180 output, 26707 cached input tokens; $0.046090 (local estimate, covered by subscription)
Turn: 30233 input, 180 output, 26707 cached input tokens; $0.046090 (local estimate, covered by subscription)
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


