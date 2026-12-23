"""Build app/lean-waste-analyzer/data.json from the Lean Waste Analyzer's saved pipeline results.

The source file (lean-waste-classifier/data/pipeline_v3.json) holds model output for invented
processes only. Run from the folder that contains both repos:
    python3 portfolio-site/tools/make_lean_app_data.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "lean-waste-classifier" / "data" / "pipeline_v3.json"
OUT = ROOT / "portfolio-site" / "app" / "lean-waste-analyzer" / "data.json"
NAMES = {"checkin": "Patient check-in and visit prep", "invoice": "Supplier invoice approval",
         "onboarding": "New-hire onboarding", "repair": "Broken laptop repair",
         "catering": "Catering order fulfillment", "purchase-request-map": "Equipment purchase request",
         "vendor-setup-sop": "New vendor setup"}
SOURCE = {"text": "Text", "png": "Image", "pdf": "PDF"}

src = json.loads(SRC.read_text())
out = {"note": "Saved results for invented processes (pipeline v3). Synthetic data; no real organization.",
       "evaluation": {"label_match": "~95%", "label_match_detail": "about 19 of 20 held-out steps, 3 runs",
                      "model": "claude-haiku-5-5", "prompt": "v3"},
       "processes": []}
for x in src["results"]:
    g = x["guardrails"]
    out["processes"].append({
        "id": x["id"], "name": NAMES[x["id"]], "fullName": x["name"], "heldout": x["heldout"],
        "source": SOURCE[x["input"]],
        "steps": [{"n": s["n"], "text": s["text"], "role": s["role"], "kind": s.get("kind", "step")} for s in x["extract"]["steps"]],
        "labels": [{k: l[k] for k in ("n", "label", "confidence", "runner_up", "rationale", "countermeasure")} for l in x["labels"]],
        "changes": [{k: c.get(k) for k in ("n", "action", "new_text", "new_role", "waste_addressed", "rationale")} for c in x["future"]["changes"]],
        "newSteps": x["future"]["new_steps"],
        "summary": x["future"]["summary"],
        "guardrails": {"passed": g["passed"], "stepsBefore": g["steps_before"], "stepsAfter": g["steps_after_all_accepted"],
                       "handoffsBefore": g["handoffs_before"], "handoffsAfter": g["handoffs_after_all_accepted"],
                       "valueAddingRemoved": len(g["value_adding_removed"])},
    })
OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
print(OUT, OUT.stat().st_size)
