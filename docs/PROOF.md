# Proof of Tirion and SonarQube use

Data only. Every section can be checked from this repository or public links, except section 2, which comes from the build computer. Snapshot: 23 December 2026, 22:15 IST. Times are IST.

## 1. Tirion as the overnight Fixer (from the committed run logs)

Night Crew calls Tirion headless (`tirion --prompt`) from [`src/real/tirion.ts`](../src/real/tirion.ts). Every call writes a `"kind":"tirion"` line to that run's `events.jsonl`.

| Measure | Value |
| --- | --- |
| Tirion calls logged | 44 |
| Finished with exit 0 | 41 of 44 |
| Calls on real library issues | 34, covering 20 different issues |
| Calls that were smoke checks | 10 |
| Model requests | 170 |
| Input tokens | 1,677,395, of which 1,444,937 (86%) came from cache |
| Output tokens | 14,794 |

Token figures leave out 3 calls whose log has no usage data.

| Start | Run | Calls | Exit 0 | Requests | Input tokens | Cached | Output tokens | Verifier result |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 21 Dec 22:47 | [`5a19c1f3`](../runs/5a19c1f3-94de-41dc-912d-cc3155663dc5/) | 1 | 0 | 0 | 0 | 0 | 0 | smoke check on a small fixture |
| 21 Dec 22:51 | [`43bf3dc7`](../runs/43bf3dc7-232c-431f-81e4-e0e3e2f40f62/) | 1 | 0 | 0 | 0 | 0 | 0 | smoke check on a small fixture |
| 21 Dec 23:16 | [`00587a77`](../runs/00587a77-5f98-4fe8-b6e7-a85dcbb8558c/) | 1 | 1 | 3 | 0 | 0 | 0 | smoke check on a small fixture |
| 21 Dec 23:43 | [`0fbc0aef`](../runs/0fbc0aef-72d0-4aee-b349-1de4d582ad65/) | 1 | 1 | 3 | 26,767 | 24,434 | 231 | smoke check on a small fixture |
| 21 Dec 23:44 | [`75fb2e51`](../runs/75fb2e51-3969-454e-9b9a-9f455bdf0b44/) | 4 | 4 | 13 | 125,020 | 105,923 | 1,242 | 1 accepted, 2 held, 1 rejected |
| 22 Dec 04:01 | [`4c555940`](../runs/4c555940-7043-444d-b8a9-a2276d9e6694/) | 1 | 1 | 3 | 26,734 | 17,500 | 249 | smoke check on a small fixture |
| 22 Dec 04:05 | [`100eecfc`](../runs/100eecfc-1d20-4a2f-9477-7f63d0ba9d93/) | 3 | 3 | 10 | 94,266 | 86,221 | 986 | 1 accepted, 1 held, 1 rejected, 1 failed |
| 22 Dec 04:25 | [`dc2c92e4`](../runs/dc2c92e4-4ba4-473d-9106-6b1944964476/) | 1 | 1 | 3 | 26,736 | 17,510 | 276 | smoke check on a small fixture |
| 22 Dec 04:28 | [`6bf5e46e`](../runs/6bf5e46e-640a-4388-bd24-bcc0f9c4cc30/) | 4 | 4 | 13 | 125,850 | 106,078 | 926 | 2 accepted, 2 rejected |
| 22 Dec 04:39 | [`09ab7f72`](../runs/09ab7f72-4dfb-496b-ab3c-921a420d71fa/) | 1 | 1 | 3 | 27,088 | 24,615 | 269 | smoke check on a small fixture |
| 22 Dec 04:43 | [`3dbd6d81`](../runs/3dbd6d81-bede-4c3c-8106-cf819468a79e/) | 4 | 4 | 17 | 173,845 | 151,317 | 1,635 | 2 accepted, 2 held |
| 22 Dec 04:56 | [`de203d25`](../runs/de203d25-ecd1-41b8-8a22-d06e73960875/) | 1 | 1 | 4 | 36,210 | 26,847 | 275 | smoke check on a small fixture |
| 22 Dec 05:17 | [`5261af21`](../runs/5261af21-73b7-448a-bd07-a5153a51a60b/) | 6 | 6 | 22 | 220,643 | 199,473 | 2,193 | 3 accepted, 3 held |
| 22 Dec 18:59 | [`c2b0f32c`](../runs/c2b0f32c-a1a7-4611-a2ea-344aa9911fbe/) | 2 | 2 | 9 | 92,644 | 77,887 | 673 | 2 accepted |
| 22 Dec 20:19 | [`c57ca1ee`](../runs/c57ca1ee-4e44-4595-98aa-10fc03afcd99/) | 1 | 1 | 4 | 36,519 | 26,645 | 318 | smoke check on a small fixture |
| 22 Dec 20:20 | [`603f6363`](../runs/603f6363-b1b4-4076-87c6-894a98fedf37/) | 2 | 2 | 9 | 87,158 | 67,034 | 598 | 1 accepted, 1 held |
| 22 Dec 21:14 | [`02374eeb`](../runs/02374eeb-9976-4fc2-b673-d0e6faf2181d/) | 2 | 2 | 9 | 92,541 | 85,172 | 814 | 2 accepted |
| 23 Dec 00:54 | [`0e7cf9b1`](../runs/0e7cf9b1-3878-4b31-89d9-b1b2fb3f24af/) | 1 | 1 | 4 | 36,310 | 33,827 | 289 | smoke check on a small fixture |
| 23 Dec 00:57 | [`e11ffa54`](../runs/e11ffa54-f5c1-493e-aa57-8fa9e2b2c1b0/) | 7 | 6 | 41 | 449,064 | 394,454 | 3,820 | 2 accepted, 4 held, 1 failed |

The same issue can appear in more than one run. Results count issues, not calls. Run `100eecfc` has one result with no Tirion call, because it failed before reaching Tirion.

**Check it yourself** (PowerShell, from the repository root):

```powershell
(Get-ChildItem runs -Recurse -Filter events.jsonl | Select-String '"kind":"tirion"').Count
```

A fresh clone prints 44.

## 2. Tirion as the builder (from Tirion's own records)

Output of `tirion savings` on the build computer. These are Tirion's local figures and estimates, so they cannot be checked from this repository.

| Measure | Value |
| --- | --- |
| Tirion sessions in this project's folder | 11 |
| Estimated model cost of those sessions | $59.26 |
| All Tirion sessions on the computer, including Fixer calls | 57, estimated $63.39 |
| Saving reported by Tirion across all of them | $35.37, at most 35.81% |

## 3. Who wrote the code (from Git)

| Commits | Count | Lines added in `src` and `tests` |
| --- | --- | --- |
| Without a Claude co-author line | 81 | 8,579 |
| With a Claude co-author line | 14 | 31 |

Tirion was the main builder. Claude wrote prompts, reviewed results, committed run evidence, and made small fixes to code, CI and documentation. Those commits carry a `Co-Authored-By: Claude` line. Counted at commit `2ea933a`.

```powershell
git log 2ea933a --format="%h %s | %(trailers:key=Co-Authored-By,valueonly)"
```

## 4. SonarQube Cloud on this repository

[Open the project](https://sonarcloud.io/project/overview?id=kumaresanh_night-crew) · [Quality gate data](https://sonarcloud.io/api/qualitygates/project_status?projectKey=kumaresanh_night-crew)

| Measure | Value |
| --- | --- |
| Quality gate | OK |
| Reliability, security, maintainability | A, A, A |
| Open bugs, vulnerabilities, code smells | 0, 0, 0 |
| Coverage | 86.5% overall, 83.9% on new code |
| Duplicated lines | 0.0% |
| Lines of code analysed | 5,251 |
| Analyses of `main` | 12 |
| Issues found, then fixed | 13 of 13 |

| Rule | Issues | Type | File | Closed |
| --- | --- | --- | --- | --- |
| S1523 | 4 | Vulnerability | `src/tools/replay.ts` | 22 Dec |
| S2871 | 2 | Bug | `src/tools/tests.ts` | 22 Dec |
| S1143 | 2 | Bug | `src/tools/integrity.ts` | 22 Dec |
| S4036 | 1 | Vulnerability | `src/tools/git.ts` | 22 Dec |
| S7773 | 1 | Code smell | `src/tools/replay.ts` | 22 Dec |
| S8264, S7637 | 2 | Vulnerability | `.github/workflows/ci.yml` | 22 Dec |
| S8707 | 1 | Vulnerability | `src/checks/kill-review.ts` | 23 Dec |

The gate was not always green. It turned red twice on 22 December. It was fixed the same evening the first time, and on 23 December at 10:02 the second time. [Full issue list](https://sonarcloud.io/api/issues/search?componentKeys=kumaresanh_night-crew&ps=100) · [Analysis history](https://sonarcloud.io/api/project_analyses/search?project=kumaresanh_night-crew&ps=100)

## 5. Both tools together: Tirion fixes, SonarQube decides

Run [`02374eeb`](../runs/02374eeb-9976-4fc2-b673-d0e6faf2181d/morning-report.md), 22 December. Tirion made both fixes. Night Crew merged each one into the fork's `night-crew/integration` branch only after its SonarQube Cloud gate passed.

| Pull request | Rule | Tests | SonarQube gate |
| --- | --- | --- | --- |
| [#3](https://github.com/kumaresanh/csstree/pull/3) | S7773 | 16,725 of 16,725 | [passed](https://sonarcloud.io/api/qualitygates/project_status?projectKey=kumaresanh_csstree&pullRequest=3) |
| [#5](https://github.com/kumaresanh/csstree/pull/5) | S2871 | 16,725 of 16,725 | [passed](https://sonarcloud.io/api/qualitygates/project_status?projectKey=kumaresanh_csstree&pullRequest=5) |
| [#4](https://github.com/kumaresanh/csstree/pull/4) (both combined) | | | [passed](https://sonarcloud.io/api/qualitygates/project_status?projectKey=kumaresanh_csstree&pullRequest=4) |

## 6. Six-hour unattended run

Run [`e11ffa54`](../runs/e11ffa54-f5c1-493e-aa57-8fa9e2b2c1b0/morning-report.md), 23 December, 00:54 to 06:54. [Console log](../runs/e11ffa54-f5c1-493e-aa57-8fa9e2b2c1b0/console.log).

| Attempted by Tirion | Accepted | Held for a human | Failed | Planted bad fixes caught |
| --- | --- | --- | --- | --- |
| 7 | 2 | 4 | 1 | 7 of 7 |

The 2 accepted fixes were checked with Sonar's rules on the local computer, not by the SonarQube Cloud gate. Section 5 shows the Cloud gate.
