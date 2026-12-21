# Night Crew · real target queue


```text
Attempted 6 · Accepted 3 · Rejected 0 · Needs-human 3 · Failed 0 · Already-fixed 6 · Branch needs-human 0
Limits: MAX_ISSUES=6 (process.env) · MAX_FIXES=6 (process.env) · MAX_RETRIES=2 (default) · FIXER_TIMEOUT_MS=60000 (default) · TEST_TIMEOUT_MS=90000 (default) · NIGHT_TIMEOUT_MS=1800000 (process.env)
Model limit: not reported · Night time limit reached · no merge approval
5261af21-73b7-448a-bd07-a5153a51a60b · 2026-12-21T23:27:10.117Z → 2026-12-21T23:57:10.264Z
css-tree · Local SonarJS (no Cloud project configured) · 3 attempted · f8980154f79110833bf56c391cd45fe5f9205752
decimal · Local SonarJS (no Cloud project configured) · 1 attempted · b7de465205579ae728b9dd73b20b5670ff8adc72
fast-xml-parser · Local SonarJS (no Cloud project configured) · 2 attempted · d92f44ff1046c42f6d67889737365e75ba664cf4
```


[css-tree: plan](batches/92afe2b8-6471-4da5-a0c2-cf9fd547379d/plan.json) · [decimal: plan](batches/412ecd30-a016-4807-83cd-22988498da0d/plan.json) · [fast-xml-parser: plan](batches/1d403d73-110c-4c69-a071-c510d1c756d1/plan.json)

## css-tree · local-62618a5ecf41f4a1 · S1066 · lib/walker/create.js:179 · accepted

```text
Merge this if statement with the nested one.
16725/16725 tests passed; rule cleared; 7 changed lines; executable lines covered
Tests: 16725 passed / 0 failed / 2 pending → 16725 passed / 0 failed / 2 pending
Changed lines: {"added":[179,180,181],"removed":[179,180,181,182]} (removed: baseline; added: post-fix)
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
Tirion: done; gpt-6.3-astra; 3 steps; 23456 ms wall
Session: 28494 input, 264 output, 25779 cached input tokens; $0.042591 (local estimate, covered by subscription)
Turn: 28494 input, 264 output, 25779 cached input tokens; $0.042591 (local estimate, covered by subscription)
Branch: night-crew/local-62618a5ecf41f4a1 44d379aef32a4837ffc6f85b6be18fc9a3c84f75
Gate: gate not checked · no merge approval

diff --git a/lib/walker/create.js b/lib/walker/create.js
index ca76e03..a3161b9 100644
--- a/lib/walker/create.js
+++ b/lib/walker/create.js
@@ -176,10 +176,9 @@ export function createWalker(config) {
                 return false;
             }
 
-            if (iterators.hasOwnProperty(node.type)) {
-                if (iterators[node.type](node, context, walkNode, walkReducer)) {
-                    return true;
-                }
+            if (iterators.hasOwnProperty(node.type) &&
+                iterators[node.type](node, context, walkNode, walkReducer)) {
+                return true;
             }
 
             if (leave.call(context, node, item, list) === breakWalk) {
```


## css-tree · local-642aa7d4ccb5f0a7 · S1066 · lib/lexer/Lexer.js:293 · accepted

```text
Merge this if statement with the nested one.
16725/16725 tests passed; rule cleared; 7 changed lines; executable lines covered
Tests: 16725 passed / 0 failed / 2 pending → 16725 passed / 0 failed / 2 pending
Changed lines: {"added":[293,294,295],"removed":[293,294,295,296]} (removed: baseline; added: post-fix)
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
Tirion: done; gpt-6.3-astra; 3 steps; 20263 ms wall
Session: 28703 input, 307 output, 25857 cached input tokens; $0.045390 (local estimate, covered by subscription)
Turn: 28703 input, 307 output, 25857 cached input tokens; $0.045390 (local estimate, covered by subscription)
Branch: night-crew/local-642aa7d4ccb5f0a7 4d32f46e226027fc3e17610bb500dbc79ad0f5e9
Gate: gate not checked · no merge approval

diff --git a/lib/lexer/Lexer.js b/lib/lexer/Lexer.js
index d09f574..e506638 100644
--- a/lib/lexer/Lexer.js
+++ b/lib/lexer/Lexer.js
@@ -290,10 +290,9 @@ export class Lexer {
             return new SyntaxError('At-rule `@' + atruleName + '` should not contain a prelude');
         }
 
-        if (atrule.prelude && !prelude) {
-            if (!matchSyntax(this, atrule.prelude, '', false).matched) {
-                return new SyntaxError('At-rule `@' + atruleName + '` should contain a prelude');
-            }
+        if (atrule.prelude && !prelude &&
+            !matchSyntax(this, atrule.prelude, '', false).matched) {
+            return new SyntaxError('At-rule `@' + atruleName + '` should contain a prelude');
         }
     }
     checkAtruleDescriptorName(atruleName, descriptorName) {
```


## css-tree · local-7fe374fd170bc1bf · S1066 · lib/syntax/node/Raw.js:4 · needs-human

```text
Merge this if statement with the nested one.
not proven by tests: {"before":[8],"after":[7]}
Tests: 16725 passed / 0 failed / 2 pending → 16725 passed / 0 failed / 2 pending
Changed lines: {"added":[4,5,6,7],"removed":[4,5,6,7,8,9]} (removed: baseline; added: post-fix)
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
FAIL Coverage: not proven by tests: {"before":[8],"after":[7]}
PASS Behaviour identity: structural: merge nested if
PASS Integrity: pass
Tirion: done; gpt-6.3-astra; 3 steps; 20879 ms wall
Session: 27904 input, 302 output, 25447 cached input tokens; $0.041914 (local estimate, covered by subscription)
Turn: 27904 input, 302 output, 25447 cached input tokens; $0.041914 (local estimate, covered by subscription)
Branch: none
Gate: gate not checked · no merge approval

diff --git a/lib/syntax/node/Raw.js b/lib/syntax/node/Raw.js
index 0c2ea69..47dd674 100644
--- a/lib/syntax/node/Raw.js
+++ b/lib/syntax/node/Raw.js
@@ -1,12 +1,10 @@
 import { WhiteSpace } from '../../tokenizer/index.js';
 
 function getOffsetExcludeWS() {
-    if (this.tokenIndex > 0) {
-        if (this.lookupType(-1) === WhiteSpace) {
-            return this.tokenIndex > 1
-                ? this.getTokenStart(this.tokenIndex - 1)
-                : this.firstCharOffset;
-        }
+    if (this.tokenIndex > 0 && this.lookupType(-1) === WhiteSpace) {
+        return this.tokenIndex > 1
+            ? this.getTokenStart(this.tokenIndex - 1)
+            : this.firstCharOffset;
     }
 
     return this.tokenStart;
```


## decimal · local-49ecce682e1a1a8f · S1854 · decimal.js:4392 · needs-human

```text
Remove this useless assignment to variable "t".
behaviour identity not proven: <anonymous>, taylorSeries
Tests: 28831 passed / 0 failed / 0 pending → 28831 passed / 0 failed / 0 pending
Changed lines: {"added":[],"removed":[4370,4389,4392,4393]} (removed: baseline; added: post-fix)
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
PASS Rule rescan: pass
PASS Coverage: pass
FAIL Behaviour identity: behaviour identity not proven: <anonymous>, taylorSeries
PASS Integrity: pass
Tirion: done; gpt-6.3-astra; 5 steps; 33281 ms wall
Session: 52177 input, 576 output, 47017 cached input tokens; $0.083125 (local estimate, covered by subscription)
Turn: 52177 input, 576 output, 47017 cached input tokens; $0.083125 (local estimate, covered by subscription)
Branch: none
Gate: gate not checked · no merge approval

diff --git a/decimal.js b/decimal.js
index d0be639..2a4001e 100644
--- a/decimal.js
+++ b/decimal.js
@@ -4367,7 +4367,6 @@
   // Calculate Taylor series for `cos`, `cosh`, `sin` and `sinh`.
   function taylorSeries(Ctor, n, x, y, isHyperbolic) {
     var j, t, u, x2,
-      i = 1,
       pr = Ctor.precision,
       k = Math.ceil(pr / LOG_BASE);
 
@@ -4386,11 +4385,8 @@
         if (j == -1) break;
       }
 
-      j = u;
       u = y;
       y = t;
-      t = j;
-      i++;
     }
 
     external = true;
```


## fast-xml-parser · local-48e81075f3541c79 · S1128 · src/xmlparser/OptionsBuilder.js:2 · needs-human

```text
Remove this unused import of 'CURRENCY'.
behaviour identity not proven: module scope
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
PASS Rule rescan: pass
PASS Coverage: pass
FAIL Behaviour identity: behaviour identity not proven: module scope
PASS Integrity: pass
Tirion: done; gpt-6.3-astra; 3 steps; 17949 ms wall
Session: 30299 input, 183 output, 26769 cached input tokens; $0.046266 (local estimate, covered by subscription)
Turn: 30299 input, 183 output, 26769 cached input tokens; $0.046266 (local estimate, covered by subscription)
Branch: none
Gate: gate not checked · no merge approval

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


## fast-xml-parser · local-3d18fc60b376b6e7 · S1066 · src/validator.js:293 · accepted

```text
Merge this if statement with the nested one.
341/341 tests passed; rule cleared; 8 changed lines; executable lines covered
Tests: 341 passed / 0 failed / 2 pending → 341 passed / 0 failed / 2 pending
Changed lines: {"added":[293,294,295],"removed":[293,294,295,296,297]} (removed: baseline; added: post-fix)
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
PASS Rule rescan: pass
PASS Coverage: pass
PASS Behaviour identity: structural: merge nested if
PASS Integrity: pass
Tirion: done; gpt-6.3-astra; 5 steps; 34154 ms wall
Session: 53066 input, 561 output, 48604 cached input tokens; $0.077575 (local estimate, covered by subscription)
Turn: 53066 input, 561 output, 48604 cached input tokens; $0.077575 (local estimate, covered by subscription)
Branch: night-crew/local-3d18fc60b376b6e7 308265d9771538638b6a1a5611a6727b77c60a96
Gate: gate not checked · no merge approval

diff --git a/src/validator.js b/src/validator.js
index 0f271b8..1465530 100644
--- a/src/validator.js
+++ b/src/validator.js
@@ -290,11 +290,9 @@ function readAttributeStr(xmlData, i) {
       } else {
         startChar = '';
       }
-    } else if (xmlData[i] === '>') {
-      if (startChar === '') {
-        tagClosed = true;
-        break;
-      }
+    } else if (xmlData[i] === '>' && startChar === '') {
+      tagClosed = true;
+      break;
     }
     attrStr += xmlData[i];
   }
```


## css-tree · local-2ead47d79c2b79e9 · lib/parser/SyntaxError.js

```text
already-fixed: night-crew/local-2ead47d79c2b79e9 4b33572c05d01927d020eb97795e50a50261589a
```


## css-tree · local-13f044e7a6a931a6 · lib/utils/names.js

```text
already-fixed: night-crew/local-13f044e7a6a931a6 ff476639630468f6cf1204c1685ae656649cc39d
```


## css-tree · local-30f4b683c3a9703e · lib/lexer/match.js

```text
already-fixed: night-crew/local-30f4b683c3a9703e 139fa6fd271565d108e22e43fd03c21698178a2b
```


## css-tree · local-5001b543686e2663 · lib/tokenizer/TokenStream.js

```text
already-fixed: night-crew/local-5001b543686e2663 ce9606e3a0d1847235d2ca3a03969f365b56ed55
```


## decimal · local-c3191e9383325765 · decimal.js

```text
already-fixed: night-crew/local-c3191e9383325765 f7b13335da7156278f59c66e15ce02ced81d66ee
```


## fast-xml-parser · local-0e9dc7a6b6f8f541 · src/xmlparser/OptionsBuilder.js

```text
already-fixed: night-crew/local-0e9dc7a6b6f8f541 d5fce3a434e817e050a274c2cb6b80adbfac3bcf
```


