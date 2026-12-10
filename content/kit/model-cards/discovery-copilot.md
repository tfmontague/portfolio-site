# Model card: Implementation Discovery Copilot

> Independent portfolio project built with synthetic data. Not affiliated with or endorsed by any employer or client.

| | |
| --- | --- |
| **Version** | Prompt v3, December 2026 |
| **Type** | LLM (Claude Haiku 5.5) with forced tool calling; evaluated with a simulated client and an LLM judge (Claude Sonnet 5.5) |
| **Owner** | Topaz Montague |
| **Links** | [Case study](https://portfolio.lean6.org/projects/discovery-copilot.html) · [Code](https://github.com/tfmontague/discovery-copilot) |

## Intended use
- **Who:** implementation leads running discovery with a new enterprise software client.
- **What:** propose the next question, score risk in six domains with the client's words as evidence, and draft top risks and a 30-day kickoff plan.
- **Decision it supports:** what to escalate and plan for at kickoff. The implementation lead runs the call and reviews everything.

## Out of scope
- Talking to clients without a person present.
- Contract, pricing or staffing commitments.
- Storing client data (the prototype stores nothing).

## How it works
One model call per answer returns a structured assessment through the `update_discovery` tool. Prompt v3 asks breadth first, uses a checklist of risks clients rarely volunteer, and has a 3,500-token output limit (v1 and v2 were cut off at 1,500).

## Data
5 invented organizations with hidden fact sheets and 17 planted risks (11 in 3 tuning clients, 6 in 2 held-out clients). A second model plays each client and reveals facts only when asked.

## Evaluation (invented clients)

| Test | Result |
| --- | --- |
| Planted risks found, tuning clients | v1 7 of 11 → v3 11 of 11 |
| Planted risks found, held-out clients | v1 5 of 6, v3 5 of 6 (the recall gain didn't generalize) |
| Interviews ending with a kickoff plan | v1 0 of 5 → v3 5 of 5 |
| Judge consistency, same interviews judged 3 times | Identical verdicts every time (11 of 11; 5 of 6) |
| Human spot check of the judge's 17 verdicts | Agreed with 17 of 17 |

## Limitations
- Simulated clients answer more clearly than real ones.
- The judge decides what counts as "found"; it is consistent, and a human agreed with all 17 of its verdicts, but that is one reviewer.
- 8 questions is a short interview; some risks need follow-up calls.

## Risks and mitigations
| Risk | Mitigation |
| --- | --- |
| A missed risk is trusted | Summary labeled as a draft; the lead owns it; held-out evaluation each release |
| An invented risk | Evidence required per score; unsupported claims tracked as a guardrail |
| Overfitting to known test clients | Held-out clients reported every release (this happened in v2 and v3) |
| Client data sent to a third party | Prototype: invented data only; production needs a data processing agreement and consent |

## Human oversight
The implementation lead asks or skips each suggested question and decides what goes to the client.

## Monitoring (if deployed)
Risks found after kickoff that discovery should have caught; share of suggested questions used; spot checks for unsupported claims.
