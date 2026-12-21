# Night Crew · real target · Local SonarJS (no Cloud project configured)


```text
Attempted 1 · Accepted 1 · Rejected 0 · Needs-human 0 · Failed 0 · Already-fixed 0 · Branch needs-human 0
Model limit: not reported · Queue complete
176 findings · 1 selected · 341 passed / 0 failed / 2 pending
Baseline typecheck: PASS
Baseline lint: pre-existing failure: lint: exit 1; see raw output
Baseline build: PASS
Real Tirion only; no simulated fixes. No push, PR or merge. Local branches are not merge approvals.
452a84c4-6c64-40e3-a765-06019af80f96 · d92f44ff1046c42f6d67889737365e75ba664cf4 · 2026-12-21T22:55:49.791Z → 2026-12-21T22:59:45.776Z
```


[All selection decisions](plan.json)

## local-0e9dc7a6b6f8f541 · S1128 · src/xmlparser/OptionsBuilder.js:2 · accepted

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


