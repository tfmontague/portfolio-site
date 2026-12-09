"""Build the static portfolio site.

Case studies live in content/<slug>.md (copied from each project repo's
docs/case-study.md) with their images in assets/<slug>/. Run:

    python build.py

and commit the generated HTML. GitHub Pages serves it with no build step.
"""
import html
import re
from pathlib import Path

import markdown

ROOT = Path(__file__).parent
GH = "https://github.com/tfmontague"
DISCLAIMER = ("Independent portfolio project built with synthetic data. "
              "Not affiliated with or endorsed by any employer or client.")
PHASES = ["Discover &amp; Define", "Decide", "Develop", "Launch", "Measure", "Iterate"]

PROJECTS = [
    {"slug": "capacity-forecaster", "num": "01",
     "name": "Implementation Capacity Forecaster",
     "value": "Forecasts go-live demand six months out and shows the staffing gap as a range, so leaders hire before the peak, not during it.",
     "technique": "Explainable ML forecasting",
     "demo": "https://capacity-forecaster.streamlit.app/"},
    {"slug": "discovery-copilot", "num": "02",
     "name": "Implementation Discovery Copilot",
     "value": "An AI-guided discovery intake for new enterprise software clients that scores implementation risk by domain and drafts a kickoff plan.",
     "technique": "Conversational LLM, structured output",
     "demo": None},
    {"slug": "acceptance-criteria-reviewer", "num": "03",
     "name": "Acceptance Criteria Reviewer",
     "value": "Reviews human-written user stories against a quality rubric and suggests fixes the author accepts or rejects.",
     "technique": "LLM evaluation against a rubric",
     "demo": None},
    {"slug": "lean-waste-classifier", "num": "04",
     "name": "Lean Waste Classifier",
     "value": "Tags each step of a process map with one of the 8 Lean wastes, with a rationale the expert accepts or overrides.",
     "technique": "LLM classification, human review",
     "demo": None},
    {"slug": "responsible-ai-kit", "num": "05",
     "name": "Responsible AI Evaluation Kit",
     "value": "Evaluation sets, model cards and a risk checklist applied to the other four projects.",
     "technique": "Evaluations and model cards",
     "demo": None},
]


def page(title, body, active="", depth=0, extra_head=""):
    up = "../" * depth
    nav = "".join(
        f'<a href="{up}{href}"{" class=\"active\"" if key == active else ""}>{label}</a>'
        for key, href, label in [("work", "index.html#work", "Work"),
                                 ("about", "about.html", "About")])
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)}</title>
<meta name="description" content="AI product management portfolio of Topaz Montague: five AI products taken from discovery to iteration.">
<link rel="stylesheet" href="{up}assets/site.css">
{extra_head}
</head>
<body>
<header class="nav"><div class="wrap">
  <a class="brand" href="{up}index.html">Topaz Montague</a>
  <nav class="nav-links">{nav}</nav>
</div></header>
<main>
{body}
</main>
<footer><div class="wrap">
  <span>{DISCLAIMER}</span>
  <span><a href="mailto:tmontague@lean6.org">tmontague@lean6.org</a> · <a href="{GH}">GitHub</a></span>
</div></footer>
</body>
</html>
"""


def card(p, has_case_study):
    slug = p["slug"]
    title = (f'<a href="projects/{slug}.html">{p["name"]}</a>' if has_case_study else p["name"])
    if has_case_study:
        links = [f'<a href="projects/{slug}.html">Case study</a>']
        if p["demo"]:
            links.append(f'<a href="{p["demo"]}">Live demo</a>')
        links.append(f'<a href="{GH}/{slug}/blob/main/docs/prd.md">PRD</a>')
        links.append(f'<a href="{GH}/{slug}">Code</a>')
        foot = f'<div class="links">{"".join(links)}</div>'
    else:
        foot = '<div class="status">Case study coming soon</div>'
    return f"""<div class="card">
  <span class="num">PROJECT {p["num"]}</span>
  <h3>{title}</h3>
  <span class="tag">{p["technique"]}</span>
  <p>{p["value"]}</p>
  {foot}
</div>"""


def build_index(available):
    phases = []
    for i, ph in enumerate(PHASES):
        phases.append(f'<li{" class=\"loop\"" if ph == "Iterate" else ""}>{ph}</li>')
        if i < len(PHASES) - 1:
            phases.append('<li class="arrow" aria-hidden="true">→</li>')
    cards = "\n".join(card(p, p["slug"] in available) for p in PROJECTS)
    body = f"""<section class="hero"><div class="wrap">
  <p class="eyebrow">AI Product Management Portfolio</p>
  <h1>Five AI products, each taken from problem to iteration.</h1>
  <p class="lede">I lead implementation, PMO and process optimization teams. These projects show how I find where AI earns its place, define it precisely, build it, measure it honestly, and improve it.</p>
  <ul class="phases" aria-label="Product lifecycle">{"".join(phases)}</ul>
  <p class="phases-note">Every project follows the same six phases. Iterate loops back to Discover &amp; Define, and each case study shows at least one real iteration.</p>
</div></section>
<section class="projects" id="work"><div class="wrap">
  <h2 class="section-title">Work</h2>
  <div class="grid">
{cards}
  </div>
</div></section>"""
    (ROOT / "index.html").write_text(page("Topaz Montague | AI Product Management Portfolio", body, "work"))


def build_case_study(slug):
    src = (ROOT / "content" / f"{slug}.md").read_text(encoding="utf-8")
    # repo-relative links -> site or GitHub
    src = re.sub(r"\]\(images/", f"](../assets/{slug}/", src)
    src = re.sub(r"\]\((prd\.md|ai-log\.md|evaluation\.json)\)",
                 lambda m: f"]({GH}/{slug}/blob/main/docs/{m.group(1)})", src)
    # Python-Markdown needs a blank line before a list; GitHub does not.
    lines, out_lines, in_code = src.split("\n"), [], False
    for i, line in enumerate(lines):
        if line.startswith("```"):
            in_code = not in_code
        is_item = re.match(r"\s*([-*]|\d+\.)\s", line)
        prev = out_lines[-1] if out_lines else ""
        if (not in_code and is_item and prev.strip()
                and not re.match(r"\s*([-*]|\d+\.)\s", prev)):
            out_lines.append("")
        out_lines.append(line)
    src = "\n".join(out_lines)
    md = markdown.Markdown(extensions=["tables", "fenced_code", "sane_lists"])
    body_html = md.convert(src)
    # blank header rows (used for key/value tables) and section rules
    body_html = re.sub(r"<thead>\s*<tr>\s*(<th></th>\s*)+</tr>\s*</thead>", "", body_html)
    body_html = body_html.replace("<hr />", "")
    # screenshots open full size
    body_html = re.sub(r'(<img alt="[^"]*" src="([^"]+)" />)', r'<a href="\2">\1</a>', body_html)
    body_html = re.sub(r'<pre><code class="language-mermaid">(.*?)</code></pre>',
                       lambda m: f'<pre class="mermaid">{m.group(1)}</pre>',
                       body_html, flags=re.S)
    mermaid = ('<script src="../assets/mermaid.min.js"></script>'
               '<script>mermaid.initialize({startOnLoad:true, theme:"neutral"});</script>')
    title = next(p["name"] for p in PROJECTS if p["slug"] == slug)
    body = f"""<article><div class="wrap narrow">
<a class="back" href="../index.html#work">← All projects</a>
{body_html}
</div></article>"""
    out = ROOT / "projects" / f"{slug}.html"
    out.parent.mkdir(exist_ok=True)
    out.write_text(page(f"{title} | Topaz Montague", body, "work", depth=1, extra_head=mermaid))


def build_about():
    body = f"""<article><div class="wrap narrow">
<p class="eyebrow">About</p>
<h1>Topaz Montague</h1>
<p class="lede">Senior Director of Implementation, PMO &amp; Optimization in healthcare workforce services. I build the systems that get complex programs live, and I use AI every day to do it better.</p>

<h2>What I bring to AI product management</h2>
<ul>
  <li><strong>Product and delivery leadership.</strong> I've run implementation, PMO and continuous-improvement functions, and earlier led a product and project management department.</li>
  <li><strong>Data and AI practice.</strong> MS in Data Science &amp; Analytics. I prototype with LLMs, build models in Python, and use Claude in my daily work for research, writing and analysis.</li>
  <li><strong>Process rigor.</strong> Lean Six Sigma Black Belt and PMP. I measure before I claim, which is why every project here reports its evaluation honestly, including what didn't work.</li>
  <li><strong>Healthcare operations.</strong> Years in clinical laboratory leadership, blood services and healthcare staffing.</li>
  <li><strong>Founder experience.</strong> Six years running my own business.</li>
</ul>

<h2>Credentials</h2>
<ul>
  <li>MS, Data Science &amp; Analytics · MBA, Project Management</li>
  <li>PMP · Lean Six Sigma Black Belt · Data Analytics Professional</li>
  <li>US Air Force veteran</li>
</ul>

<h2>Contact</h2>
<p><a href="mailto:tmontague@lean6.org">tmontague@lean6.org</a> · <a href="{GH}">github.com/tfmontague</a></p>
</div></article>"""
    (ROOT / "about.html").write_text(page("About | Topaz Montague", body, "about"))


if __name__ == "__main__":
    available = {p.stem for p in (ROOT / "content").glob("*.md")}
    build_index(available)
    for slug in sorted(available):
        build_case_study(slug)
    build_about()
    print(f"Built index, about, and {len(available)} case study page(s): {', '.join(sorted(available))}")
