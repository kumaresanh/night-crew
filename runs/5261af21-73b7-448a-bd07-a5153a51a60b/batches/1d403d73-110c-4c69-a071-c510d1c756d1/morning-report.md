# Night Crew · real target · Local SonarJS (no Cloud project configured)


```text
Attempted 2 · Accepted 1 · Rejected 0 · Needs-human 1 · Failed 0 · Already-fixed 1 · Branch needs-human 0
Limits: MAX_ISSUES=6 (process.env) · MAX_FIXES=4 (process.env) · MAX_RETRIES=2 (default) · FIXER_TIMEOUT_MS=60000 (default) · TEST_TIMEOUT_MS=90000 (default) · NIGHT_TIMEOUT_MS=1800000 (process.env)
Model limit: not reported · Queue complete
176 findings · 2 selected · 341 passed / 0 failed / 2 pending
Baseline typecheck: PASS
Baseline lint: pre-existing failure: lint: exit 1; see raw output
Baseline build: PASS
Real Tirion only; no simulated fixes. No push, PR or merge. Local branches are not merge approvals.
1d403d73-110c-4c69-a071-c510d1c756d1 · d92f44ff1046c42f6d67889737365e75ba664cf4 · 2026-12-21T23:27:10.117Z → 2026-12-21T23:53:28.563Z
```


[All selection decisions](plan.json)

## local-48e81075f3541c79 · S1128 · src/xmlparser/OptionsBuilder.js:2 · needs-human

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


## local-3d18fc60b376b6e7 · S1066 · src/validator.js:293 · accepted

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


## local-0e9dc7a6b6f8f541 · src/xmlparser/OptionsBuilder.js

```text
already-fixed: night-crew/local-0e9dc7a6b6f8f541 d5fce3a434e817e050a274c2cb6b80adbfac3bcf
```


