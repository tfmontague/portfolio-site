// Acceptance Criteria Reviewer instant demo: saved reviews of 3 invented story sets. No API calls.
// It reviews; it never writes the stories. Nothing changes until the author accepts a suggestion.
(function () {
  var esc = PF.esc, icon = PF.icon, store = PF.store;
  var LIVE = "https://acceptance-criteria-reviewer.streamlit.app/";
  var SITE = "../../";
  var CAT = { ambiguous_term: "Ambiguous word", untestable: "Not testable", missing_edge_case: "Missing edge case", not_gwt: "Not Given/When/Then", invest: "INVEST problem" };
  var PTS = { high: 25, medium: 12, low: 5 }, SEV = { high: 0, medium: 1, low: 2 };
  var KEY = "acr.decisions";
  var D;

  function decs() { return store.get(KEY, {}) || {}; }
  function setDec(sid, k, v) { var d = decs(); d[sid] = d[sid] || {}; if (v) d[sid][k] = v; else delete d[sid][k]; store.set(KEY, d); }
  function k(s, i) { return s.id + "#" + i; }
  function storyScore(sid, s, acc) { var d = decs()[sid] || {}; return Math.max(0, 100 - s.findings.reduce(function (t, f, i) { return t + (acc && d[k(s, i)] === "accept" ? 0 : PTS[f.severity] || 0); }, 0)); }
  function setScore(set, acc) { return Math.round(set.stories.reduce(function (t, s) { return t + storyScore(set.id, s, acc); }, 0) / set.stories.length); }
  function findings(set) { var out = []; set.stories.forEach(function (s) { s.findings.forEach(function (f, i) { out.push({ set: set, story: s, i: i, f: f }); }); }); return out; }
  function allFindings() { var out = []; D.sets.forEach(function (s) { out = out.concat(findings(s)); }); return out; }
  function open(list) { var d = decs(); return list.filter(function (x) { return !(d[x.set.id] && d[x.set.id][k(x.story, x.i)]); }); }
  function sevPill(s) {
    var c = s === "high" ? ["rgba(145,142,244,.2)", "var(--low-ink)"] : s === "medium" ? ["rgba(15,158,213,.16)", "var(--med-ink)"] : ["var(--chip)", "var(--ink2)"];
    return '<span class="pill" style="background:' + c[0] + ";color:" + c[1] + '">' + s + "</span>";
  }
  function mark(text, phrase) {
    var t = esc(text), ph = (phrase || "").trim().replace(/\.$/, "");
    if (!ph || ph.length > text.length) return t;
    var i = text.toLowerCase().indexOf(ph.toLowerCase());
    if (i < 0 || ph.length >= text.length - 1) return t;
    return esc(text.slice(0, i)) + "<mark>" + esc(text.slice(i, i + ph.length)) + "</mark>" + esc(text.slice(i + ph.length));
  }

  function setup(active, crumb) {
    PF.frame({
      name: "Criteria Reviewer", mark: "AC", home: "index.html", site: SITE, role: "Product manager",
      active: active, crumb: crumb, live: LIVE, liveLabel: "Review your own stories",
      nav: [
        { id: "home", label: "Home", icon: "home", href: "index.html" },
        { id: "review", label: "Review stories", icon: "check", href: "review.html", badge: open(allFindings()).length },
        { id: "rubric", label: "Rubric", icon: "list", href: "rubric.html" },
        { id: "eval", label: "Evaluation", icon: "chart", href: SITE + "projects/kit-results.html" },
        { id: "card", label: "Model card", icon: "card", href: SITE + "projects/kit-model-card-acceptance-criteria-reviewer.html" }
      ]
    });
  }
  function refreshBadge() { var b = document.querySelector('[data-badge="review"]'); if (b) b.textContent = open(allFindings()).length; }
  var kpi = function (cls, ic, val, lab, sub, href) {
    return '<a class="kpi ' + cls + '" href="' + href + '" style="text-decoration:none"><span class="ico">' + icon(ic, 22) + '</span><dl class="txt" style="margin:0;display:flex;flex-direction:column"><dd class="val">' + val + "</dd><dt>" + lab + '</dt><dd class="sub">' + sub + "</dd></dl></a>";
  };

  // ---------- Home ----------
  function home() {
    setup("home", "Home");
    var F = allFindings(), O = open(F), stories = D.sets.reduce(function (t, s) { return t + s.stories.length; }, 0);
    var sev = { high: 0, medium: 0, low: 0 }, cat = {};
    F.forEach(function (x) { sev[x.f.severity]++; cat[x.f.category] = (cat[x.f.category] || 0) + 1; });
    var avgNow = Math.round(D.sets.reduce(function (t, s) { return t + setScore(s, true); }, 0) / D.sets.length);
    var accepted = F.length - O.length;
    var cats = Object.keys(cat).sort(function (a, b) { return cat[b] - cat[a]; }), cmax = cat[cats[0]];
    var next = O.slice().sort(function (a, b) { return SEV[a.f.severity] - SEV[b.f.severity]; })[0];
    document.getElementById("main").innerHTML =
      '<div class="pagehead"><div><h1 style="font-size:32px">Welcome back, Demo User</h1><p>' + D.sets.length + " invented story sets · " + stories + " stories · " + O.length + ' suggested fixes waiting for you</p></div><a class="btn btn-ghost" href="review.html" style="min-height:44px">Review a story set →</a></div>' +
      '<div class="kpis">' +
      kpi("k1", "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5", stories, "Stories reviewed", D.sets.length + " invented story sets", "review.html") +
      kpi("k2", "M12 3l10 18H2L12 3zM12 10v5M12 18h.01", F.length, "Suggested fixes", sev.high + " high · " + sev.medium + " medium · " + sev.low + " low", "review.html") +
      kpi("k3", "M3 3v18h18M7 15l4-4 3 3 5-6", avgNow, "Average quality score", accepted ? "Up from " + Math.round(D.sets.reduce(function (t, s) { return t + setScore(s, false); }, 0) / D.sets.length) + " with your accepted fixes" : "→ 100 if every fix is accepted", "review.html") +
      kpi("k4", "M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11", O.length, "Fixes to decide", "Nothing changes until you accept", "review.html") + "</div>" +
      '<div class="row"><section class="card" style="flex:2 1 600px" aria-labelledby="ss"><div class="card-head"><h2 id="ss">Story sets</h2><a href="review.html">Review</a></div>' +
      '<div class="ss ss-head" aria-hidden="true"><span>Story set</span><span>Stories</span><span>Quality score</span><span>Findings</span></div>' +
      D.sets.map(function (s) {
        var fs = findings(s), c = { high: 0, medium: 0, low: 0 }; fs.forEach(function (x) { c[x.f.severity]++; });
        var b = setScore(s, false), a = setScore(s, true);
        return '<a class="ss" href="review.html?s=' + s.id + '"><span style="font-weight:500">' + esc(s.name) + '</span><span class="muted">' + s.stories.length + '</span><span class="sc"><span class="bar" style="height:8px;flex:1"><span style="width:' + b + '%;background:linear-gradient(90deg,var(--steel),var(--cer))"></span>' + (a > b ? '<span style="width:' + (a - b) + '%;background:var(--teal)"></span>' : "") + "</span><b>" + (a > b ? b + " → " + a : b) + '</b></span><span class="pills">' + sevPill("high").replace(">high<", ">" + c.high + " high<") + sevPill("medium").replace(">medium<", ">" + c.medium + " med<") + sevPill("low").replace(">low<", ">" + c.low + " low<") + "</span></a>";
      }).join("") + '<p class="note" style="margin-top:10px">Score: 100 per story minus 25 / 12 / 5 for each open high / medium / low finding. Teal shows points from fixes you accepted.</p></section>' +
      '<section class="card" style="flex:1 1 320px" aria-labelledby="rc"><div class="card-head"><h2 id="rc">Findings by rubric check</h2><a href="rubric.html">Rubric</a></div><div style="display:flex;flex-direction:column;gap:12px">' +
      cats.map(function (c) { return '<div class="hb"><span>' + CAT[c] + '</span><span class="bar"><span style="width:' + (cat[c] / cmax * 100) + '%;background:linear-gradient(90deg,var(--peri),var(--lav))"></span></span><b>' + cat[c] + "</b></div>"; }).join("") + "</div></section></div>" +
      '<div class="row"><section class="card" style="flex:2 1 560px;display:flex;flex-direction:column;gap:12px" aria-labelledby="fx"><div class="card-head" style="margin:0"><h2 id="fx">Next fix to review</h2><a href="review.html' + (next ? "?s=" + next.set.id : "") + '">Open</a></div>' +
      (next ? '<p class="eyebrow" style="color:var(--muted)">' + esc(next.set.name) + " · " + esc(next.story.id) + " · " + CAT[next.f.category] + "</p>" +
        '<p class="body" style="font-size:15px">' + (next.f.phrase ? mark(next.story.criteria.filter(function (c) { return c.toLowerCase().indexOf((next.f.phrase || "").toLowerCase().replace(/\.$/, "")) >= 0; })[0] || next.f.phrase, next.f.phrase) : esc(next.f.issue)) + "</p>" +
        '<div class="sugg"><b>Suggested:</b> ' + esc(next.f.suggested_rewrite) + "</div>" +
        '<div style="display:flex;gap:10px"><button type="button" class="btn btn-primary" data-d="accept">Accept</button><button type="button" class="btn btn-plain" data-d="reject">Reject</button></div>'
        : '<div class="callout ok"><p class="ct">All decided</p><p>You have accepted or rejected every suggestion in this browser.</p></div>') + "</section>" +
      '<section class="card" style="flex:1 1 320px;display:flex;flex-direction:column;gap:14px" aria-labelledby="mq"><div class="card-head" style="margin:0"><h2 id="mq">Model quality</h2><a href="' + SITE + 'projects/kit-results.html">How it\'s tested</a></div>' +
      '<div class="qrow2" style="grid-template-columns:118px minmax(0,1fr)"><b style="color:var(--ok-ink)">9–10/10</b><span>Planted flaws caught on held-out sets</span></div><div class="qrow2" style="grid-template-columns:118px minmax(0,1fr)"><b style="color:var(--waste-ink)">3.3</b><span>False alarms per run, down from 6.7</span></div><div class="qrow2" style="grid-template-columns:118px minmax(0,1fr)"><b style="color:var(--low-ink)">100%</b><span>Of changes made only when the author accepts</span></div><p class="note">Held-out invented story sets · 3 runs</p></section></div>';
    if (next) document.querySelectorAll("[data-d]").forEach(function (b) { b.onclick = function () { setDec(next.set.id, k(next.story, next.i), b.dataset.d); home(); }; });
  }

  // ---------- Review ----------
  function review() {
    var p = new URLSearchParams(location.search);
    var set = D.sets.filter(function (s) { return s.id === p.get("s"); })[0] || D.sets[0], view = "review";
    setup("review", '<a href="index.html">Home</a> / Review stories / ' + esc(set.name));
    document.getElementById("main").innerHTML =
      '<div class="pagehead"><div style="min-width:0"><p class="eyebrow">Review · saved results · rubric v2</p><h1 style="margin-top:2px">' + esc(set.name) + '</h1><p class="note" style="margin-top:4px">' + esc(set.context) + "</p></div>" +
      '<label class="note" style="display:flex;flex-direction:column;gap:4px">Story set (invented)<select class="select" id="pick">' + D.sets.map(function (s) { return '<option value="' + s.id + '"' + (s.id === set.id ? " selected" : "") + ">" + esc(s.name) + "</option>"; }).join("") + "</select></label></div>" +
      '<section class="card scorebar" aria-label="Quality score"><div><span class="note">Score now</span><b id="sb"></b></div><span class="arrow" aria-hidden="true">→</span><div><span class="note">With accepted fixes</span><b id="sa" style="color:var(--ok-ink)"></b></div>' +
      '<div style="flex:1 1 200px;min-width:0"><span class="bar" style="height:10px"><span id="barb" style="background:linear-gradient(90deg,var(--steel),var(--cer))"></span><span id="bara" style="background:var(--teal)"></span></span><p class="note" id="decn" style="margin-top:6px"></p></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:10px"><div class="seg" role="group" aria-label="View"><button type="button" id="v1">Review</button><button type="button" id="v2">Revised stories</button></div>' +
      '<button type="button" class="btn btn-plain" id="md">Download Markdown</button><button type="button" class="btn btn-plain" id="csv">Download CSV log</button><button type="button" class="btn btn-plain" id="rst">Reset</button></div></section>' +
      '<div id="stories" style="display:flex;flex-direction:column;gap:24px"></div>';
    function revised(s) {
      var d = decs()[set.id] || {}, crit = s.criteria.map(function (c) { return { text: c }; }), todo = [];
      s.findings.forEach(function (f, i) {
        if (d[k(s, i)] !== "accept") return;
        var rw = f.suggested_rewrite.replace(/^Add:\s*/, ""), ph = (f.phrase || "").trim().replace(/\.$/, "").toLowerCase();
        var j = ph ? crit.findIndex(function (c) { return c.text.toLowerCase().indexOf(ph) >= 0; }) : -1;
        if ((f.category === "ambiguous_term" || f.category === "untestable") && j >= 0) crit[j] = { text: rw, changed: true };
        else if (f.category === "missing_edge_case") crit.push({ text: rw, added: true });
        else todo.push(CAT[f.category] + ": " + rw);
      });
      return { crit: crit, todo: todo };
    }
    function render() {
      var d = decs()[set.id] || {}, b = setScore(set, false), a = setScore(set, true), vals = Object.keys(d).map(function (x) { return d[x]; });
      document.getElementById("sb").textContent = b; document.getElementById("sa").textContent = a;
      document.getElementById("barb").style.width = b + "%"; document.getElementById("bara").style.width = (a - b) + "%";
      document.getElementById("decn").textContent = vals.filter(function (x) { return x === "accept"; }).length + " accepted · " + vals.filter(function (x) { return x === "reject"; }).length + " rejected · " + (findings(set).length - vals.length) + " to decide";
      document.getElementById("v1").setAttribute("aria-pressed", view === "review"); document.getElementById("v2").setAttribute("aria-pressed", view !== "review");
      document.getElementById("stories").innerHTML = set.stories.map(function (s) {
        if (view !== "review") {
          var r = revised(s);
          return '<article class="card"><div class="card-head"><h2 style="font-size:17px">' + esc(s.id) + " · " + esc(s.title) + '</h2></div><p class="story">' + esc(s.story) + '</p><ul class="crit">' +
            r.crit.map(function (c) { return "<li" + (c.changed ? ' class="chg"' : c.added ? ' class="add"' : "") + ">" + esc(c.text) + (c.changed ? ' <span class="pill" style="background:rgba(46,196,182,.18);color:var(--ok-ink)">rewritten</span>' : c.added ? ' <span class="pill" style="background:rgba(145,142,244,.2);color:var(--low-ink)">added</span>' : "") + "</li>"; }).join("") + "</ul>" +
            (r.todo.length ? '<p class="mini" style="margin-top:12px">Still to do (your call)</p><ul class="crit">' + r.todo.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" : "") + "</article>";
        }
        var crit = s.criteria.map(function (c) { var hit = s.findings.filter(function (f) { return f.phrase && c.toLowerCase().indexOf(f.phrase.trim().replace(/\.$/, "").toLowerCase()) >= 0; })[0]; return "<li>" + (hit ? mark(c, hit.phrase) : esc(c)) + "</li>"; }).join("");
        var fs = s.findings.map(function (f, i) {
          var st = d[k(s, i)] || "";
          return '<div class="fd ' + st + '"><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">' + sevPill(f.severity) + "<b>" + CAT[f.category] + "</b>" + (st ? '<span class="pill" style="background:' + (st === "accept" ? "rgba(46,196,182,.18);color:var(--ok-ink)" : "var(--chip);color:var(--muted)") + '">' + (st === "accept" ? "✓ accepted" : "rejected") + "</span>" : "") + "</div>" +
            (f.phrase ? '<blockquote>' + esc(f.phrase) + "</blockquote>" : "") + '<p class="body" style="font-size:14px">' + esc(f.issue) + '</p><div class="sugg"><b>Suggested:</b> ' + esc(f.suggested_rewrite) + "</div>" +
            '<div style="display:flex;gap:10px"><button type="button" class="btn ' + (st === "accept" ? "btn-primary" : "btn-plain") + '" data-k="' + k(s, i) + '" data-d="accept" aria-pressed="' + (st === "accept") + '">Accept</button><button type="button" class="btn btn-plain" data-k="' + k(s, i) + '" data-d="reject" aria-pressed="' + (st === "reject") + '">Reject</button></div></div>';
        }).join("");
        return '<article class="card"><div class="card-head"><h2 style="font-size:17px">' + esc(s.id) + " · " + esc(s.title) + '</h2><span class="pill" style="background:var(--chip);color:var(--ink2)">score ' + storyScore(set.id, s, true) + '</span></div><p class="story">' + esc(s.story) + '</p><ul class="crit">' + crit + "</ul>" +
          (s.findings.length ? '<div style="display:flex;flex-direction:column;gap:12px;margin-top:14px">' + fs + "</div>" : '<div class="callout ok" style="margin-top:12px"><p class="ct" style="font-size:18px">No problems found</p><p>This story passed every rubric check.</p></div>') + "</article>";
      }).join("");
      document.querySelectorAll("button[data-k]").forEach(function (btn) {
        btn.onclick = function () { var cur = (decs()[set.id] || {})[btn.dataset.k]; setDec(set.id, btn.dataset.k, cur === btn.dataset.d ? null : btn.dataset.d); var y = window.scrollY; render(); window.scrollTo(0, y); refreshBadge(); };
      });
    }
    function download(name, text, type) { var u = URL.createObjectURL(new Blob([text], { type: type })), el = document.createElement("a"); el.href = u; el.download = name; document.body.appendChild(el); el.click(); el.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 1000); }
    document.getElementById("pick").onchange = function () { location.href = "review.html?s=" + this.value; };
    document.getElementById("v1").onclick = function () { view = "review"; render(); };
    document.getElementById("v2").onclick = function () { view = "revised"; render(); };
    document.getElementById("rst").onclick = function () { var d = decs(); delete d[set.id]; store.set(KEY, d); render(); refreshBadge(); };
    document.getElementById("md").onclick = function () {
      var lines = ["# " + set.name + ": revised stories", "", "_Invented story set. Suggestions applied only where the author accepted them. Independent portfolio project built with synthetic data._", ""];
      set.stories.forEach(function (s) { var r = revised(s); lines.push("## " + s.id + " · " + s.title, "", s.story, "", "Acceptance criteria:", ""); r.crit.forEach(function (c) { lines.push("- " + c.text); }); if (r.todo.length) { lines.push("", "Still to do:", ""); r.todo.forEach(function (t) { lines.push("- " + t); }); } lines.push(""); });
      download(set.id + "-revised.md", lines.join("\n"), "text/markdown");
    };
    document.getElementById("csv").onclick = function () {
      var d = decs()[set.id] || {}, q = function (x) { return '"' + String(x == null ? "" : x).replace(/"/g, '""') + '"'; };
      var rows = [["story", "severity", "check", "phrase", "suggested_rewrite", "decision"].join(",")];
      set.stories.forEach(function (s) { s.findings.forEach(function (f, i) { rows.push([s.id, f.severity, CAT[f.category], f.phrase, f.suggested_rewrite, d[k(s, i)] || "undecided"].map(q).join(",")); }); });
      download(set.id + "-review-log.csv", rows.join("\n"), "text/csv");
    };
    render();
  }

  // ---------- Rubric ----------
  function rubric() {
    setup("rubric", '<a href="index.html">Home</a> / Rubric');
    var F = allFindings(), ex = {};
    F.forEach(function (x) { if (!ex[x.f.category] && x.f.phrase) ex[x.f.category] = x; });
    var WHAT = {
      ambiguous_term: "Words a tester can't verify, such as fast, easy, appropriate or in a timely manner.",
      untestable: "No observable outcome, so pass or fail can't be decided.",
      missing_edge_case: "The happy path only: no empty, error, limit or permission cases.",
      not_gwt: "Not written as Given / When / Then, so the setup, action and result are unclear.",
      invest: "The story itself is too big, not independent or not valuable on its own."
    };
    document.getElementById("main").innerHTML =
      '<div class="pagehead"><div><h1>The rubric</h1><p>Five checks, each with a severity. The reviewer quotes the phrase at fault and suggests a rewrite; the author decides.</p></div></div>' +
      '<div class="rub">' + Object.keys(CAT).map(function (c) {
        var x = ex[c];
        return '<section class="card"><div class="card-head"><h2 style="font-size:18px">' + CAT[c] + '</h2><span class="note">' + F.filter(function (y) { return y.f.category === c; }).length + " found</span></div><p class=\"body\">" + WHAT[c] + "</p>" +
          (x ? '<p class="mini" style="margin-top:12px">Example from ' + esc(x.set.name) + "</p><blockquote>" + esc(x.f.phrase) + '</blockquote><div class="sugg"><b>Suggested:</b> ' + esc(x.f.suggested_rewrite) + "</div>" : "") + "</section>";
      }).join("") + "</div>" +
      '<section class="card"><div class="card-head"><h2>Scoring</h2></div><p class="body">Each story starts at 100. Every open finding subtracts 25 (high), 12 (medium) or 5 (low). Accepting a fix removes its penalty immediately, so authors see the effect of each decision.</p></section>';
  }

  window.AC = { start: function (page) {
    fetch(SITE + "assets/acceptance-criteria-reviewer/demo-data.json").then(function (r) { return r.json(); }).then(function (d) { D = d; ({ home: home, review: review, rubric: rubric })[page](); })
      .catch(function () { document.getElementById("app").innerHTML = '<p style="padding:32px">Could not load the saved reviews. Refresh the page to try again.</p>'; });
  } };
})();
