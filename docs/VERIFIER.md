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
| Checks and rescan | A green build, lint or typecheck must stay green. Compare pre-existing failures per file when possible; otherwise hold. Require the original smell to disappear and no new diagnostics. Changed-line matching can confuse two old findings on one line. The fixture uses simulated diagnostics. |
| Coverage | Require V8 hits on removed code before and added code after. Ignore trivia and delimiter-only lines using parsed tokens. Overlapping zero-count ranges still invalidate a line. A hit is not an assertion, branch proof or source map. |

## Behaviour identity

Keep a pristine V8 baseline. A second baseline with Node load hooks records up to 24 distinct plain argument tuples per supported function in candidate modules, before mutation. Require the same suite inventory. Serialized inputs in receipts are **not redacted**; review before sharing. The recording pass also contributes to the timing median.

For changed synchronous functions, replay the original and patch in separate JS contexts in a child with a three-second timeout. Include recorded inputs and one-argument variations (up to 1,024 cases per function): signed zero, fractions, neighbours, extremes, non-finite numbers, whitespace, Unicode, long strings, booleans and empty containers. For untyped parameters also try null, undefined and empty arrays/objects; respect required TS primitive domains. Compare returns, thrown types/messages and arguments after each call. A mismatch rejects with an example. **Passing does not prove equivalence**: inputs are sampled, not exhaustive, and environment and execution history matter.

Unobserved or unsafe functions, opaque values, complex receivers, dependencies, async code, module effects and timeouts can leave **behaviour identity not proven** (NEEDS-HUMAN). The sole exception is **S3723**, and only when the parsed structure and tokens match apart from trailing commas and trivia: the separators add no element or argument. Array holes remain significant. No exception waives another check. Neither the child nor Node’s VM makes untrusted target scripts safe to execute.
