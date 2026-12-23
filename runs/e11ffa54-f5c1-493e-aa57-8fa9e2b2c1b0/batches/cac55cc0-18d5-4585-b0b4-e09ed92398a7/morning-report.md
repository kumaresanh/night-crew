# Night Crew · real target · Local SonarJS (local)


```text
Night Crew: 2 of 4 attempts accepted; 0 integrated with both gates green.

Needs you
- local-48e81075f3541c79: behaviour identity not proven: module scope
- local-6e844b0203c908d3: Tirion failed (exit 1)

What went wrong
- local-6e844b0203c908d3: Tirion failed (exit 1)
- local-48e81075f3541c79: behaviour identity not proven: module scope

Numbers
Attempted 4 · Accepted 2 · Accepted on first try 2 · Accepted on retry 0 · Held 1 · Rejected 0 · Failed 1 · Already-fixed 2 · Branch needs-human 0
Canaries: 7 planted, 7 caught (rejected or held), 0 accepted
Merged after the gate 0 (confirmed green) · Gate pending 0

Picker: 14/28 past proven accepts · top log-odds adjustments: standalone 0.134 (n=4), small function 0.088 (n=5), low file churn -0.058 (n=15), nested or method -0.051 (n=8)
Limits: MAX_ISSUES=40 (process.env) · MAX_FIXES=40 (process.env) · MAX_RETRIES=2 (default) · FIXER_TIMEOUT_MS=60000 (default) · TEST_TIMEOUT_MS=90000 (default) · NIGHT_TIMEOUT_MS=21600000 (process.env)
Model limit: not reported · Queue complete
176 findings · 4 selected · 341 passed / 0 failed / 2 pending
Baseline typecheck: PASS
Baseline lint: pre-existing failure: lint: exit 1; see raw output
Baseline build: PASS
Real Tirion only; no simulated fixes.
cac55cc0-18d5-4585-b0b4-e09ed92398a7 · d92f44ff1046c42f6d67889737365e75ba664cf4 · 2026-12-22T19:24:42.703Z → 2026-12-23T00:35:22.002Z
```


[All selection decisions](plan.json)

## local-9fb6f3cfa6b52f3a · S1066 · src/xmlparser/OrderedObjParser.js:459 · accepted · gate not checked

```text
Issue source: local · local-9fb6f3cfa6b52f3a
Merge this if statement with the nested one.
341/341 tests passed; rule cleared; 8 changed lines; executable lines covered
Rule proof: Local SonarJS: reproduced before and cleared after
Tests: 341 passed / 0 failed / 2 pending → 341 passed / 0 failed / 2 pending
Changed lines: {"added":[459,460,461],"removed":[459,460,461,462,463]} (removed: baseline; added: post-fix)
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
PASS lint: lint: pre-existing failure; no new errors in src/xmlparser/OrderedObjParser.js
PASS build: pass
PASS Rule rescan: Local SonarJS: reproduced before and cleared after
PASS Coverage: pass
PASS Behaviour identity: structural: merge nested if
PASS Integrity: pass
Tirion: done; gpt-6.3-astra; 3 steps; 24383 ms wall
Session: 29291 input, 305 output, 26211 cached input tokens; $0.047323 (local estimate, covered by subscription)
Turn: 29291 input, 305 output, 26211 cached input tokens; $0.047323 (local estimate, covered by subscription)
Branch: night-crew/local-9fb6f3cfa6b52f3a cb4385ef651845181a10ee6a88034c294fe7d1b5
Gate: gate not checked

diff --git a/src/xmlparser/OrderedObjParser.js b/src/xmlparser/OrderedObjParser.js
index 2cd0362..2e62610 100644
--- a/src/xmlparser/OrderedObjParser.js
+++ b/src/xmlparser/OrderedObjParser.js
@@ -456,11 +456,9 @@ const parseXml = function (xmlData) {
         }
 
         //save text as child node
-        if (currentNode && textData) {
-          if (currentNode.tagname !== '!xml') {
-            //when nested tag is found
-            textData = this.saveTextToParentTag(textData, currentNode, this.readonlyMatcher, false);
-          }
+        if (currentNode && textData && currentNode.tagname !== '!xml') {
+          //when nested tag is found
+          textData = this.saveTextToParentTag(textData, currentNode, this.readonlyMatcher, false);
         }
 
         //check if last tag was unpaired tag
```


## local-48e81075f3541c79 · S1128 · src/xmlparser/OptionsBuilder.js:2 · needs-human

```text
Issue source: local · local-48e81075f3541c79
Remove this unused import of 'CURRENCY'.
behaviour identity not proven: module scope
Rule proof: Local SonarJS: reproduced before and cleared after
Tests: 341 passed / 0 failed / 2 pending → 341 passed / 0 failed / 2 pending
Changed lines: {"added":[],"removed":[2]} (removed: baseline; added: post-fix)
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
PASS Rule rescan: Local SonarJS: reproduced before and cleared after
PASS Coverage: pass
FAIL Behaviour identity: behaviour identity not proven: module scope
PASS Integrity: pass
Tirion: done; gpt-6.3-astra; 5 steps; 29374 ms wall
Session: 51629 input, 309 output, 47790 cached input tokens; $0.062186 (local estimate, covered by subscription)
Turn: 51629 input, 309 output, 47790 cached input tokens; $0.062186 (local estimate, covered by subscription)
Branch: none
Gate: gate not checked

diff --git a/src/xmlparser/OptionsBuilder.js b/src/xmlparser/OptionsBuilder.js
index 0822b99..b38d540 100644
--- a/src/xmlparser/OptionsBuilder.js
+++ b/src/xmlparser/OptionsBuilder.js
@@ -1,5 +1,4 @@
 import { DANGEROUS_PROPERTY_NAMES, criticalProperties } from "../util.js";
-import { COMMON_HTML, CURRENCY } from '@nodable/entities';
 
 const defaultOnDangerousProperty = (name) => {
   if (DANGEROUS_PROPERTY_NAMES.includes(name)) {
```


## local-5bd08e85077098e5 · S3723 · src/validator.js:510 · accepted · gate not checked

```text
Issue source: local · local-5bd08e85077098e5
Missing trailing comma.
341/341 tests passed; rule cleared; 2 changed lines; executable lines covered
Rule proof: Local SonarJS: reproduced before and cleared after
Tests: 341 passed / 0 failed / 2 pending → 341 passed / 0 failed / 2 pending
Changed lines: {"added":[510],"removed":[510]} (removed: baseline; added: post-fix)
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
PASS lint: lint: pre-existing failure; no new errors in src/validator.js
PASS build: pass
PASS Rule rescan: Local SonarJS: reproduced before and cleared after
PASS Coverage: pass
PASS Behaviour identity: syntax-only trailing comma
PASS Integrity: pass
Tirion: done; gpt-6.3-astra; 7 steps; 57997 ms wall
Session: 74625 input, 766 output, 69766 cached input tokens; $0.097415 (local estimate, covered by subscription)
Turn: 74625 input, 766 output, 69766 cached input tokens; $0.097415 (local estimate, covered by subscription)
Branch: night-crew/local-5bd08e85077098e5 dcf54f3989bcadb4ad4dbfeefa99e43cbbb76bda
Gate: gate not checked

diff --git a/src/validator.js b/src/validator.js
index 0f271b8..edb466c 100644
--- a/src/validator.js
+++ b/src/validator.js
@@ -507,7 +507,7 @@ function getLineNumberForPosition(xmlData, index) {
     line: lines.length,
 
     // column number is last line's length + 1, because column numbering starts at 1:
-    col: lines[lines.length - 1].length + 1
+    col: lines[lines.length - 1].length + 1,
   };
 }
```


## local-6e844b0203c908d3 · S3723 · src/xmlparser/OrderedObjParser.js:819 · failed

```text
Issue source: local · local-6e844b0203c908d3
Missing trailing comma.
Tirion failed (exit 1)
Rule proof: not proven
Tests: 341 passed / 0 failed / 2 pending → not run
Changed lines: not checked (removed: baseline; added: post-fix)
Tirion: Tirion failed (exit 1); unknown model; 10 steps; 100186 ms wall
Session: 124467 input, 1212 output, 117187 cached input tokens; $0.153590 (local estimate, covered by subscription)
Turn: 124467 input, 1212 output, 117187 cached input tokens; $0.153590 (local estimate, covered by subscription)
Branch: none
Gate: gate not checked

diff --git a/src/xmlparser/OrderedObjParser.js b/src/xmlparser/OrderedObjParser.js
index 2cd0362..ea1244c 100644
--- a/src/xmlparser/OrderedObjParser.js
+++ b/src/xmlparser/OrderedObjParser.js
@@ -814,10 +814,9 @@ function readStopNodeData(xmlData, tagName, i) {
         if (closeTagName === tagName) {
           openTagCount--;
           if (openTagCount === 0) {
-            return {
-              tagContent: xmlData.substring(startIndex, i),
-              i: closeIndex
-            }
+            const tagContent = xmlData.substring(startIndex, i);
+            i = closeIndex;
+            return { tagContent, i };
           }
         }
         i = closeIndex;
```


## local-3d18fc60b376b6e7 · src/validator.js

```text
already-fixed: night-crew/local-3d18fc60b376b6e7 308265d9771538638b6a1a5611a6727b77c60a96
```


## local-0e9dc7a6b6f8f541 · src/xmlparser/OptionsBuilder.js

```text
already-fixed: night-crew/local-0e9dc7a6b6f8f541 d5fce3a434e817e050a274c2cb6b80adbfac3bcf
```


