# Evaluation results

> Independent portfolio project built with synthetic data. Not affiliated with or endorsed by any employer or client.

All numbers are **evaluation results on synthetic or invented data**. None are real customer results.

## Summary

| Project | What was measured | Result |
| --- | --- | --- |
| Capacity Forecaster | Error in consultant hours, rolling backtest (4 windows) | 17.9% vs. 19.3% baseline; 80% range covers 84% |
| Discovery Copilot | Planted risks found, held-out clients | 5 of 6 (v1 and v3 alike); kickoff plans 0 of 5 → 5 of 5 |
| Discovery Copilot | Judge consistency, 3 runs | Identical verdicts every run |
| Criteria Reviewer | False alarms on clean stories, 3 runs | v1 average 5.7 → v2 1.7 (original); 6.7 → 3.3 (held-out) |
| Lean Waste Analyzer | Waste labels, exact match, 3 runs | About 94% held-out; v1 and v2 equal within variation |
| Lean Waste Analyzer | Inputs passing all guardrails | 1 of 7 → 5 of 7; value-adding steps removed: 0 |

## What repeating the runs changed

Every project first reported a single run per version. Running each evaluation 3 times changed two conclusions:

1. **Criteria Reviewer:** the first v2 run showed 1 false alarm. Over 3 runs v2 averages 1.7 (range 1 to 3). The improvement over v1 (average 5.7) is real but smaller than the first run suggested.
2. **Lean Waste Analyzer:** the first runs showed labels improving from 34 to 36 of 37. Over 3 runs, v1 averages 34.3 and v2 34.7, and v1 is slightly ahead on held-out steps. The "gain" was noise; v2 is kept for its runner-up label.

Repeat runs also exposed an intermittent malformed-output bug in the reviewer, now retried.

## Discovery Copilot

| Run | Planted risks found | Avg. questions | Kickoff plans |
| --- | --- | --- | --- |
| v1, 3 tuning clients | 7 of 11 | 5.3 | 0 of 3 |
| v2, 3 tuning clients | 8 of 11 | 6.7 | 0 of 3 |
| v3, 3 tuning clients | 11 of 11 | 8.0 | 3 of 3 |
| v1, 2 held-out clients | 5 of 6 | 6.0 | 0 of 2 |
| v3, 2 held-out clients | 5 of 6 | 8.0 | 2 of 2 |

Judge (Claude Sonnet 5.5) re-run 3 times on the saved v3 interviews: 11 of 11 and 5 of 6 every time; no verdict changed. Human spot check of all 17 verdicts: I agreed with 17 of 17.

## Acceptance Criteria Reviewer (3 runs each)

| Prompt | Flaws found, original 22 | False alarms, 3 clean stories | Flaws found, held-out 10 | False alarms, 2 clean held-out stories |
| --- | --- | --- | --- | --- |
| v1 | 19 to 20 | 4 to 7 (5.7) | 10, 10, 10 | 5 to 9 (6.7) |
| v2 | 17 to 21 | 1 to 3 (1.7) | 9 to 10 | 3 to 4 (3.3) |

## Lean Waste Analyzer

| Labels (3 runs each) | Exact, original 37 | Exact, held-out 20 | Incl. defensible 2nd label |
| --- | --- | --- | --- |
| v1 | 34 to 35 (34.3) | 19 to 20 (19.7) | 36 to 37; 20 |
| v2 | 34 to 35 (34.7) | 18 to 19 (18.7) | 37; 20 |

| Pipeline (7 inputs: 5 text maps, 1 picture, 1 PDF) | Text maps extracted exactly | Inputs passing all checks | Value-adding steps removed |
| --- | --- | --- | --- |
| v1 | 0 of 5 | 1 of 7 | 0 |
| v3 | 5 of 5 | 5 of 7 | 0 |

## Capacity Forecaster (rolling backtest, 4 windows)

| Model | Error in consultant hours |
| --- | --- |
| Same month last year (baseline) | 19.3% |
| Holt-Winters | 18.4% |
| Trend + month (v1) | 19.4% |
| **Shared calendar (v2)** | **17.9%** |
| Noise floor (true expected values) | 11.5% |

80% range coverage for v2: 84%.

## Cost

All evaluation runs for the portfolio, including these repeats, stayed well inside the $25 evaluation budget (estimate from token counts; Haiku for the products, Sonnet for simulated clients and the judge).
