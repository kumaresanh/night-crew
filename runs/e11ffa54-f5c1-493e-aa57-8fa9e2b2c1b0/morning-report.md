# Night Crew · real target queue


```text
Night Crew: 2 of 7 attempts accepted; 0 integrated with both gates green.

Needs you
- local-1d00401b947792c3: behaviour identity not proven: <anonymous>, <anonymous>#63, subtract
- local-639803c083ddefa5: behaviour identity not proven: <anonymous>, convertBase
- local-89adeab55c49c105: behaviour identity not proven: <anonymous>, digitsToString
- local-48e81075f3541c79: behaviour identity not proven: module scope
- local-6e844b0203c908d3: Tirion failed (exit 1)

What went wrong
- local-6e844b0203c908d3: Tirion failed (exit 1)
- local-1d00401b947792c3: behaviour identity not proven: <anonymous>, <anonymous>#63, subtract
- local-639803c083ddefa5: behaviour identity not proven: <anonymous>, convertBase
- local-89adeab55c49c105: behaviour identity not proven: <anonymous>, digitsToString
- 1 more; see issue details.

Numbers
Attempted 7 · Accepted 2 · Accepted on first try 2 · Accepted on retry 0 · Held 4 · Rejected 0 · Failed 1 · Already-fixed 5 · Branch needs-human 0
Canaries: 7 planted, 7 caught (rejected or held), 0 accepted
Merged after the gate 0 (confirmed green) · Gate pending 0

Picker: 14/28 past proven accepts · top log-odds adjustments: standalone 0.134 (n=4), small function 0.088 (n=5), low file churn -0.058 (n=15), nested or method -0.051 (n=8)
Limits: MAX_ISSUES=40 (process.env) · MAX_FIXES=40 (process.env) · MAX_RETRIES=2 (default) · FIXER_TIMEOUT_MS=60000 (default) · TEST_TIMEOUT_MS=90000 (default) · NIGHT_TIMEOUT_MS=21600000 (process.env)
SonarQube Cloud gates every fix through a pull request inside our fork; Night Crew merges only into night-crew/integration after the PR gate is OK at the exact commit; it never merges the PR itself or touches upstream.
Model limit: not reported · Night time limit reached
e11ffa54-f5c1-493e-aa57-8fa9e2b2c1b0 · 2026-12-22T19:24:42.703Z → 2026-12-23T01:24:42.811Z
css-tree · cloud · 0 attempted · ebdf575e2f924940324ad1db60c05382d2fa6c65
decimal · Local SonarJS (local) · 3 attempted · b7de465205579ae728b9dd73b20b5670ff8adc72
fast-xml-parser · Local SonarJS (local) · 4 attempted · d92f44ff1046c42f6d67889737365e75ba664cf4
css-tree · cloud · 0 attempted · ebdf575e2f924940324ad1db60c05382d2fa6c65
decimal · Local SonarJS (local) · 0 attempted · b7de465205579ae728b9dd73b20b5670ff8adc72
fast-xml-parser · Local SonarJS (local) · 0 attempted · d92f44ff1046c42f6d67889737365e75ba664cf4
```


[css-tree: plan](batches/95ed7e31-64a7-4003-9ff1-a312dc6e2c5a/plan.json) · [decimal: plan](batches/0fe86e76-4bc4-4784-8ee5-f8a55cecb2b7/plan.json) · [fast-xml-parser: plan](batches/cac55cc0-18d5-4585-b0b4-e09ed92398a7/plan.json) · [css-tree: plan](batches/1c55fd2d-3767-4cf3-9762-3031920cc1c0/plan.json) · [decimal: plan](batches/37839b86-95c1-47e5-87fa-617dc6eae0f4/plan.json) · [fast-xml-parser: plan](batches/4f76e440-eef5-4aca-ae04-1a149ce96882/plan.json)

## decimal · local-1d00401b947792c3 · S1264 · decimal.js:2982 · needs-human

```text
Issue source: local · local-1d00401b947792c3
Replace this "for" loop with a "while" loop.
behaviour identity not proven: <anonymous>, <anonymous>#63, subtract
Rule proof: Local SonarJS: reproduced before and cleared after
Tests: 28831 passed / 0 failed / 0 pending → 28831 passed / 0 failed / 0 pending
Changed lines: {"added":[2982],"removed":[2982]} (removed: baseline; added: post-fix)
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
PASS Rule rescan: Local SonarJS: reproduced before and cleared after
PASS Coverage: pass
FAIL Behaviour identity: behaviour identity not proven: <anonymous>, <anonymous>#63, subtract
PASS Integrity: pass
Tirion: done; gpt-6.3-astra; 4 steps; 26928 ms wall
Session: 38614 input, 255 output, 28385 cached input tokens; $0.103384 (local estimate, covered by subscription)
Turn: 38614 input, 255 output, 28385 cached input tokens; $0.103384 (local estimate, covered by subscription)
Branch: none
Gate: gate not checked

diff --git a/decimal.js b/decimal.js
index d0be639..db54a19 100644
--- a/decimal.js
+++ b/decimal.js
@@ -2979,7 +2979,7 @@
       var i = 0;
 
       // Subtract b from a.
-      for (; aL--;) {
+      while (aL--) {
         a[aL] -= i;
         i = a[aL] < b[aL] ? 1 : 0;
         a[aL] = i * base + a[aL] - b[aL];
```


## decimal · local-639803c083ddefa5 · S1264 · decimal.js:2875 · needs-human

```text
Issue source: local · local-639803c083ddefa5
Replace this "for" loop with a "while" loop.
behaviour identity not proven: <anonymous>, convertBase
Rule proof: Local SonarJS: reproduced before and cleared after
Tests: 28831 passed / 0 failed / 0 pending → 28831 passed / 0 failed / 0 pending
Changed lines: {"added":[2875],"removed":[2875]} (removed: baseline; added: post-fix)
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
PASS Rule rescan: Local SonarJS: reproduced before and cleared after
PASS Coverage: pass
FAIL Behaviour identity: behaviour identity not proven: <anonymous>, convertBase
PASS Integrity: pass
Tirion: done; gpt-6.3-astra; 6 steps; 38382 ms wall
Session: 65209 input, 467 output, 52539 cached input tokens; $0.141053 (local estimate, covered by subscription)
Turn: 65209 input, 467 output, 52539 cached input tokens; $0.141053 (local estimate, covered by subscription)
Branch: none
Gate: gate not checked

diff --git a/decimal.js b/decimal.js
index d0be639..12a40af 100644
--- a/decimal.js
+++ b/decimal.js
@@ -2872,7 +2872,7 @@
       i = 0,
       strL = str.length;
 
-    for (; i < strL;) {
+    while (i < strL) {
       for (arrL = arr.length; arrL--;) arr[arrL] *= baseIn;
       arr[0] += NUMERALS.indexOf(str.charAt(i++));
       for (j = 0; j < arr.length; j++) {
```


## decimal · local-89adeab55c49c105 · S1264 · decimal.js:2725 · needs-human

```text
Issue source: local · local-89adeab55c49c105
Replace this "for" loop with a "while" loop.
behaviour identity not proven: <anonymous>, digitsToString
Rule proof: Local SonarJS: reproduced before and cleared after
Tests: 28831 passed / 0 failed / 0 pending → 28831 passed / 0 failed / 0 pending
Changed lines: {"added":[2725],"removed":[2725]} (removed: baseline; added: post-fix)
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
PASS Rule rescan: Local SonarJS: reproduced before and cleared after
PASS Coverage: pass
FAIL Behaviour identity: behaviour identity not proven: <anonymous>, digitsToString
PASS Integrity: pass
Tirion: done; gpt-6.3-astra; 6 steps; 41887 ms wall
Session: 65229 input, 506 output, 52576 cached input tokens; $0.142492 (local estimate, covered by subscription)
Turn: 65229 input, 506 output, 52576 cached input tokens; $0.142492 (local estimate, covered by subscription)
Branch: none
Gate: gate not checked

diff --git a/decimal.js b/decimal.js
index d0be639..02d5e28 100644
--- a/decimal.js
+++ b/decimal.js
@@ -2722,7 +2722,7 @@
     }
 
     // Remove trailing zeros of last w.
-    for (; w % 10 === 0;) w /= 10;
+    while (w % 10 === 0) w /= 10;
 
     return str + w;
   }
```


## fast-xml-parser · local-9fb6f3cfa6b52f3a · S1066 · src/xmlparser/OrderedObjParser.js:459 · accepted · gate not checked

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


## fast-xml-parser · local-48e81075f3541c79 · S1128 · src/xmlparser/OptionsBuilder.js:2 · needs-human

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


## css-tree · AaKcd4_JgA11NSt9Tf4P · lib/tokenizer/utils.js

```text
already-fixed: night-crew/AaKcd4_JgA11NSt9Tf4P 23f079a65b34f85687b31df523058afa4952ffcc
```


## css-tree · AaKcd4_fgA11NSt9Tf4n · lib/walker/create.js

```text
already-fixed: night-crew/AaKcd4_fgA11NSt9Tf4n c3a67a99fa1e76b6d2ec181ca4d443247554482d
```


## decimal · local-c3191e9383325765 · decimal.js

```text
already-fixed: night-crew/local-c3191e9383325765 f7b13335da7156278f59c66e15ce02ced81d66ee
```


## fast-xml-parser · local-3d18fc60b376b6e7 · src/validator.js

```text
already-fixed: night-crew/local-3d18fc60b376b6e7 308265d9771538638b6a1a5611a6727b77c60a96
```


## fast-xml-parser · local-0e9dc7a6b6f8f541 · src/xmlparser/OptionsBuilder.js

```text
already-fixed: night-crew/local-0e9dc7a6b6f8f541 d5fce3a434e817e050a274c2cb6b80adbfac3bcf
```


## fast-xml-parser · local-5bd08e85077098e5 · S3723 · src/validator.js:510 · accepted · gate not checked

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


## fast-xml-parser · local-6e844b0203c908d3 · S3723 · src/xmlparser/OrderedObjParser.js:819 · failed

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


