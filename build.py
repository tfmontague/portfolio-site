"""Build the static portfolio site.

Case studies live in content/<slug>.md (copied from each project repo's
docs/case-study.md) with their images in assets/<slug>/. Run:

    python build.py

and commit the generated HTML. GitHub Pages serves it with no build step.
"""
import hashlib
import html
import re
from pathlib import Path

import markdown

ROOT = Path(__file__).parent
GH = "https://github.com/tfmontague"
LINKEDIN = "https://www.linkedin.com/in/topaz-montague/"
CPMAI = "https://www.credly.com/badges/a8628392-1d24-4c93-b459-cc3a0995add9"
PMP = "https://www.credly.com/badges/248c0794-a16d-430a-bf4c-95d878c6ca70"
RESUME = "assets/Topaz-Montague-Resume.pdf"
EMAIL = "tmontague@lean6.org"
DISCLAIMER = ("Independent portfolio project built with synthetic data. "
              "Not affiliated with or endorsed by any employer or client.")
PHASES = ["Discover &amp; Define", "Decide", "Develop", "Launch", "Measure", "Iterate"]
FONTS = ""  # fonts are self-hosted in assets/fonts (see site.css)

PROJECTS = [
    {"slug": "capacity-forecaster", "num": "01",
     "name": "Implementation Capacity Forecaster",
     "value": "Forecasts go-live demand six months out and shows the staffing gap as a range, so leaders hire before the peak, not during it.",
     "technique": "Explainable ML forecasting",
     "demo": "https://capacity-forecaster.streamlit.app/"},
    {"slug": "discovery-copilot", "num": "02",
     "name": "Implementation Discovery Copilot",
     "value": "An AI-guided discovery intake for new enterprise software clients that scores implementation risk by domain and drafts a kickoff plan.",
     "technique": "Conversational LLM",
     "demo": None},
    {"slug": "acceptance-criteria-reviewer", "num": "03",
     "name": "Acceptance Criteria Reviewer",
     "value": "Reviews human-written user stories against a quality rubric and suggests fixes the author accepts or rejects.",
     "technique": "LLM rubric evaluation",
     "demo": None},
    {"slug": "lean-waste-classifier", "num": "04",
     "name": "Lean Waste Classifier",
     "value": "Tags each step of a process map with one of the 8 Lean wastes, with a rationale the expert accepts or overrides.",
     "technique": "LLM classification",
     "demo": None},
    {"slug": "responsible-ai-kit", "num": "05",
     "name": "Responsible AI Evaluation Kit",
     "value": "Evaluation sets, model cards and a risk checklist applied to the other four projects.",
     "technique": "Evaluations & model cards",
     "demo": None},
]


def v(rel):
    """Cache-busting version stamp: changes whenever the file's content changes."""
    return hashlib.md5((ROOT / rel).read_bytes()).hexdigest()[:8]


def page(title, body, active="", depth=0, extra_head="", description=None):
    up = "../" * depth
    desc = description or ("AI product management portfolio of Topaz Montague, PMI-CPMAI: "
                           "five AI products taken from discovery to iteration.")

    def nav_link(key, href, label, extra=""):
        cls = " ".join(c for c in ["active" if key == active else "", extra] if c)
        a = f' class="{cls}"' if cls else ""
        return f'<a href="{up}{href}"{a}>{label}</a>'
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(desc)}">
<meta property="og:title" content="{html.escape(title)}">
<meta property="og:description" content="{html.escape(desc)}">
<meta name="theme-color" content="#0B1430">
{FONTS}
<link rel="stylesheet" href="{up}assets/site.css?v={v('assets/site.css')}">
{extra_head}
</head>
<body>
<header class="nav"><div class="wrap">
  <a class="brand" href="{up}index.html"><span class="brand-mark">TM</span>Topaz Montague</a>
  <nav class="nav-links">
    {nav_link("work", "index.html#work", "Work", "hide-xs")}
    {nav_link("about", "about.html", "About")}
    <a class="hide-sm" href="{LINKEDIN}">LinkedIn</a>
    <a class="btn btn-primary btn-sm" href="{up}{RESUME}">Resume</a>
  </nav>
</div></header>
<main>
{body}
</main>
<footer><div class="wrap">
  <span>{DISCLAIMER}</span>
  <span><a href="mailto:{EMAIL}">{EMAIL}</a> · <a href="{LINKEDIN}">LinkedIn</a> · <a href="{GH}">GitHub</a></span>
</div></footer>
</body>
</html>
"""


def card(p, live):
    slug = p["slug"]
    title = f'<a href="projects/{slug}.html">{p["name"]}</a>' if live else p["name"]
    if live:
        links = [f'<a href="projects/{slug}.html">Case study</a>']
        if (ROOT / "templates" / f"{slug}-demo.html").exists():
            links.append(f'<a href="projects/{slug}-demo.html">Try it</a>')
        elif p["demo"]:
            links.append(f'<a href="{p["demo"]}">Live demo</a>')
        links += [f'<a href="{GH}/{slug}/blob/main/docs/prd.md">PRD</a>',
                  f'<a href="{GH}/{slug}">Code</a>']
        foot = f'<div class="links">{"".join(links)}</div>'
    else:
        foot = '<div class="status">Case study in progress</div>'
    return f"""<div class="card{' live' if live else ''}">
  <span class="num">PROJECT {p["num"]}</span>
  <h3>{title}</h3>
  <span class="tag">{p["technique"]}</span>
  <p>{p["value"]}</p>
  {foot}
</div>"""


def phases_html():
    out = []
    for i, ph in enumerate(PHASES):
        out.append(f'<li{" class=\"loop\"" if ph == "Iterate" else ""}>{ph}</li>')
        if i < len(PHASES) - 1:
            out.append('<li class="arrow" aria-hidden="true">→</li>')
    return f'<ul class="phases" aria-label="Product lifecycle">{"".join(out)}</ul>'


def build_index(available):
    cards = "\n".join(card(p, p["slug"] in available) for p in PROJECTS)
    body = f"""<section class="hero dark"><div class="wrap">
  <p class="eyebrow">AI Product Management Portfolio · PMI-CPMAI</p>
  <h1>Five AI products, from <span class="grad-text">problem to iteration</span>.</h1>
  <p class="lede">I lead implementation, PMO and optimization for healthcare workforce technology. These projects show how I find where AI earns its place, define it precisely, build it, measure it honestly, and improve it.</p>
  <div class="hero-actions">
    <a class="btn btn-primary" href="#work">See the work →</a>
    <a class="btn btn-ghost" href="about.html">About me</a>
  </div>
  {phases_html()}
  <p class="phases-note">Every project follows the same six phases. Iterate loops back to Discover &amp; Define, and each case study shows at least one real iteration.</p>
</div></section>
<section class="light" id="work"><div class="wrap">
  <p class="eyebrow">Work</p>
  <h2 class="section-title">Five projects, one method</h2>
  <div class="grid">
{cards}
  </div>
</div></section>"""
    (ROOT / "index.html").write_text(page("Topaz Montague | AI Product Management Portfolio", body, "work"))


def _md_to_html(src, slug):
    src = re.sub(r"\]\(images/", f"](../assets/{slug}/", src)
    src = re.sub(r"\]\((prd\.md|ai-log\.md|evaluation\.json)\)",
                 lambda m: f"]({GH}/{slug}/blob/main/docs/{m.group(1)})", src)
    # Python-Markdown needs a blank line before a list; GitHub does not.
    out_lines, in_code = [], False
    for line in src.split("\n"):
        if line.startswith("```"):
            in_code = not in_code
        is_item = re.match(r"\s*([-*]|\d+\.)\s", line)
        prev = out_lines[-1] if out_lines else ""
        if (not in_code and is_item and prev.strip()
                and not re.match(r"\s*([-*]|\d+\.)\s", prev)):
            out_lines.append("")
        out_lines.append(line)
    h = markdown.Markdown(extensions=["tables", "fenced_code", "sane_lists"]).convert("\n".join(out_lines))
    h = re.sub(r'<pre><code class="language-mermaid">(.*?)</code></pre>',
               lambda m: f'<pre class="mermaid">{m.group(1)}</pre>', h, flags=re.S)
    h = re.sub(r"<thead>\s*<tr>\s*(<th></th>\s*)+</tr>\s*</thead>", "", h)
    h = h.replace("<hr />", "")
    h = re.sub(r'(<img alt="[^"]*" src="([^"]+)" />)', r'<a href="\2">\1</a>', h)
    return h


def build_case_study(slug):
    p = next(x for x in PROJECTS if x["slug"] == slug)
    h = _md_to_html((ROOT / "content" / f"{slug}.md").read_text(encoding="utf-8"), slug)
    # lift the title and tagline into the dark header band
    m = re.match(r"\s*<h1>(.*?)</h1>\s*<p><strong>(.*?)</strong></p>", h, flags=re.S)
    title, tagline = (m.group(1), m.group(2)) if m else (p["name"], p["value"])
    if m:
        h = h[m.end():]
    mermaid = ('<script src="../assets/mermaid.min.js"></script>'
               '<script>mermaid.initialize({startOnLoad:true, theme:"base", themeVariables:{'
               'primaryColor:"#FFFFFF", primaryBorderColor:"#3D7BFF", primaryTextColor:"#0B1430",'
               'lineColor:"#8492B8", fontFamily:"Figtree, Segoe UI, sans-serif"}});</script>')
    if (ROOT / "templates" / f"{slug}-demo.html").exists():
        demo_btn = f'<a class="btn btn-primary" href="{slug}-demo.html">Try it instantly →</a>'
    elif p["demo"]:
        demo_btn = f'<a class="btn btn-primary" href="{p["demo"]}">Try the live demo →</a>'
    else:
        demo_btn = ""
    body = f"""<section class="cs-hero dark"><div class="wrap narrow">
  <a class="back" href="../index.html#work">← All projects</a>
  <p class="eyebrow" style="margin-top:22px">Project {p["num"]} · {p["technique"]}</p>
  <h1>{title}</h1>
  <p class="tagline">{tagline}</p>
  <div class="hero-actions">{demo_btn}
    <a class="btn btn-ghost" href="{GH}/{slug}/blob/main/docs/prd.md">Read the PRD</a>
    <a class="btn btn-ghost" href="{GH}/{slug}">Code</a>
  </div>
</div></section>
<article><div class="wrap narrow">
{h}
<div class="cs-next"><p>See the other projects, or get in touch.</p>
  <span><a class="btn btn-ghost btn-sm" href="../index.html#work">All projects</a>
  <a class="btn btn-primary btn-sm" href="../about.html">About me</a></span></div>
</div></article>"""
    out = ROOT / "projects" / f"{slug}.html"
    out.parent.mkdir(exist_ok=True)
    out.write_text(page(f"{p['name']} | Topaz Montague", body, "work", depth=1,
                        extra_head=mermaid, description=p["value"]))


def build_demo(slug):
    """Wrap a hand-built instant demo (templates/<slug>-demo.html) in the site layout."""
    p = next(x for x in PROJECTS if x["slug"] == slug)
    body = (ROOT / "templates" / f"{slug}-demo.html").read_text(encoding="utf-8")
    body = body.replace(f'assets/{slug}/demo.js"', f'assets/{slug}/demo.js?v={v(f"assets/{slug}/demo.js")}"')
    (ROOT / "projects" / f"{slug}-demo.html").write_text(
        page(f"Instant demo: {p['name']} | Topaz Montague", body, "work", depth=1,
             description=f"Try it instantly: {p['value']}"))


def build_about():
    body = f"""<section class="about-hero dark"><div class="wrap">
  <div class="about-grid">
    <div class="headshot"><img src="assets/headshot.jpg" alt="Topaz Montague" width="240" height="240"></div>
    <div>
      <p class="eyebrow">About</p>
      <h1>Topaz Montague</h1>
      <p class="creds-line">PMI-CPMAI · PMP · LSSBB · MS · MBA</p>
      <p class="lede">AI product leader with 20+ years in healthcare and SaaS. I direct implementation and optimization for healthcare workforce technology, and I use AI every day to discover, define and ship better products.</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="{RESUME}">Download resume</a>
        <a class="btn btn-ghost" href="{LINKEDIN}">LinkedIn</a>
        <a class="btn btn-ghost" href="mailto:{EMAIL}">Email me</a>
      </div>
    </div>
  </div>
</div></section>

<section class="light"><div class="wrap">
  <p class="eyebrow">Certified in managing AI</p>
  <h2 class="section-title">Credentials</h2>
  <div class="badge-grid">
    <a class="badge featured" href="{CPMAI}">
      <span class="abbr">PMI-CPMAI™</span>
      <span class="full">Certified Professional in Managing AI, Project Management Institute. The CPMAI method takes AI use cases from business understanding through data, model development, evaluation and operationalization. It is the backbone of the six-phase lifecycle every project in this portfolio follows.</span>
      <span class="meta">Earned 2026 · Verify on Credly ↗</span>
    </a>
    <a class="badge" href="{PMP}">
      <span class="abbr">PMP</span>
      <span class="full">Project Management Professional, Project Management Institute</span>
      <span class="meta">Since 2011 · Verify on Credly ↗</span>
    </a>
    <div class="badge">
      <span class="abbr">LSSBB</span>
      <span class="full">Lean Six Sigma Black Belt</span>
      <span class="meta">Since 2014</span>
    </div>
    <div class="badge">
      <span class="abbr">DAP</span>
      <span class="full">Data Analytics Professional</span>
      <span class="meta">Since 2022</span>
    </div>
  </div>
</div></section>

<section class="light" style="padding-top:0"><div class="wrap">
  <p class="eyebrow">What I bring</p>
  <h2 class="section-title">From the voice of the customer to measurable AI adoption</h2>
  <div class="two-col">
    <div class="panel">
      <h3>Product and AI practice</h3>
      <ul>
        <li>Built and led a Product &amp; Project Management department: discovery, roadmaps and delivery standards.</li>
        <li>Run discovery with healthcare administrators, staffing agencies and clinical stakeholders, and turn workflow pain points into requirements.</li>
        <li>Use LLMs and agentic tools daily for discovery synthesis, product briefs, acceptance criteria, data analysis and prototyping.</li>
        <li>Apply PMI-CPMAI methods to move AI use cases from idea to measurable, responsible adoption.</li>
      </ul>
    </div>
    <div class="panel">
      <h3>Rigor and domain</h3>
      <ul>
        <li>Built an optimization program on a modified DMAIC framework that baselines performance and measures adoption and impact.</li>
        <li>Designed portfolio management with value-based prioritization across an implementation portfolio.</li>
        <li>Led healthcare technology in FDA, AABB and CLIA-regulated settings.</li>
        <li>MS in Data Science &amp; Analytics; MBA in Project Management; US Air Force veteran.</li>
      </ul>
    </div>
  </div>
  <div class="stats">
    <div class="panel"><span class="stat grad-text">20+</span><p>years in healthcare and SaaS</p></div>
    <div class="panel"><span class="stat grad-text">24%</span><p>fewer client escalations through structured stakeholder discovery</p></div>
    <div class="panel"><span class="stat grad-text">17%</span><p>faster project delivery after championing Agile adoption</p></div>
  </div>
</div></section>"""
    (ROOT / "about.html").write_text(page("About | Topaz Montague, PMI-CPMAI", body, "about",
                                          description="Topaz Montague, PMI-CPMAI: AI product leader with 20+ years in healthcare and SaaS."))


if __name__ == "__main__":
    available = {p.stem for p in (ROOT / "content").glob("*.md")}
    build_index(available)
    for slug in sorted(available):
        build_case_study(slug)
    for t in sorted((ROOT / "templates").glob("*-demo.html")):
        build_demo(t.name.removesuffix("-demo.html"))
    build_about()
    print(f"Built index, about, and {len(available)} case study page(s): {', '.join(sorted(available))}")
