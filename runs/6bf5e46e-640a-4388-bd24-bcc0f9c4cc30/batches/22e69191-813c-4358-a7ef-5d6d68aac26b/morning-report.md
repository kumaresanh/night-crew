# Night Crew · real target · Local SonarJS (no Cloud project configured)


```text
Attempted 1 · Accepted 0 · Rejected 1 · Needs-human 0 · Failed 0 · Already-fixed 1 · Branch needs-human 0
Model limit: not reported · Queue complete
131 findings · 1 selected · 28831 passed / 0 failed / 0 pending
Baseline syntax: PASS
Real Tirion only; no simulated fixes. No push, PR or merge. Local branches are not merge approvals.
22e69191-813c-4358-a7ef-5d6d68aac26b · b7de465205579ae728b9dd73b20b5670ff8adc72 · 2026-12-21T22:55:49.791Z → 2026-12-21T22:58:59.322Z
```


[All selection decisions](plan.json)

## local-49ecce682e1a1a8f · S1854 · decimal.js:4392 · rejected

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


## local-c3191e9383325765 · decimal.js

```text
already-fixed: night-crew/local-c3191e9383325765 f7b13335da7156278f59c66e15ce02ced81d66ee
```


