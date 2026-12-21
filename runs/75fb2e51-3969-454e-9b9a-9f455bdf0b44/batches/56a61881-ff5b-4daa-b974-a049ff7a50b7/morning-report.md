# Night Crew · real target · Local SonarJS (no Cloud project configured)


```text
Attempted 1 · Accepted 1 · Rejected 0 · Needs-human 0 · Failed 0
Model limit: not reported · Queue complete
131 findings · 1 selected · 28831 passed / 0 failed / 0 pending
Baseline syntax: PASS
Real Tirion only; no simulated fixes. No push, PR or merge. Local branches are not merge approvals.
56a61881-ff5b-4daa-b974-a049ff7a50b7 · b7de465205579ae728b9dd73b20b5670ff8adc72 · 2026-12-21T18:13:21.139Z → 2026-12-21T18:16:02.885Z
```


[All selection decisions](plan.json)

## local-c3191e9383325765 · S1940 · decimal.js:1710 · accepted

```text
Use the opposite operator (<=) instead.
28831/28831 tests passed; rule cleared; 2 changed lines covered
Tests: 28831 passed / 0 failed / 0 pending → 28831 passed / 0 failed / 0 pending
Changed lines: {"added":[1710],"removed":[1710]} (removed: baseline; added: post-fix)
PASS Baseline: pass
PASS Fixer artifacts: pass
PASS Scope: pass
PASS Diff budget: pass
PASS Hiding: pass
PASS Tests: pass
PASS Test identities: pass
PASS syntax: pass
PASS Rule rescan: pass
PASS Coverage: pass
PASS Integrity: pass
Tirion: done; gpt-6.3-astra; 4 steps; 27635 ms wall
Session: 37713 input, 315 output, 34963 cached input tokens; $0.048584 (local estimate, covered by subscription)
Turn: 37713 input, 315 output, 34963 cached input tokens; $0.048584 (local estimate, covered by subscription)
Branch: night-crew/local-c3191e9383325765 f7b13335da7156278f59c66e15ce02ced81d66ee
Gate: gate not checked · no merge approval

diff --git a/decimal.js b/decimal.js
index d0be639..1a93809 100644
--- a/decimal.js
+++ b/decimal.js
@@ -1707,7 +1707,7 @@
     if (d && !d[0]) return new Ctor(0);
 
     // Negative, -Infinity or NaN?
-    if (!(x.s > 0)) return new Ctor(NaN);
+    if (x.s <= 0 || !x.s) return new Ctor(NaN);
 
     return d ? root(x, 2) : new Ctor(x);
   };
```


