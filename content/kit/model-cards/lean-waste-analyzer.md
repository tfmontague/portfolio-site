# Model card: Lean Waste Analyzer

> Independent portfolio project built with synthetic data. Not affiliated with or endorsed by any employer or client.

| | |
| --- | --- |
| **Version** | Labels v2, pipeline v3, December 2026 |
| **Type** | LLM (Claude Haiku 5.5) at three stages: reading the input (text, PDF or image), labeling waste, proposing a future state; code-enforced rules in between |
| **Owner** | Topaz Montague |
| **Links** | [Case study](https://portfolio.lean6.org/projects/lean-waste-classifier.html) · [Code](https://github.com/tfmontague/lean-waste-classifier) |

## Intended use
- **Who:** continuous improvement leads and process owners preparing a Kaizen event.
- **What:** turn a current-state list, document or picture into a swimlane map, label each step's waste (8 Lean wastes or Value-adding) and propose a future state with each change tied to the waste it removes.
- **Decision it supports:** which labels and changes to adopt. The expert overrides labels and accepts or rejects every change.

## Out of scope
- Judging individual people's performance ("waste" describes the process, not people).
- Implementing changes or designing AI agents into the process.
- Real patient or employee data in process steps.

## How it works
- A pasted list keeps its exact text and order in code; the model only adds roles. Prose, PDFs and pictures go through full extraction.
- Labels come with a runner-up label, confidence, rationale and countermeasure.
- The future-state proposal is checked by rules: no value-adding step removed, every change tied to its own waste, no change without new wording, no step both changed and replaced.

## Data
5 invented process maps (57 steps; 2 maps held out) with an answer key that records a defensible second label for 8 steps, plus an invented swimlane picture and PDF procedure.

## Evaluation (invented processes)

| Test | Result |
| --- | --- |
| Labels, exact match, original 37 steps (3 runs) | v1 average 34.3, v2 average 34.7: no real difference |
| Labels, exact match, held-out 20 steps (3 runs) | v1 average 19.7, v2 average 18.7 |
| Labels including a defensible second label | 36 to 37 of 37; 20 of 20 |
| Pasted lists extracted exactly | Pipeline v1 0 of 5 → v3 5 of 5 |
| Inputs passing all guardrails | Pipeline v1 1 of 7 → v3 5 of 7 (2 flagged to the expert) |
| Value-adding steps removed | 0 in every run |

## Limitations
- Confidence isn't calibrated: the model rarely says "low", and wrong labels can come back "high".
- Test steps are written more clearly than real ones; handwritten whiteboard photos are untested.
- The answer key was written and reviewed by one Lean expert (the author); a second expert's review is the next step.

## Risks and mitigations
| Risk | Mitigation |
| --- | --- |
| Reading the input changes the process | Code keeps pasted lists exactly; extracted steps shown before any redesign |
| The redesign removes needed work or controls | Prompt rule plus a code check; expert accepts each change |
| Confident wrong label anchors the team | Runner-up shown; expert reviews every label |
| "Waste" heard as blame, "automate" as job loss | Labels describe the process; enablement on respect for people |

## Human oversight
The expert overrides labels (logged) and accepts or rejects each change; the future-state map uses accepted changes only.

## Monitoring (if deployed)
Override rate (below 30%), accept rate (above 50%), extraction errors on real inputs, guardrail flags per run.
