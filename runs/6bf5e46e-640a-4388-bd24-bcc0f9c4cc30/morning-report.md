# Night Crew · real target queue


```text
Attempted 4 · Accepted 2 · Rejected 2 · Needs-human 0 · Failed 0 · Already-fixed 2 · Branch needs-human 0
Model limit: not reported · Night issue cap · no merge approval
6bf5e46e-640a-4388-bd24-bcc0f9c4cc30 · 2026-12-21T22:55:49.791Z → 2026-12-21T22:59:45.874Z
css-tree · Local SonarJS (no Cloud project configured) · 2 attempted · f8980154f79110833bf56c391cd45fe5f9205752
decimal · Local SonarJS (no Cloud project configured) · 1 attempted · b7de465205579ae728b9dd73b20b5670ff8adc72
fast-xml-parser · Local SonarJS (no Cloud project configured) · 1 attempted · d92f44ff1046c42f6d67889737365e75ba664cf4
```


[css-tree: plan](batches/c345c829-3b19-4a3c-b3dc-57c17a87bd48/plan.json) · [decimal: plan](batches/22e69191-813c-4358-a7ef-5d6d68aac26b/plan.json) · [fast-xml-parser: plan](batches/452a84c4-6c64-40e3-a765-06019af80f96/plan.json)

## css-tree · local-2ead47d79c2b79e9 · S1488 · lib/parser/SyntaxError.js:53 · accepted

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


## css-tree · local-30f4b683c3a9703e · S1066 · lib/lexer/match.js:222 · rejected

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


## decimal · local-49ecce682e1a1a8f · S1854 · decimal.js:4392 · rejected

```text
Remove this useless assignment to variable "t".
Issue remains or recurs: S1854 line 4389
Tests: 28831 passed / 0 failed / 0 pending → 28831 passed / 0 failed / 0 pending
Changed lines: {"added":[],"removed":[4392]} (removed: baseline; added: post-fix)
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
PASS syntax: pass
FAIL Rule rescan: Issue remains or recurs: S1854 line 4389
PASS Coverage: pass
FAIL Behaviour identity: behaviour identity not proven: <anonymous>, taylorSeries
PASS Integrity: pass
Tirion: done; gpt-6.3-astra; 4 steps; 22226 ms wall
Session: 38763 input, 208 output, 35111 cached input tokens; $0.051579 (local estimate, covered by subscription)
Turn: 38763 input, 208 output, 35111 cached input tokens; $0.051579 (local estimate, covered by subscription)
Branch: none
Gate: gate not checked · no merge approval

diff --git a/decimal.js b/decimal.js
index d0be639..87cb095 100644
--- a/decimal.js
+++ b/decimal.js
@@ -4389,7 +4389,6 @@
       j = u;
       u = y;
       y = t;
-      t = j;
       i++;
     }
```


## fast-xml-parser · local-0e9dc7a6b6f8f541 · S1128 · src/xmlparser/OptionsBuilder.js:2 · accepted

```text
Remove this unused import of 'COMMON_HTML'.
341/341 tests passed; rule cleared; 2 changed lines; executable lines covered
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
PASS Rule rescan: pass
PASS Coverage: pass
PASS Behaviour identity: structural: unused named import
PASS Integrity: pass
Tirion: done; gpt-6.3-astra; 3 steps; 17805 ms wall
Session: 30237 input, 178 output, 26713 cached input tokens; $0.045996 (local estimate, covered by subscription)
Turn: 30237 input, 178 output, 26713 cached input tokens; $0.045996 (local estimate, covered by subscription)
Branch: night-crew/local-0e9dc7a6b6f8f541 d5fce3a434e817e050a274c2cb6b80adbfac3bcf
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


## css-tree · local-13f044e7a6a931a6 · lib/utils/names.js

```text
already-fixed: night-crew/local-13f044e7a6a931a6 ff476639630468f6cf1204c1685ae656649cc39d
```


## decimal · local-c3191e9383325765 · decimal.js

```text
already-fixed: night-crew/local-c3191e9383325765 f7b13335da7156278f59c66e15ce02ced81d66ee
```


