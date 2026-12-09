# AI risk checklist

> Independent portfolio project built with synthetic data. Not affiliated with or endorsed by any employer or client.

A reusable checklist for an AI feature, from first idea to monitoring. Each item is a yes/no question with the evidence that answers it. I used it on the four projects in this portfolio; the last column shows where each one stands.

**How to use it:** go through it at Decide (before building), again before Launch, and at every release. A "no" isn't a blocker by itself; it is a decision someone owns and writes down.

## 1. Purpose and fit
| # | Question | Evidence that answers it |
| --- | --- | --- |
| 1.1 | Is there a non-AI option, and have we said why it isn't enough? | Decision record with a no-AI option scored |
| 1.2 | Is the decision the AI supports named, and who makes it? | PRD: users, decision they make |
| 1.3 | Are out-of-scope uses written down, including uses about individual people? | PRD non-goals; model card "Out of scope" |

## 2. Data
| # | Question | Evidence |
| --- | --- | --- |
| 2.1 | Do we know where every input comes from and who it describes? | Data section; data flow diagram |
| 2.2 | Is personal or confidential data kept out, or covered by an agreement? | Privacy requirement; vendor terms |
| 2.3 | Is there a test set the system was never tuned on? | Held-out set, written before tuning |

## 3. Quality
| # | Question | Evidence |
| --- | --- | --- |
| 3.1 | Is there a quality bar set before building, with a number? | PRD AI requirements |
| 3.2 | Is it measured on the held-out set, not only the tuning set? | Evaluation table with both |
| 3.3 | Is each result repeated, so variation is known? | 3 or more runs, with the range |
| 3.4 | If a model grades the output, has a person checked the grader? | Judge consistency runs plus a human spot check |
| 3.5 | Has someone read the outputs, not just the scores? | Notes on failures found by reading |

## 4. Safety and harm
| # | Question | Evidence |
| --- | --- | --- |
| 4.1 | Who could be harmed if the AI is wrong, and how badly? | Risk table: who, likelihood, impact |
| 4.2 | Are the worst failures blocked by code, not just by the prompt? | Rule-based checks (for example "never remove a value-adding step") |
| 4.3 | Could the output be read as judging a person? | Wording review; enablement material |
| 4.4 | Is model output displayed safely (escaped, no injected markup or script)? | Code review of rendering |

## 5. Human oversight
| # | Question | Evidence |
| --- | --- | --- |
| 5.1 | Does a person decide before anything takes effect? | Accept/reject or override in the flow |
| 5.2 | Can the person see why the AI said what it said? | Evidence, rationale or quoted phrase per output |
| 5.3 | Is uncertainty shown, and is it honest? | Confidence shown and checked against errors |
| 5.4 | Are human decisions logged? | Override and decision log in the export |

## 6. Operation
| # | Question | Evidence |
| --- | --- | --- |
| 6.1 | Does it fail gracefully (API errors, malformed output, bad input)? | Retries, fallback mode, input limits |
| 6.2 | Are cost and usage capped? | Session caps, token limits, provider spend limit |
| 6.3 | Are keys and secrets kept out of code and logs? | Secrets store; .gitignore |
| 6.4 | Is there a monitoring plan with a trigger to act? | Metrics, thresholds, owner |

## Where the four projects stand

| Item | Capacity Forecaster | Discovery Copilot | Criteria Reviewer | Lean Waste Analyzer |
| --- | --- | --- | --- | --- |
| 1.1 No-AI option scored | Yes | Yes | Yes | Yes |
| 2.3 Held-out set | Rolling backtest | Yes, written after tuning | Yes, written before tuning | Yes, written before tuning |
| 3.3 Repeated runs | Deterministic model | Judge: 3 runs | 3 runs | 3 runs (labels) |
| 3.4 Grader checked by a person | No grader | Spot check in progress | Rule-based; one false alarm reviewed | Answer key review pending |
| 3.5 Outputs read, not just scored | Yes | Yes | Yes | Yes: found invented steps the checks missed |
| 4.2 Worst failures blocked in code | Plans to high end by default | Evidence required per score (prompt only) | Nothing applied without Accept | Value-adding steps protected by a code check |
| 5.3 Honest uncertainty | 80% range, 84% coverage | Confidence per domain (not yet checked) | Severity only | Not calibrated: open issue |
| 6.2 Cost capped | No API cost | 10 calls per session | 5 reviews per session | 5 runs per session |

The gaps in this table are the next cycle's work: judge accuracy (3.4), confidence calibration (5.3) and code-level checks for the Discovery Copilot (4.2).
