"""Build the static portfolio site.

Case studies live in content/<slug>.md (copied from each project repo's
docs/case-study.md) with their images in assets/<slug>/. Run:

    python build.py

and commit the generated HTML. GitHub Pages serves it with no build step.
"""
import hashlib
import html
import re
import shutil
import subprocess
from pathlib import Path

import markdown

ROOT = Path(__file__).parent
GH = "https://github.com/tfmontague"
LINKEDIN = "https://www.linkedin.com/in/topaz-montague/"
CPMAI = "https://www.credly.com/badges/a8628392-1d24-4c93-b459-cc3a0995add9"
PMP = "https://www.credly.com/badges/248c0794-a16d-430a-bf4c-95d878c6ca70"
GOOGLE_DA = "https://www.coursera.org/account/accomplishments/professional-cert/TPT5MZZRWQW4"
RESUME = "assets/Topaz-Montague-Resume.pdf"
EMAIL = "tmontague@lean6.org"
DISCLAIMER = ("Independent portfolio project built with synthetic data. "
              "Not affiliated with or endorsed by any employer or client.")
PRIVACY = "Visits are counted anonymously with Umami, without cookies."
UMAMI_ID = "2cf31bbb-d1bb-42e5-ad92-c6bfa78e371d"  # public by design
PHASES = ["Discover &amp; Define", "Decide", "Develop", "Launch", "Measure", "Iterate"]
FONTS = ""  # fonts are self-hosted in assets/fonts (see site.css)

PROJECTS = [
    {"slug": "capacity-forecaster", "num": "01",
     "name": "Implementation Capacity Forecaster",
     "value": "Forecasts go-live demand six months out and shows the staffing gap as a range, so leaders hire before the peak, not during it.",
     "technique": "Explainable ML forecasting",
     "demo": "https://capacity-forecaster.streamlit.app/",
     "app": "app/capacity-forecaster/"},
    {"slug": "discovery-copilot", "num": "02",
     "name": "Implementation Discovery Copilot",
     "value": "An adaptive discovery interview for new enterprise software clients that scores risk in six domains, with evidence, and drafts a kickoff plan.",
     "technique": "Conversational LLM with structured output",
     "demo": "https://discovery-copilot.streamlit.app/",
     "app": "app/discovery-copilot/"},
    {"slug": "acceptance-criteria-reviewer", "num": "03",
     "name": "Acceptance Criteria Reviewer",
     "value": "Reviews human-written user stories against a quality rubric and suggests fixes the author accepts or rejects.",
     "technique": "LLM rubric evaluation, human decisions",
     "demo": "https://acceptance-criteria-reviewer.streamlit.app/",
     "app": "app/acceptance-criteria-reviewer/"},
    {"slug": "lean-waste-classifier", "num": "04",
     "name": "Lean Waste Analyzer",
     "value": "Turns a photo, PDF or list of a current-state process into a waste analysis and a future-state flow, with the Lean expert approving every change.",
     "technique": "Multimodal LLM analysis with expert review",
     "demo": "https://lean-waste-classifier.streamlit.app/",
     "app": "app/lean-waste-analyzer/"},
    {"slug": "responsible-ai-kit", "num": "05",
     "name": "Responsible AI Evaluation Kit",
     "value": "Repeat-run evaluations, a checked AI judge, model cards and a risk checklist for the other four projects. It changed two of my own conclusions.",
     "technique": "Evaluation design and model cards",
     "demo": None},
]

PROJECTS_BY_SLUG = {p['slug']: p for p in PROJECTS}


def v(rel):
    """Cache-busting version stamp: changes whenever the file's content changes."""
    return hashlib.md5((ROOT / rel).read_bytes()).hexdigest()[:8]


def analytics(up):
    """Umami tags. Only the real domain is counted, so local previews stay out of the numbers."""
    return (f'<script defer src="{up}assets/analytics.js?v={v("assets/analytics.js")}"></script>\n'
            f'<script defer src="https://cloud.umami.is/script.js" data-website-id="{UMAMI_ID}" '
            f'data-domains="portfolio.lean6.org"></script>')


def stamp_apps():
    """The apps under app/ are hand-written pages; keep their Umami tags in step with the site's."""
    for f in sorted((ROOT / "app").glob("*/*.html")):
        src = f.read_text(encoding="utf-8")
        src = re.sub(r'<script defer src="[^"]*assets/analytics\.js[^\n]*\n<script defer src="https://cloud\.umami\.is[^\n]*\n', "", src)
        src = src.replace("</head>", analytics("../../") + "\n</head>", 1)
        f.write_text(src, encoding="utf-8")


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
<link rel="icon" href="{up}assets/favicon.svg" type="image/svg+xml">
<link rel="icon" href="{up}assets/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="{up}assets/apple-touch-icon.png">
<script defer src="{up}assets/resume-modal.js?v={v('assets/resume-modal.js')}"></script>
{analytics(up)}
{FONTS}
<link rel="stylesheet" href="{up}assets/site.css?v={v('assets/site.css')}">
{extra_head}
</head>
<body>
<header class="nav"><div class="wrap">
  <a class="brand" href="{up}index.html"><span class="brand-mark">TM</span>Topaz Montague</a>
  <nav class="nav-links">
    {nav_link("about", "index.html", "About")}
    {nav_link("work", "projects.html", "Projects")}
    <a class="hide-xs" href="{LINKEDIN}" target="_blank" rel="noopener" aria-label="LinkedIn">LinkedIn</a>
    <a class="btn btn-primary btn-sm hide-xs" href="{up}{RESUME}?v={v(RESUME)}">Resume</a>
  </nav>
</div></header>
<main>
{body}
</main>
<footer><div class="wrap">
  <span>{DISCLAIMER} {PRIVACY}</span>
  <span><a href="mailto:{EMAIL}">{EMAIL}</a> · <a href="{LINKEDIN}" target="_blank" rel="noopener">LinkedIn</a> · <a href="{GH}" target="_blank" rel="noopener">GitHub</a></span>
</div></footer>
</body>
</html>
"""


# Projects page cards (short copy for the card; "value"/"technique" stay for case study pages)
CARDS = {'capacity-forecaster': {'who': 'For implementation leaders', 'tag': 'ML forecasting', 'blurb': 'Forecasts go-live demand six months out and shows the staffing gap as a range, so leaders hire before the peak.', 'result': '17.9% forecast error vs. a 19.3% baseline', 'clip': 'capacity-forecaster', 'caption': 'Pick a scenario or change team size → the staffing gap updates'},
    'discovery-copilot': {'who': 'For implementation consultants', 'tag': 'LLM interview + structured output', 'blurb': 'An adaptive discovery interview that scores implementation risk in six domains, with evidence, and drafts a kickoff plan.', 'result': 'Found 5 of 6 planted risks on held-out clients', 'clip': 'discovery-copilot', 'caption': 'Replay an interview → risk scores update after each answer'},
    'acceptance-criteria-reviewer': {'who': 'For product managers', 'tag': 'LLM rubric review + human decisions', 'blurb': 'Reviews human-written user stories against a quality rubric; the author accepts or rejects each suggested fix.', 'result': 'False alarms cut from 6.7 to 3.3 per run', 'clip': 'acceptance-criteria-reviewer', 'caption': 'Accept or reject each fix → quality score rises from 41 to 50'},
    'lean-waste-classifier': {'who': 'For Lean and CI experts', 'tag': 'Multimodal LLM + expert review', 'blurb': 'Turns a photo, PDF or step list into a waste analysis and a future-state flow that a Lean expert approves.', 'result': 'About 94% of waste labels correct on held-out processes', 'clip': 'lean-waste-analyzer', 'caption': 'Click a step for its waste label → switch to the future-state flow'},
    'responsible-ai-kit': {'who': 'For AI product teams', 'tag': 'Evaluation design + model cards', 'blurb': 'Repeat-run evaluations, a checked AI judge, model cards and a risk checklist for the other four projects.', 'result': 'All four projects tested on held-out data', 'clip': None, 'caption': None}}

KIT_RESULTS = [  # evaluation results on synthetic data (see projects/kit-results.html)
    ("Capacity Forecaster", "Error in consultant hours, rolling backtest (4 windows)", "17.9% vs. 19.3% baseline"),
    ("Discovery Copilot", "Planted risks found on held-out clients", "5 of 6"),
    ("Discovery Copilot", "AI judge consistency, 3 runs", "Identical verdicts"),
    ("Criteria Reviewer", "False alarms on clean stories, held-out", "6.7 → 3.3 per run"),
    ("Lean Waste Analyzer", "Waste labels, exact match, held-out", "About 94%"),
]
EVAL_TAG = '<span class="eval" title="Evaluation result on synthetic data">eval</span>'
PAUSE_ICON = ('<svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12"><rect x="2" y="1.5" width="2.6" height="9" rx="1" fill="currentColor"/>'
              '<rect x="7.4" y="1.5" width="2.6" height="9" rx="1" fill="currentColor"/></svg>')


def card(p):
    slug, c = p["slug"], CARDS[p["slug"]]
    kit = slug == "responsible-ai-kit"
    go = ('<a class="btn btn-primary" href="projects/kit-results.html">Results <span aria-hidden="true">→</span></a>' if kit
          else f'<a class="btn btn-primary" href="{p["app"]}">Live app <span aria-hidden="true">→</span></a>')
    links = f"""<div class="pc-links">
      {go}
      <a class="btn btn-outline" href="projects/{slug}.html">Case study</a>
      <span class="pc-text"><a href="{GH}/{slug}/blob/main/docs/prd.md">PRD</a><a href="{GH}/{slug}">Code</a></span>
    </div>"""
    top = f"""<div class="pc-top">
      <h2><a href="projects/{slug}.html">{p["name"]}</a></h2>
      <span class="pc-tag">{c["tag"]}</span>
      <p>{c["blurb"]}</p>
      <p class="pc-result"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg><strong>{c["result"]}</strong>{EVAL_TAG}</p>
    </div>"""
    if kit:
        rows = "\n".join(f'<tr><th scope="row">{a}<span>{b}</span></th><td>{r}</td></tr>' for a, b, r in KIT_RESULTS)
        return f"""<div class="pcard pcard-wide" id="{slug}" tabindex="-1">
  <div class="pc-body">{top}
    {links}
  </div>
  <div class="pc-table"><div class="pc-table-box"><table>
    <caption>Evaluation results · synthetic data</caption>
    <thead><tr><th scope="col">Project and test</th><th scope="col">Result</th></tr></thead>
    <tbody>{rows}</tbody>
  </table></div></div>
</div>"""
    clip = c["clip"]
    return f"""<div class="pcard" id="{slug}" tabindex="-1">
  {top}
  <figure class="pc-clip">
    <video src="assets/clips/{clip}.mp4?v={v(f'assets/clips/{clip}.mp4')}" poster="assets/clips/{clip}.jpg?v={v(f'assets/clips/{clip}.jpg')}" muted loop playsinline preload="none" aria-describedby="cap-{slug}"></video>
    <figcaption>
      <span id="cap-{slug}" class="pc-cap"><span aria-hidden="true">▶</span> {c["caption"]}</span>
      <span class="pc-len">10-sec demo</span>
      <button type="button" class="pc-pause" aria-label="Pause demo clip" aria-pressed="false">{PAUSE_ICON}</button>
    </figcaption>
  </figure>
  {links}
</div>"""


def build_projects(available):
    cards = "\n".join(card(p) for p in PROJECTS)
    short = {"capacity-forecaster": "Forecaster", "discovery-copilot": "Discovery Copilot",
             "acceptance-criteria-reviewer": "Criteria Reviewer", "lean-waste-classifier": "Lean Analyzer",
             "responsible-ai-kit": "Eval Kit"}
    jump = "".join(f'<a href="#{p["slug"]}">{short[p["slug"]]}</a>' for p in PROJECTS)
    body = f"""<section class="projects-page dark"><div class="wrap">
  <h1>My Projects</h1>
  <p class="lede">Various functioning AI products built and evaluated on synthetic data</p>
  <nav class="pc-jump" aria-label="Projects on this page"><span>Jump to:</span>{jump}</nav>
  <div class="pgrid">
{cards}
  </div>
</div></section>"""
    (ROOT / "projects.html").write_text(page("My Projects | Topaz Montague", body, "work",
        extra_head=f'<script defer src="assets/clips.js?v={v("assets/clips.js")}"></script>'))


KIT_CARD = {"capacity-forecaster": "capacity-forecaster", "discovery-copilot": "discovery-copilot",
            "acceptance-criteria-reviewer": "acceptance-criteria-reviewer", "lean-waste-classifier": "lean-waste-analyzer"}


def _kit_links(src):
    """Point links to the kit's docs at their pages on this site."""
    src = re.sub(r"\]\((?:\.\./)?results\.md\)", "](kit-results.html)", src)
    src = re.sub(r"\]\((?:\.\./)?ai-risk-checklist\.md\)", "](kit-checklist.html)", src)
    src = re.sub(r"\]\((?:\.\./)?model-cards/?\)", "](kit-model-cards.html)", src)
    src = re.sub(r"\]\((?:\.\./)?(?:model-cards/)?([a-z-]+)\.md\)",
                 lambda m: f"](kit-model-card-{m.group(1)}.html)" if m.group(1) in KIT_CARD.values() else m.group(0), src)
    return src


def _md_to_html(src, slug):
    src = _kit_links(src)
    if slug in KIT_CARD:
        src = src.replace("Model card: see the Responsible AI Evaluation Kit.",
                          f"Model card: [{PROJECTS_BY_SLUG[slug]['name']}](kit-model-card-{KIT_CARD[slug]}.html), "
                          "part of the [Responsible AI Evaluation Kit](responsible-ai-kit.html).")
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


LIGHTBOX = f'<script defer src="../assets/lightbox.js?v={v("assets/lightbox.js")}"></script>'

OVERVIEW_IMAGES = {  # projects whose case study has no screenshots of an app
    "responsible-ai-kit": [("results.png", "Evaluation results across the four products"),
                           ("checklist.png", "The risk checklist: where each project stands")],
}


def _section(src, heading):
    """Return (text of '## heading' section, src without it)."""
    m = re.search(rf"^## {re.escape(heading)}\s*\n(.*?)(?=^## |\Z)", src, flags=re.S | re.M)
    if not m:
        return "", src
    return m.group(1).strip(), src[:m.start()] + src[m.end():]


def _split_overview(src, slug):
    """Lift key details, disclaimer, summary, roadmap highlights and two screenshots
    into the white overview band at the top of the case study page."""
    table = re.search(r"^\| \| \|\n\| --- \| --- \|\n(?:\|.*\|\n?)+", src, flags=re.M)
    details = table.group(0) if table else ""
    if table:
        src = src[:table.start()] + src[table.end():]
    disc = re.search(r"^> Independent portfolio project.*$", src, flags=re.M)
    disclaimer = disc.group(0)[2:] if disc else DISCLAIMER
    if disc:
        src = src[:disc.start()] + src[disc.end():]
    summary, src = _section(src, "Summary")
    roadmap, src = _section(src, "Roadmap highlights")
    src = re.sub(r"^---\s*$", "", src, count=1, flags=re.M)
    imgs = re.findall(r"!\[([^\]]*)\]\(images/([^)]+)\)\s*\n\*([^*]+)\*", src)[:2]
    shots = [(f, cap) for alt, f, cap in imgs] or OVERVIEW_IMAGES.get(slug, [])
    shots_html = "".join(
        f'<figure><a href="../assets/{slug}/{f}"><img src="../assets/{slug}/{f}" alt="{html.escape(cap)}" loading="lazy"></a>'
        f'<figcaption>{html.escape(cap)}</figcaption></figure>' for f, cap in shots)
    md = lambda t: _md_to_html(t, slug)
    overview = f"""<section class="cs-overview"><div class="wrap wide">
  <h2 class="ov-title">Case study overview</h2>
  <div class="ov-grid">
    <div class="ov-shots">{shots_html}</div>
    <div class="ov-main">
      <h3>Key details</h3>
      <div class="ov-details">{md(details)}</div>
      <p class="ov-disclaimer">{html.escape(disclaimer)}</p>
      <h3>Summary</h3>
      <div class="ov-summary">{md(summary)}</div>
    </div>
    <div class="ov-road">
      <h3>Roadmap highlights</h3>
      <div class="ov-roadmap">{md(roadmap)}</div>
    </div>
  </div>
</div></section>"""
    return overview, src


def build_case_study(slug):
    p = next(x for x in PROJECTS if x["slug"] == slug)
    src = (ROOT / "content" / f"{slug}.md").read_text(encoding="utf-8")
    overview, src = _split_overview(src, slug)
    # Only the evidence stays on the page: the iteration log table. The full write-up is on GitHub.
    iterate, _ = _section(src, "Iterate")
    t = re.search(r"(?:^\|.*\|\n?)+(?:\n\*[^\n]+\*\n?)?", iterate, flags=re.M)
    log_md = t.group(0) if t else ""
    full_url = f"{GH}/{slug}/blob/main/docs/case-study.md"
    h = _md_to_html(src.split("\n## ", 1)[0], slug)  # title and tagline only
    h += f"""<h2>Iteration log</h2>
{_md_to_html(log_md, slug)}
<p class="full-cs-btn"><a class="btn btn-primary" href="{full_url}">Read the full case study →</a></p>"""
    # lift the title and tagline into the dark header band
    m = re.match(r"\s*<h1>(.*?)</h1>\s*<p><strong>(.*?)</strong></p>", h, flags=re.S)
    title, tagline = (m.group(1), m.group(2)) if m else (p["name"], p["value"])
    if m:
        h = h[m.end():]
    mermaid = ('<script src="../assets/mermaid.min.js"></script>'
               '<script>mermaid.initialize({startOnLoad:true, theme:"base", themeVariables:{'
               'primaryColor:"#FFFFFF", primaryBorderColor:"#3D7BFF", primaryTextColor:"#0B1430",'
               'lineColor:"#8492B8", fontFamily:"Figtree, Segoe UI, sans-serif"}});</script>')
    if p.get("app"):
        demo_btn = f'<a class="btn btn-primary" href="../{p["app"]}">Open the live app →</a>'
    elif (ROOT / "templates" / f"{slug}-demo.html").exists():
        demo_btn = f'<a class="btn btn-primary" href="{slug}-demo.html">Try it instantly →</a>'
    elif p["demo"]:
        demo_btn = f'<a class="btn btn-primary" href="{p["demo"]}">Try the live demo →</a>'
    elif slug == "responsible-ai-kit":
        demo_btn = '<a class="btn btn-primary" href="kit-results.html">See the results →</a>'
    else:
        demo_btn = ""
    body = f"""<section class="cs-hero dark"><div class="wrap narrow">
  <a class="back" href="../projects.html">← All projects</a>
  <p class="eyebrow" style="margin-top:22px">Project {p["num"]} · {p["technique"]}</p>
  <h1>{title}</h1>
  <p class="tagline">{tagline}</p>
  <div class="hero-actions">{demo_btn}
    <a class="btn btn-ghost" href="{GH}/{slug}/blob/main/docs/prd.md">Read the PRD</a>
    <a class="btn btn-ghost" href="{GH}/{slug}">Code</a>
  </div>
</div></section>
{overview}
<article><div class="wrap narrow">
{h}
<div class="cs-next"><p>See the other projects, or get in touch.</p>
  <span><a class="btn btn-ghost btn-sm" href="../index.html">About me</a>
  <a class="btn btn-primary btn-sm" href="../projects.html">All projects</a></span></div>
</div></article>"""
    out = ROOT / "projects" / f"{slug}.html"
    out.parent.mkdir(exist_ok=True)
    out.write_text(page(f"{p['name']} | Topaz Montague", body, "work", depth=1,
                        extra_head=mermaid + LIGHTBOX, description=p["value"]))


def build_kit_pages():
    """Results, model cards and checklist of the Responsible AI Evaluation Kit (content/kit/)."""
    kit = ROOT / "content" / "kit"
    if not kit.exists():
        return
    pages = [("results.md", "kit-results.html", "Evaluation results"),
             ("ai-risk-checklist.md", "kit-checklist.html", "AI risk checklist")]
    cards = sorted((kit / "model-cards").glob("*.md"))
    pages += [(f"model-cards/{c.name}", f"kit-model-card-{c.stem}.html", None) for c in cards]
    nav = ('<p class="kit-nav"><a href="responsible-ai-kit.html">Kit case study</a> · <a href="kit-results.html">Results</a> · '
           '<a href="kit-model-cards.html">Model cards</a> · <a href="kit-checklist.html">Risk checklist</a></p>')

    def render(h, title, out):
        body = f"""<section class="cs-hero dark"><div class="wrap narrow">
  <a class="back" href="responsible-ai-kit.html">← Responsible AI Evaluation Kit</a>
  <p class="eyebrow" style="margin-top:22px">Project 05 · Responsible AI Evaluation Kit</p>
  <h1>{title}</h1>
</div></section>
<article><div class="wrap narrow">{nav}
{h}
</div></article>"""
        (ROOT / "projects" / out).write_text(page(f"{re.sub('<[^>]+>', '', title)} | Topaz Montague", body, "work", depth=1,
                                                  extra_head=LIGHTBOX))

    for src, out, title in pages:
        h = _md_to_html((kit / src).read_text(encoding="utf-8"), "responsible-ai-kit")
        m = re.match(r"\s*<h1>(.*?)</h1>", h, flags=re.S)
        if m:
            title = title or m.group(1)
            h = h[m.end():]
        render(h, title, out)
    items = "".join(
        f'<li><a href="kit-model-card-{c.stem}.html">{re.sub(r"^# Model card: ", "", c.read_text().splitlines()[0])}</a></li>'
        for c in cards)
    render(f"<p>One card per product: what it is for, what it isn't for, how it was evaluated, its limits and "
           f"risks, and where a person decides.</p><ul class='kit-list'>{items}</ul>", "Model cards", "kit-model-cards.html")


REDIRECT = """<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Moved</title>
<meta http-equiv="refresh" content="0; url={url}"><link rel="canonical" href="{url}"></head>
<body><p>This demo moved to <a href="{url}">the live app</a>.</p></body></html>
"""


def build_demo(slug):
    """Wrap a hand-built instant demo (templates/<slug>-demo.html) in the site layout.
    A project that has its own app gets a redirect from the old demo address instead."""
    app = next((p.get("app") for p in PROJECTS if p["slug"] == slug), None)
    if app:
        (ROOT / "projects" / f"{slug}-demo.html").write_text(REDIRECT.format(url=f"../{app}"), encoding="utf-8")
        return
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
      <h1>About me</h1>
      <p class="lede">I'm Topaz. I'm passionate about AI and data, and I love turning them into products people actually use.</p>
      <p class="lede">I've spent 20+ years in healthcare, technology and operations, from medical labs and biopharmaceutical manufacturing to healthcare workforce technology, where I lead implementation and optimization today. The products here are things I built to explore how AI can make that work better.</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="projects.html">View projects →</a>
        <a class="btn btn-ghost" href="{RESUME}?v={v(RESUME)}">Resume</a>
        <a class="btn btn-ghost" href="{LINKEDIN}" target="_blank" rel="noopener">LinkedIn</a>
      </div>
    </div>
  </div>
  <div class="cred-row">
    <a class="cred" href="{CPMAI}" target="_blank" rel="noopener"><span class="abbr">PMI-CPMAI</span><span class="full">Certified Professional in Managing AI</span></a>
    <a class="cred" href="{PMP}" target="_blank" rel="noopener"><span class="abbr">PMP</span><span class="full">Project Management Professional</span></a>
    <div class="cred"><span class="abbr">LSSBB</span><span class="full">Lean Six Sigma Black Belt</span></div>
    <a class="cred" href="{GOOGLE_DA}" target="_blank" rel="noopener"><span class="abbr">Google DA</span><span class="full">Google Data Analytics Professional</span></a>
    <div class="cred"><span class="abbr">MS</span><span class="full">Data Science &amp; Analytics</span></div>
    <div class="cred"><span class="abbr">MBA</span><span class="full">Project Management</span></div>
  </div>
</div></section>
"""
    (ROOT / "index.html").write_text(page("Topaz Montague", body, "about",
        description="Topaz Montague, PMI-CPMAI: passionate about AI and data, and turning them into products people use."))
    # keep the old About link working
    (ROOT / "about.html").write_text(
        '<!DOCTYPE html><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=index.html">'
        '<link rel="canonical" href="index.html"><link rel="icon" href="assets/favicon.svg" type="image/svg+xml"><title>Topaz Montague</title><a href="index.html">Topaz Montague</a>')


def build_resume_pages():
    """Page images of the resume for the phone pop-up (phones can't show a PDF inside a page)."""
    pdf = ROOT / RESUME
    out = ROOT / "assets" / "resume"
    stamp = out / "source.txt"
    if stamp.exists() and stamp.read_text().strip() == v(RESUME):
        return
    if not shutil.which("pdftoppm"):
        print("pdftoppm not found: resume page images not rebuilt")
        return
    out.mkdir(exist_ok=True)
    for old in out.glob("page-*.jpg"):
        old.unlink()
    subprocess.run(["pdftoppm", "-jpeg", "-jpegopt", "quality=78", "-r", "120", str(pdf), str(out / "page")], check=True)
    for f in out.glob("page-*.jpg"):  # page-01.jpg -> page-1.jpg
        f.rename(out / f"page-{int(f.stem.split('-')[1])}.jpg")
    stamp.write_text(v(RESUME) + "\n")


if __name__ == "__main__":
    build_resume_pages()
    available = {p.stem for p in (ROOT / "content").glob("*.md")}
    build_projects(available)
    for slug in sorted(available):
        build_case_study(slug)
    for t in sorted((ROOT / "templates").glob("*-demo.html")):
        build_demo(t.name.removesuffix("-demo.html"))
    build_kit_pages()
    build_about()
    stamp_apps()
    print(f"Built index, about, and {len(available)} case study page(s): {', '.join(sorted(available))}")
