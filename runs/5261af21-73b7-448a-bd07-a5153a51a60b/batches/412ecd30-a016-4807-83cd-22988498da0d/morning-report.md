# Night Crew · real target · Local SonarJS (no Cloud project configured)


```text
Attempted 1 · Accepted 0 · Rejected 0 · Needs-human 1 · Failed 0 · Already-fixed 1 · Branch needs-human 0
Limits: MAX_ISSUES=6 (process.env) · MAX_FIXES=4 (process.env) · MAX_RETRIES=2 (default) · FIXER_TIMEOUT_MS=60000 (default) · TEST_TIMEOUT_MS=90000 (default) · NIGHT_TIMEOUT_MS=1800000 (process.env)
Model limit: not reported · Queue complete
131 findings · 1 selected · 28831 passed / 0 failed / 0 pending
Baseline syntax: PASS
Real Tirion only; no simulated fixes. No push, PR or merge. Local branches are not merge approvals.
412ecd30-a016-4807-83cd-22988498da0d · b7de465205579ae728b9dd73b20b5670ff8adc72 · 2026-12-21T23:27:10.117Z → 2026-12-21T23:43:33.350Z
```


[All selection decisions](plan.json)

## local-49ecce682e1a1a8f · S1854 · decimal.js:4392 · needs-human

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


## local-c3191e9383325765 · decimal.js

```text
already-fixed: night-crew/local-c3191e9383325765 f7b13335da7156278f59c66e15ce02ced81d66ee
```


