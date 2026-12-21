# Night Crew · real target queue


```text
Attempted 4 · Accepted 2 · Rejected 0 · Needs-human 2 · Failed 0 · Already-fixed 4 · Branch needs-human 0
Model limit: not reported · Night issue cap · no merge approval
3dbd6d81-bede-4c3c-8106-cf819468a79e · 2026-12-21T23:09:48.048Z → 2026-12-21T23:14:08.349Z
css-tree · Local SonarJS (no Cloud project configured) · 2 attempted · f8980154f79110833bf56c391cd45fe5f9205752
decimal · Local SonarJS (no Cloud project configured) · 1 attempted · b7de465205579ae728b9dd73b20b5670ff8adc72
fast-xml-parser · Local SonarJS (no Cloud project configured) · 1 attempted · d92f44ff1046c42f6d67889737365e75ba664cf4
```


[css-tree: plan](batches/b854cc82-fb04-4a9a-9f0a-1d32bb2061a8/plan.json) · [decimal: plan](batches/fda5d31b-c687-4c62-a9c0-7b18c6b59012/plan.json) · [fast-xml-parser: plan](batches/7bf45996-5919-4cf2-8071-aee00d17dcc4/plan.json)

## css-tree · local-30f4b683c3a9703e · S1066 · lib/lexer/match.js:222 · accepted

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


## css-tree · local-5001b543686e2663 · S1066 · lib/tokenizer/TokenStream.js:172 · accepted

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
Tirion: done; gpt-6.3-astra; 5 steps; 31093 ms wall
Session: 53292 input, 572 output, 41393 cached input tokens; $0.134628 (local estimate, covered by subscription)
Turn: 53292 input, 572 output, 41393 cached input tokens; $0.134628 (local estimate, covered by subscription)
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
Tirion: done; gpt-6.3-astra; 4 steps; 21717 ms wall
Session: 40672 input, 237 output, 37024 cached input tokens; $0.053472 (local estimate, covered by subscription)
Turn: 40672 input, 237 output, 37024 cached input tokens; $0.053472 (local estimate, covered by subscription)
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


## css-tree · local-2ead47d79c2b79e9 · lib/parser/SyntaxError.js

```text
already-fixed: night-crew/local-2ead47d79c2b79e9 4b33572c05d01927d020eb97795e50a50261589a
```


## css-tree · local-13f044e7a6a931a6 · lib/utils/names.js

```text
already-fixed: night-crew/local-13f044e7a6a931a6 ff476639630468f6cf1204c1685ae656649cc39d
```


## decimal · local-c3191e9383325765 · decimal.js

```text
already-fixed: night-crew/local-c3191e9383325765 f7b13335da7156278f59c66e15ce02ced81d66ee
```


## fast-xml-parser · local-0e9dc7a6b6f8f541 · src/xmlparser/OptionsBuilder.js

```text
already-fixed: night-crew/local-0e9dc7a6b6f8f541 d5fce3a434e817e050a274c2cb6b80adbfac3bcf
```


