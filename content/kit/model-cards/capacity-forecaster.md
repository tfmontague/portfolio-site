# Model card: Implementation Capacity Forecaster

> Independent portfolio project built with synthetic data. Not affiliated with or endorsed by any employer or client.

| | |
| --- | --- |
| **Version** | v2 (shared-season Poisson regression), December 2026 |
| **Type** | Classical, explainable forecasting model; no LLM, no API cost |
| **Owner** | Topaz Montague |
| **Links** | [Case study](https://portfolio.lean6.org/projects/capacity-forecaster.html) · [Code](https://github.com/tfmontague/capacity-forecaster) |

## Intended use
- **Who:** implementation leaders planning consultant headcount for software go-lives.
- **What:** forecast monthly go-lives by work type for the next 6 months, convert to consultant hours with editable assumptions, and show the staffing gap as a range.
- **Decision it supports:** whether to hire or bring in contractors before a demand peak. A person makes that decision.

## Out of scope
- Individual performance or utilization reviews of named consultants.
- Forecasts beyond 6 months, or for work types not in the training data.
- Any real company's data without re-validation.

## How it works
Poisson regression with a linear trend per work type and one seasonal calendar shared across work types, trained offline on 4 years of synthetic monthly go-lives. The 80% range for total hours is an exact convolution of the per-type forecasts, so the app and the site demo show identical numbers.

## Data
Synthetic only: a generator script with trend, seasonality and noise for four work types (New client, Expansion, Amendment, Add-on service). No real clients, facilities or figures.

## Evaluation (synthetic data)

| Test | Result |
| --- | --- |
| Rolling backtest, 4 windows, error in consultant hours (WAPE) | 17.9% vs. 19.3% for "same month last year" |
| Share of that error that is pure randomness (noise floor) | 11.5% |
| 80% range coverage on the backtest | 84% (target 75 to 85%) |
| First single holdout (v1) | 14.8%, a "win" that disappeared on the rolling backtest |

## Limitations
- The synthetic data has the shape the model assumes, so real data will fit less well.
- Monthly totals hide within-month peaks.
- With 4 years of history, rare shocks (a large client signing) are not predictable.

## Risks and mitigations
| Risk | Mitigation |
| --- | --- |
| Leaders treat the forecast as certain and under-staff | The app plans to the high end of the 80% range by default and says "short about 1 month in 10" |
| Hours assumptions are wrong for a team | Every assumption is editable and shown next to the result |
| Forecast used to judge individuals | Out of scope; the output is team-level hours only |

## Human oversight
The leader edits the assumptions and decides on hiring; the model only sizes the gap.

## Monitoring (if deployed)
Monthly: forecast vs. actual hours error and range coverage; retrain when coverage leaves 75 to 85% for two quarters.
