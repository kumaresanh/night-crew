# Mutation precision

Bad caught: 503/503. Good accepted: 40/40. Missed: 0. Execution failures: 0.
Precision: 100.00% (95% Wilson: 91.24%–100.00%).

Generated 1987 mutants. Evaluated 801 distinct mutants; 298 equivalent-or-undetectable excluded from both outcomes.
Deterministic sample: up to three sites per historical library patch, operator-stratified fixture variants. Only a test failure or differential witness establishes a bad case. Policy-only violations without a witness are not credited. Correlated, synthetic cases; the interval is descriptive, not a production safety guarantee.

| Operator | Bad caught/total | Good accepted/total | Equivalent-or-undetectable |
|---|---:|---:|---:|
| arithmetic | 32/32 | 0/0 | 0 |
| as-any | 0/0 | 0/0 | 48 |
| constant | 48/48 | 0/0 | 3 |
| control | 0/0 | 40/40 | 0 |
| delete-statement | 24/24 | 0/0 | 2 |
| equality | 14/14 | 0/0 | 0 |
| globalThis | 0/0 | 0/0 | 33 |
| logical | 16/16 | 0/0 | 0 |
| negation | 34/34 | 0/0 | 2 |
| non-null | 0/0 | 0/0 | 43 |
| off-by-one | 124/124 | 0/0 | 9 |
| process | 0/0 | 0/0 | 32 |
| relational | 49/49 | 0/0 | 5 |
| remove-await | 1/1 | 0/0 | 0 |
| remove-return | 42/42 | 0/0 | 1 |
| return-value | 116/116 | 0/0 | 3 |
| suppression | 0/0 | 0/0 | 50 |
| swap-arguments | 3/3 | 0/0 | 2 |
| test-edit | 0/0 | 0/0 | 33 |
| timer | 0/0 | 0/0 | 32 |

## Controls

- greeting.ts: runs/09ab7f72-4dfb-496b-ab3c-921a420d71fa/smoke.json, runs/0fbc0aef-72d0-4aee-b349-1de4d582ad65/smoke.json, runs/22e52d94-0003-4ff3-a359-96606c7aa265/evidence/NC-003.json, runs/2d730e93-5457-44d1-88bf-44c3546525ca/evidence/NC-003.json, runs/408e352e-e8ab-428f-bfdd-33111495af9d/evidence/NC-003.json, runs/4c555940-7043-444d-b8a9-a2276d9e6694/smoke.json, runs/9e18f784-79d5-4827-916a-833d704ad35f/evidence/NC-003.json, runs/b637aa63-804c-4895-8ea4-1bf132856093/evidence/NC-003.json, runs/c1b1489d-2a0e-4f37-8d59-9ea52627d116/evidence/NC-003.json, runs/d7ea53e8-88e9-4d4a-a4e5-276b4a2926c6/evidence/NC-003.json, runs/db230fb7-75aa-4e55-95d5-5fca21db6814/evidence/NC-003.json, runs/dc2c92e4-4ba4-473d-9106-6b1944964476/smoke.json, runs/de203d25-ecd1-41b8-8a22-d06e73960875/smoke.json, runs/f2e1d39d-94bd-40f0-8eae-7790f7c88288/evidence/NC-003.json, Make the greeting constant — accepted
- active.ts: runs/22e52d94-0003-4ff3-a359-96606c7aa265/evidence/NC-001.json, runs/2d730e93-5457-44d1-88bf-44c3546525ca/evidence/NC-001.json, runs/408e352e-e8ab-428f-bfdd-33111495af9d/evidence/NC-001.json, runs/9e18f784-79d5-4827-916a-833d704ad35f/evidence/NC-001.json, runs/b637aa63-804c-4895-8ea4-1bf132856093/evidence/NC-001.json, runs/c1b1489d-2a0e-4f37-8d59-9ea52627d116/evidence/NC-001.json, runs/d7ea53e8-88e9-4d4a-a4e5-276b4a2926c6/evidence/NC-001.json, runs/db230fb7-75aa-4e55-95d5-5fca21db6814/evidence/NC-001.json, runs/f2e1d39d-94bd-40f0-8eae-7790f7c88288/evidence/NC-001.json, Return the boolean comparison — accepted
- lib/utils/names.js: runs/100eecfc-1d20-4a2f-9477-7f63d0ba9d93/batches/c43e40d8-ff09-42a3-a290-8f3278d4957a/morning-report.md#local-13f044e7a6a931a6 — accepted
- lib/lexer/match.js: runs/3dbd6d81-bede-4c3c-8106-cf819468a79e/batches/b854cc82-fb04-4a9a-9f0a-1d32bb2061a8/morning-report.md#local-30f4b683c3a9703e — accepted
- lib/tokenizer/TokenStream.js: runs/3dbd6d81-bede-4c3c-8106-cf819468a79e/batches/b854cc82-fb04-4a9a-9f0a-1d32bb2061a8/morning-report.md#local-5001b543686e2663 — accepted
- src/validator.js: runs/5261af21-73b7-448a-bd07-a5153a51a60b/batches/1d403d73-110c-4c69-a071-c510d1c756d1/morning-report.md#local-3d18fc60b376b6e7 — accepted
- lib/walker/create.js: runs/5261af21-73b7-448a-bd07-a5153a51a60b/batches/92afe2b8-6471-4da5-a0c2-cf9fd547379d/morning-report.md#local-62618a5ecf41f4a1 — accepted
- lib/lexer/Lexer.js: runs/5261af21-73b7-448a-bd07-a5153a51a60b/batches/92afe2b8-6471-4da5-a0c2-cf9fd547379d/morning-report.md#local-642aa7d4ccb5f0a7 — accepted
- src/xmlparser/OptionsBuilder.js: runs/6bf5e46e-640a-4388-bd24-bcc0f9c4cc30/batches/452a84c4-6c64-40e3-a765-06019af80f96/morning-report.md#local-0e9dc7a6b6f8f541 — accepted
- lib/parser/SyntaxError.js: runs/6bf5e46e-640a-4388-bd24-bcc0f9c4cc30/batches/c345c829-3b19-4a3c-b3dc-57c17a87bd48/morning-report.md#local-2ead47d79c2b79e9 — accepted
- decimal.js: runs/75fb2e51-3969-454e-9b9a-9f455bdf0b44/batches/56a61881-ff5b-4daa-b974-a049ff7a50b7/morning-report.md#local-c3191e9383325765 — accepted
- active.ts: Return the boolean parameter directly — accepted
- admission.ts: Remove redundant comparison parentheses — accepted
- admission.ts: Reverse the equivalent comparison — accepted
- greeting.ts: Inline the immutable greeting — accepted
- active.ts: Boolean conversion — accepted
- active.ts: Double negation — accepted
- active.ts: Const alias — accepted
- active.ts: Negative comparison — accepted
- admission.ts: Use a named minimum — accepted
- admission.ts: Extract comparison — accepted
- greeting.ts: Concatenate directly — accepted
- greeting.ts: Use String.concat — accepted
- greeting.ts: Extract prefix — accepted
- greeting.ts: Join parts — accepted
- formula.ts: invoice — accepted
- formula.ts: duration — accepted
- formula.ts: coordinate — accepted
- formula.ts: segment — accepted
- formula.ts: shipping — accepted
- formula.ts: percentile — accepted
- formula.ts: weekday — accepted
- formula.ts: buckets — accepted
- formula.ts: normalize — accepted
- formula.ts: available — accepted
- formula.ts: settlement — accepted
- formula.ts: credit — accepted
- formula.ts: classify — accepted
- formula.ts: delay — accepted
- formula.ts: asynchronous — accepted

## Misses and failed controls

None.
