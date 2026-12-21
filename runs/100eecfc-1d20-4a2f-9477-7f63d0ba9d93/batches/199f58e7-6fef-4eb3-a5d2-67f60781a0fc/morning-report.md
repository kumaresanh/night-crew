# Night Crew · real target · Local SonarJS (no Cloud project configured)


```text
Attempted 1 · Accepted 0 · Rejected 1 · Needs-human 0 · Failed 0
Model limit: not reported · Queue complete
176 findings · 1 selected · 341 passed / 0 failed / 2 pending
Baseline typecheck: PASS
Baseline lint: pre-existing failure: lint: exit 1; see raw output
Baseline build: PASS
Real Tirion only; no simulated fixes. No push, PR or merge. Local branches are not merge approvals.
199f58e7-6fef-4eb3-a5d2-67f60781a0fc · d92f44ff1046c42f6d67889737365e75ba664cf4 · 2026-12-21T22:31:28.418Z → 2026-12-21T22:35:30.201Z
```


[All selection decisions](plan.json)

## local-0e9dc7a6b6f8f541 · S1128 · src/xmlparser/OptionsBuilder.js:2 · rejected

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


