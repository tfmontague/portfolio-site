# Responsible AI Evaluation Kit

**The evaluation and governance layer for the four products: repeat runs, a checked judge, model cards and a risk checklist.**

| | |
| --- | --- |
| **Role** | Product manager (solo build with AI assistance) |
| **Timeline** | December 2026, about half a day |
| **AI technique** | Evaluation design, LLM-as-judge with human spot checks, model cards |
| **Tools** | Python, Claude Haiku 5.5 and Sonnet 5.5, Claude Sheets |
| **Links** | [Results](results.md) · [Model cards](model-cards/) · [Risk checklist](ai-risk-checklist.md) · [PRD](prd.md) · [Code](https://github.com/tfmontague/responsible-ai-kit) · [Full case study](https://github.com/tfmontague/responsible-ai-kit/blob/main/docs/case-study.md) |

> Independent portfolio project built with synthetic data. Not affiliated with or endorsed by any employer or client.

## Summary

- **Problem:** each product was judged on one evaluation run per version, and one used an AI judge no person had checked.
- **Solution:** repeat every evaluation 3 times, test the judge for consistency and have a person check its verdicts, and document each product in a model card and a shared risk checklist.
- **Result (evaluation on invented data):** repeating the runs changed two of my own conclusions. The Criteria Reviewer's improvement was real but smaller than reported, and the Lean Waste Analyzer's label "improvement" was noise. Both case studies were corrected.

## Roadmap highlights

The project began in **Discover & Define**, with an uncomfortable finding: each product had been judged on one evaluation run per version, and one relied on an AI judge nobody had checked.

In the **Decide** phase, repeat runs, a judge consistency check, a human spot check, model cards and a checklist cost about $1 to $2, and beat trusting single runs.

During **Develop**, I wrote a script that reruns each evaluation three times, and turned the results into a results page, four model cards and a reusable risk checklist.

For **Launch**, the checklist becomes a gate at Decide and Launch for every AI feature, and repeat runs become part of every release.

When it came to **Measure**, all three LLM products now report ranges, and the judge changed 0 of 17 verdicts across three runs (evaluation).

Finally, in **Iterate**, the repeat runs corrected two of my own claims: one gain was smaller than first reported, and another was noise.

## Discover & Define

### Problem and opportunity

The four products were built fast, each with an evaluation, and each case study reported one run per version. For a model that answers differently every time, one run is one draw. A product manager deciding whether v2 is better than v1, or a customer deciding whether to trust the tool, needs to know how much the number moves on its own.

The Discovery Copilot also used an AI judge to decide which planted risks the copilot found. A judge can be consistent and still wrong, so it needs two checks: does it agree with itself, and does it agree with a person?

### Discovery

**Method:** a retrospective on my own four builds, not interviews. I looked for every claim in the case studies that rested on one run or an unchecked grader.

**What I found:**
1. Three products reported a "v2 is better" result from single runs.
2. The Discovery Copilot's judge had never been checked.
3. In the Lean Waste Analyzer, every automated check passed while the output was still wrong; reading the outputs found it.

**Personas:** a product manager who needs to know if a change is real; a security or compliance reviewer approving a launch; a customer's IT lead asking for evidence.

### Goals and success criteria

**Problem statement:** AI product decisions need numbers that hold up, from graders that have been checked.

| Goal | Measure |
| --- | --- |
| Know the variation | Every LLM product metric reported with a 3-run range |
| Trust the grader | Judge verdicts unchanged across runs; human agreement ≥ 90% |
| Reviewable products | A model card and checklist for all 4 |

**Out of scope:** a general evaluation platform; demographic fairness testing (none of the products classify people).

## Decide

### Options and decision

| Option | Value | Effort | Risk | Decision |
| --- | --- | --- | --- | --- |
| Keep single runs | Low | None | Wrong conclusions | Rejected |
| **Repeat runs, judge checks, cards, checklist** | High | Low | About $1 to $2 of runs (estimate) | **Chosen** |
| Third-party evaluation platform | Medium | Medium | Setup, cost | Not needed at this scale |

### Requirements

1. Given a product's evaluation, the kit runs it 3 times per version and reports min, max and mean.
2. Given saved outputs, the judge re-scores them 3 times and any changed verdict is listed; a person marks each verdict Agree, Disagree or Unsure.
3. Each product has a model card covering intended use, out of scope, data, evaluation, limits, risks, human oversight and monitoring.

## Develop

### Design

The kit's output is reading material, so it lives as pages: a [results page](results.md), four [model cards](model-cards/) and the [risk checklist](ai-risk-checklist.md), linked from each product's case study. The judge spot check is a shared sheet with a dropdown per verdict, so a reviewer can work through it in ten minutes.

### Build

```mermaid
flowchart LR
  A[Each product's test set] --> B[repeat_runs.py: 3 runs per version]
  B --> C[Ranges: min, max, mean]
  D[Saved Copilot interviews] --> E[Judge re-scores 3 times]
  E --> F[Changed verdicts listed]
  E --> G[Human spot check sheet]
  C --> H[Results page + corrected case studies]
  F --> H
  G --> H
```

| Repeat-run results (3 runs each) | v1 | v2 |
| --- | --- | --- |
| Criteria Reviewer: false alarms, original sets | 4 to 7 (5.7) | 1 to 3 (1.7) |
| Criteria Reviewer: false alarms, held-out sets | 5 to 9 (6.7) | 3 to 4 (3.3) |
| Lean Waste Analyzer: labels, original 37 | 34 to 35 (34.3) | 34 to 35 (34.7) |
| Lean Waste Analyzer: labels, held-out 20 | 19 to 20 (19.7) | 18 to 19 (18.7) |
| Discovery Copilot judge: verdicts changed across 3 runs | | 0 of 17 |

## Launch

**Rollout:** the checklist goes into two gates for every AI feature: Decide (before building) and Launch. Repeat runs are part of every release.

**Pitch to a reviewer:** "Here is what each AI feature is for, what it isn't for, how often it's wrong on a test set it never saw, and where a person decides." **Main objection:** "Your test data is invented." Agreed: the kit shows whether versions differ and where products fail, not real-world accuracy, and each card says so.

**Enablement:** a 20-minute walkthrough of one model card and the checklist, for product managers writing their first card.

## Measure

| Type | Metric | Target | Result (evaluation) |
| --- | --- | --- | --- |
| Coverage | LLM product metrics with a range | 3 of 3 | 3 of 3 |
| Coverage | Products with a card and checklist | 4 of 4 | 4 of 4 |
| Trust | Judge verdicts changed across runs | 0 | 0 of 17 |
| Trust | Human agreement with the judge | ≥ 90% | In progress [Peppa: add the rate] |

## Responsible AI

1. **Over-trusting the evaluation itself.** Three runs show variation but can't detect small differences; the results page reports ranges, not winners.
2. **The judge and the reviewer share a blind spot.** A second human reviewer is the next step.
3. **Stale documentation.** A model card is updated in the same change as its prompt or model.

## Iterate

| Version | What changed | Why (evidence) | Result |
| --- | --- | --- | --- |
| Before the kit | One run per version | Speed | Two improvements overstated |
| 1.0 | 3 runs per version; judge consistency and human check; cards; checklist | Single runs can't separate change from noise | Criteria Reviewer gain confirmed but smaller; Lean labels gain was noise; a malformed-output bug found and fixed |

**Next cycle:** more runs for close calls; a second human reviewer; check that each product's stated confidence matches its error rate.

## Retrospective

**What worked:** running the evaluations again cost little and changed real conclusions. Being able to say "my own result didn't hold up, and here's how I found out" is worth more than a clean table.

**What I'd change:** build repeat runs and a human check into each product from the start, instead of adding them at the end.

**Next iterations:** calibration checks; a second reviewer; the checklist as a template in the PRD.

## How I used AI to build this

- **Stages:** Claude wrote the repeat-run script, ran the evaluations, drafted the model cards and checklist; I set what the checklist must cover and reviewed every card against the products.
- **A finding the AI surfaced that I kept:** the Lean Waste Analyzer labels v1 and v2 were equal within variation. The easy story was "v2 is better"; the repeat runs said otherwise, and the case study now says so.
- **Where a person stays in charge:** the judge's 17 verdicts are checked by me, not by another model.
- **Time:** about 3 hours (estimate), versus an estimated 2 days without AI.
