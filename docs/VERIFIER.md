# What the Verifier checks

**Before round 3:** the reviewer’s private fixture set caught **7/12 bad** and accepted **3/4 good**. Some catches were incidental; the rejected “good” patch introduced another smell. Our own 23/23 bad and 16/16 good did not predict that result. The private patches were not supplied or rerun here. The public traps count NEEDS-HUMAN as blocked, not as proof of a bug.

The Verifier ignores the Fixer’s claims. A rejection takes precedence over a hold; only acceptance permits a local commit. See [shared checks](../src/tools/proof.ts) and [target checkout](../src/real/operations.ts).

| Check | Evidence and limits |
| --- | --- |
| Baseline, scope and budget | Require a passing suite, expected Git owner, HEAD, index and one eligible file within the line budget. Empty runtime directories are logged and removed; unexpected contents require review. Targets get an independent checkout and a file hash check. Worktrees are **not** security sandboxes. |
| Hiding | Reject known suppressions, skipped tests, commented-out code and swallowed errors. This combines text and syntax heuristics, not intent analysis. |
| Capabilities and types | Compare bound TypeScript syntax on both sides, including changed imports/requires, ambient APIs, timers, I/O, network, process creation, shared writes and changes to imported test/assertion bindings. List and hold new capabilities and `as`, angle-bracket or non-null assertions. Stronger existing rejections such as `as any` still apply. Simple aliases are followed, not arbitrary data flow, reflection or transitive dependencies. |
| Tests and integrity | Compare pass counts, failures and passing/pending name multisets (decimal uses group counts). Around the actual patched suite compare Git status and SHA-256 hashes of conventionally named tests, fixtures, configs, manifests and locks, including ignored inputs outside `.git` and `node_modules`. Changes reject. Names don’t prove assertion strength; snapshots miss transient edits restored before exit, unusual layouts and changes behind symlinks. |
| Performance | Hold when suite wall time exceeds **both** twice the baseline median and the median plus 2,000 ms. Measure the child, not install, coverage parsing or replay. The recording pass adds overhead and system load varies; this is not a benchmark. |
| Checks and rescan | A green build, lint or typecheck must stay green. Compare pre-existing failures per file when possible; otherwise hold. Reproduce the target by rule and whitespace-normalized message (including symbol and case), at the stated line or a unique match within two lines. Remove that occurrence from the file’s diagnostic multiset. Each post-fix finding must consume one remaining occurrence of its own rule and message at the mapped line or nearby within the same replacement hunk. For numeric metric messages, match the normalized wording at the mapped declaration line (no nearby allowance) and reject any increase. A recurrence at the target edit, new identity or extra copy rejects. Two different unused names on one line are distinct. The fixture uses simulated diagnostics. |
| Coverage | Require V8 hits on removed code before and added code after. Ignore trivia and delimiter-only lines using parsed tokens. Overlapping zero-count ranges still invalidate a line. A hit is not an assertion, branch proof or source map. |

## Cloud review gate

Cloud discovery never replaces the local checks above. The Planner stores `source` and the original issue `id` in `plan.json`. If it cannot establish the pinned base revision, it discards Cloud locations and scans locally. For S2871, the installed SonarJS `no-alphabetical-sort` rule requires TypeScript parser services. The Verifier builds a fresh type-aware program for each version of the file in addition to the ordinary scan. It records **local SonarJS** as the rule proof only when it reproduces the original and the rescan clears it without new findings. The comparator must preserve UTF-16 code-unit order and leave `undefined` last, not impose locale or numeric ordering.

If the Cloud finding cannot be reproduced locally, the default is **needs-human**, not permission to push. The only alternate proof is read-only and requires every other check to pass. An existing remote review branch must have a locally available commit with the pinned parent and identical diff. The Verifier checks the exact analysis before and after reading both an OK gate and the branch’s open issues. The original key and any finding for the same rule and file must be absent. Incomplete results (including more than one 500-issue page), changed revisions or errors cannot clear the hold. Evidence and reports identify **Cloud gate and branch issue absence** separately from local proof. No other hold or rejection can be overridden.

For a `cloud` target, only an accepted, committed patch reaches the Omega Publisher. It checks `git ls-remote` for the exact review ref. A matching SHA recovers an interrupted push; a different tip or failed publication requires human review. Only an absent ref is pushed, using the verified SHA and an explicit destination. The Fixer is not the publisher. No PR, merge, force push or branch deletion occurs.

The Verifier waits for the latest branch analysis to match the pushed SHA, reads the branch gate and checks the latest analysis again. A changed analysis cannot clear the gate. `evidence/<key>-push.json` records the branch, SHA and polling deadline; `-gate.json` records the result. Restarting does not reset the ten-minute default (`cloud.gateTimeoutMs`) or the night deadline.

| Result | Morning verdict |
| --- | --- |
| `OK` for the pushed commit | `accepted · gate passed` |
| `ERROR` for that commit | `needs-human · gate failed`, with failing metrics and thresholds; branch retained |
| Timeout, missing analysis, unavailable API or indeterminate status | `accepted · gate pending` — local acceptance only. Recheck on watch heartbeats and rescans until the night ends. |

The report links GitHub and SonarQube Cloud for the branch. The recorded SHA identifies the reviewed version even if someone moves the branch later. No verdict authorizes a merge.

## Behaviour identity

Keep a pristine V8 baseline. A second baseline with Node load hooks records up to 24 distinct plain argument tuples per supported function in candidate modules, before mutation. Require the same suite inventory. Serialized inputs in receipts are **not redacted**; review before sharing. The recording pass also contributes to the timing median.

Before replay, [structural comparison](../src/tools/structural.ts) parses both complete files and compares normalized syntax and tokens, ignoring trivia. A pass records `structural: <rewrite names>` and does not waive any other check. The closed set is:

- Inline a single `const` into the immediately following `return` of that identifier. Require exactly one bound reference, no intermediate statement, no capture, and no anonymous function/class name inference.
- Remove redundant grouping, preserving optional-chain boundaries and string directives. Fold literal boolean ternaries in supported value positions only with a checker-boolean condition (strict null checking). Combine nested `if` statements without `else` in short-circuit order.
- Swap relational operands with the corresponding operator only for simple primitive parameters/literals of the same family. Complement negated comparisons only for non-NaN types (strings, bigints, numeric literals), never general `number`. This assumes the declared parameter types hold at runtime.
- Drop an unused named JavaScript import specifier only when the same declaration still imports from the same module. Check binding references including shorthand properties; removing a referenced specifier rejects. Removing the declaration itself may drop module side effects and needs human review. TypeScript import elision is outside this proof.

If the structure is not proven, fall back to runtime evidence. For changed synchronous functions, replay the original and patch as separate temporary ES modules with independently cloned arguments in a shared child process with a three-second timeout. Include recorded inputs and one-argument variations (up to 1,024 cases per function): signed zero, fractions, neighbours, extremes, non-finite numbers, whitespace, Unicode, long strings, booleans and empty containers. For untyped parameters also try null, undefined and empty arrays/objects; respect required TS primitive domains. Compare returns, thrown types/messages and arguments after each call. A mismatch rejects with an example. **Passing does not prove equivalence**: inputs are sampled, not exhaustive, and environment and execution history matter.

Unobserved or unsafe functions, opaque values, complex receivers, dependencies, async code, module effects and timeouts can leave **behaviour identity not proven** (NEEDS-HUMAN). Apart from structural proof, the only syntax exemption is **S3723**, and only when the parsed structure and tokens match apart from trailing commas and trivia: the separators add no element or argument. Array holes remain significant. No exception waives another check. The child process does not make untrusted target scripts safe to execute.
