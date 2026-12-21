# Night Crew · real target · Local SonarJS (no Cloud project configured)


```text
Attempted 3 · Accepted 2 · Rejected 0 · Needs-human 1 · Failed 0 · Already-fixed 4 · Branch needs-human 0
Limits: MAX_ISSUES=6 (process.env) · MAX_FIXES=6 (process.env) · MAX_RETRIES=2 (default) · FIXER_TIMEOUT_MS=60000 (default) · TEST_TIMEOUT_MS=90000 (default) · NIGHT_TIMEOUT_MS=1800000 (process.env)
Model limit: not reported · Queue complete
941 findings · 3 selected · 16725 passed / 0 failed / 2 pending
Baseline lint: PASS
Baseline build: PASS
Real Tirion only; no simulated fixes. No push, PR or merge. Local branches are not merge approvals.
92afe2b8-6471-4da5-a0c2-cf9fd547379d · f8980154f79110833bf56c391cd45fe5f9205752 · 2026-12-21T23:27:10.117Z → 2026-12-21T23:38:37.019Z
```


[All selection decisions](plan.json)

## local-62618a5ecf41f4a1 · S1066 · lib/walker/create.js:179 · accepted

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


## local-642aa7d4ccb5f0a7 · S1066 · lib/lexer/Lexer.js:293 · accepted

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


## local-7fe374fd170bc1bf · S1066 · lib/syntax/node/Raw.js:4 · needs-human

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


## local-2ead47d79c2b79e9 · lib/parser/SyntaxError.js

```text
already-fixed: night-crew/local-2ead47d79c2b79e9 4b33572c05d01927d020eb97795e50a50261589a
```


## local-13f044e7a6a931a6 · lib/utils/names.js

```text
already-fixed: night-crew/local-13f044e7a6a931a6 ff476639630468f6cf1204c1685ae656649cc39d
```


## local-30f4b683c3a9703e · lib/lexer/match.js

```text
already-fixed: night-crew/local-30f4b683c3a9703e 139fa6fd271565d108e22e43fd03c21698178a2b
```


## local-5001b543686e2663 · lib/tokenizer/TokenStream.js

```text
already-fixed: night-crew/local-5001b543686e2663 ce9606e3a0d1847235d2ca3a03969f365b56ed55
```


