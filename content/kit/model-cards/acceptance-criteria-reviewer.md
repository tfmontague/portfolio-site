# Model card: Acceptance Criteria Reviewer

> Independent portfolio project built with synthetic data. Not affiliated with or endorsed by any employer or client.

| | |
| --- | --- |
| **Version** | Prompt v2, December 2026 |
| **Type** | LLM (Claude Haiku 5.5) reviewing against a rubric, with forced tool calling |
| **Owner** | Topaz Montague |
| **Links** | [Case study](https://portfolio.lean6.org/projects/acceptance-criteria-reviewer.html) · [Code](https://github.com/tfmontague/acceptance-criteria-reviewer) |

## Intended use
- **Who:** product managers, analysts and product owners who write user stories.
- **What:** review human-written stories and acceptance criteria for ambiguous words, untestable criteria, missing edge cases, Given/When/Then structure and INVEST problems; quote the phrase at fault and suggest a rewrite.
- **Decision it supports:** which changes the author makes before refinement. The author accepts or rejects every suggestion.

## Out of scope
- Writing stories or criteria from a feature idea (a reviewer, not a generator).
- Approving a story as "ready" without a team's refinement.

## How it works
One call per story set returns findings through the `submit_review` tool. v2 defines severity by consequence and tells the model not to nitpick well-covered stories. Malformed tool output is retried (found during repeat runs).

## Data
5 invented story sets: 18 stories, 32 planted flaws and 5 clean stories. The 2 held-out sets were written before any prompt was tuned.

## Evaluation (invented stories, 3 runs each, rule-based scoring)

| Test | v1 | v2 |
| --- | --- | --- |
| Planted flaws found, original 22 | 19 to 20 | 17 to 21 |
| False alarms on 3 clean stories (high or medium) | 4 to 7, average 5.7 | 1 to 3, average 1.7 |
| Planted flaws found, held-out 10 | 10 every run | 9 to 10 |
| False alarms on 2 clean held-out stories | 5 to 9, average 6.7 | 3 to 4, average 3.3 |

Human spot check: one of v2's held-out "false alarms" was a real gap missed in the answer key; the key was left unchanged so versions stay comparable.

## Limitations
- Still above the target of ≤ 1 false alarm per clean story on held-out sets.
- Run-to-run variation is large (17 to 21 flaws found), so single runs mislead.
- Invented stories are tidier than real backlogs.

## Risks and mitigations
| Risk | Mitigation |
| --- | --- |
| Noise teaches authors to ignore findings | False alarms tracked each release; accept rate as a guardrail |
| "The AI passed it" replaces refinement | A clean review is a check, not a sign-off |
| A rewrite changes the author's intent | Nothing applied without Accept; decisions exported |
| Confidential plans sent to a third party | Prototype: invented stories only |

## Human oversight
The author decides every finding; the revised set includes only accepted rewrites.

## Monitoring (if deployed)
Accept rate (above 50%), false alarms on a fixed clean-story set each release, mid-sprint clarification requests.
