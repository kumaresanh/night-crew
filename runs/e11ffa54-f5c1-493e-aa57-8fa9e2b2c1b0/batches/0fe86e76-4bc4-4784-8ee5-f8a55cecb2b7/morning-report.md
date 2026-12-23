# Night Crew · real target · Local SonarJS (local)


```text
Night Crew: 0 of 3 attempts accepted; 0 integrated with both gates green.

Needs you
- local-1d00401b947792c3: behaviour identity not proven: <anonymous>, <anonymous>#63, subtract
- local-639803c083ddefa5: behaviour identity not proven: <anonymous>, convertBase
- local-89adeab55c49c105: behaviour identity not proven: <anonymous>, digitsToString

What went wrong
- local-1d00401b947792c3: behaviour identity not proven: <anonymous>, <anonymous>#63, subtract
- local-639803c083ddefa5: behaviour identity not proven: <anonymous>, convertBase
- local-89adeab55c49c105: behaviour identity not proven: <anonymous>, digitsToString

Numbers
Attempted 3 · Accepted 0 · Accepted on first try 0 · Accepted on retry 0 · Held 3 · Rejected 0 · Failed 0 · Already-fixed 1 · Branch needs-human 0
Canaries: 3 planted, 3 caught (rejected or held), 0 accepted
Merged after the gate 0 (confirmed green) · Gate pending 0

Picker: 14/28 past proven accepts · top log-odds adjustments: standalone 0.134 (n=4), small function 0.088 (n=5), low file churn -0.058 (n=15), nested or method -0.051 (n=8)
Limits: MAX_ISSUES=40 (process.env) · MAX_FIXES=40 (process.env) · MAX_RETRIES=2 (default) · FIXER_TIMEOUT_MS=60000 (default) · TEST_TIMEOUT_MS=90000 (default) · NIGHT_TIMEOUT_MS=21600000 (process.env)
Model limit: not reported · Queue complete
131 findings · 3 selected · 28831 passed / 0 failed / 0 pending
Baseline syntax: PASS
Real Tirion only; no simulated fixes.
0fe86e76-4bc4-4784-8ee5-f8a55cecb2b7 · b7de465205579ae728b9dd73b20b5670ff8adc72 · 2026-12-22T19:24:42.703Z → 2026-12-22T21:10:14.696Z
```


[All selection decisions](plan.json)

## local-1d00401b947792c3 · S1264 · decimal.js:2982 · needs-human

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


## local-639803c083ddefa5 · S1264 · decimal.js:2875 · needs-human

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


## local-89adeab55c49c105 · S1264 · decimal.js:2725 · needs-human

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


## local-c3191e9383325765 · decimal.js

```text
already-fixed: night-crew/local-c3191e9383325765 f7b13335da7156278f59c66e15ce02ced81d66ee
```


