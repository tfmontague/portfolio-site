// Lean Waste Analyzer instant demo: saved results for 7 invented processes, no API calls.
(function () {
  var esc = PF.esc, icon = PF.icon, store = PF.store;
  var LIVE = "https://lean-waste-classifier.streamlit.app/";
  var SITE = "../../";
  var LABELS = ["Defects", "Overproduction", "Waiting", "Non-utilized talent", "Transportation", "Inventory", "Motion", "Extra-processing", "Value-adding"];
  var ACTION = { remove: "Removed", simplify: "Simplified", automate: "Automated", move: "Reassigned", keep: "Kept", combine: "Combined" };
  var KEY = "lwa.decisions";

  function decisions() { return store.get(KEY, {}) || {}; }
  function decide(pid, n, label) { var d = decisions(); d[pid] = d[pid] || {}; d[pid][n] = label; store.set(KEY, d); }

  function queueOf(data) {
    var q = [];
    data.processes.forEach(function (p) {
      p.labels.forEach(function (l) {
        if (l.confidence !== "high") {
          var s = p.steps.filter(function (x) { return x.n === l.n; })[0];
          q.push({ pid: p.id, proc: p.name, n: l.n, text: s.text, role: s.role, label: l.label, conf: l.confidence, runner: l.runner_up, why: l.rationale, fix: l.countermeasure });
        }
      });
    });
    var rank = { low: 0, medium: 1 };
    return q.sort(function (a, b) { return rank[a.conf] - rank[b.conf]; });
  }
  function openCount(q) { var d = decisions(); return q.filter(function (x) { return !(d[x.pid] && d[x.pid][x.n]); }).length; }

  function setup(active, crumb, data) {
    PF.frame({
      name: "Lean Waste Analyzer", mark: "LW", home: "index.html", site: SITE, role: "Lean reviewer",
      active: active, crumb: crumb, live: LIVE, liveLabel: "Run on your own process",
      nav: [
        { id: "home", label: "Home", icon: "home", href: "index.html" },
        { id: "analyses", label: "Analyses", icon: "list", href: "analysis.html" },
        { id: "review", label: "Review queue", icon: "check", href: "review.html", badge: openCount(queueOf(data)) },
        { id: "new", label: "New analysis", icon: "plus", href: LIVE, external: true },
        { id: "eval", label: "Evaluation", icon: "chart", href: SITE + "projects/kit-results.html" },
        { id: "card", label: "Model card", icon: "card", href: SITE + "projects/kit-model-card-lean-waste-analyzer.html" }
      ]
    });
  }
  function load() { return fetch("data.json").then(function (r) { return r.json(); }); }
  var isWaste = function (l) { return l !== "Value-adding"; };

  // ---------- Home ----------
  function home(data) {
    setup("home", "Home", data);
    var P = data.processes, q = queueOf(data), d = decisions();
    var steps = 0, waste = 0, hb = 0, ha = 0, passed = 0, vaRemoved = 0, held = 0, mix = {};
    P.forEach(function (p) {
      steps += p.steps.length; hb += p.guardrails.handoffsBefore; ha += p.guardrails.handoffsAfter;
      if (p.guardrails.passed) passed++; vaRemoved += p.guardrails.valueAddingRemoved; if (p.heldout) held++;
      p.labels.forEach(function (l) { if (isWaste(l.label)) { waste++; mix[l.label] = (mix[l.label] || 0) + 1; } });
    });
    var open = openCount(q), low = q.filter(function (x) { return x.conf === "low" && !(d[x.pid] && d[x.pid][x.n]); }).length;
    var kpi = function (cls, ic, val, label, sub, href) {
      return '<a class="kpi ' + cls + '" href="' + href + '" style="text-decoration:none"><span class="ico">' + icon(ic, 22) + '</span><dl class="txt" style="margin:0;display:flex;flex-direction:column"><dd class="val">' + val + "</dd><dt>" + label + '</dt><dd class="sub">' + sub + "</dd></dl></a>";
    };
    var kpis =
      kpi("k1", "M12 2l9 5-9 5-9-5 9-5zM3 12l9 5 9-5M3 17l9 5 9-5", P.length, "Processes analyzed", (P.length - held) + " tuning · " + held + " held-out", "analysis.html") +
      kpi("k2", "M12 3l10 18H2L12 3zM12 10v5M12 18h.01", waste + " / " + steps, "Steps with waste", Math.round(waste / steps * 100) + "% of all steps", "analysis.html") +
      kpi("k3", "M7 7h10l-3-3M17 17H7l3 3", hb + " → " + ha, "Handoffs", "−" + Math.round((1 - ha / hb) * 100) + "% if all fixes accepted", "analysis.html?view=future") +
      kpi("k4", "M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11", open, "Labels to review", open ? "Lowest confidence first" : "All reviewed", "review.html");

    var rows = P.map(function (p) {
      var w = p.labels.filter(function (l) { return isWaste(l.label); }).length, n = p.steps.length;
      var done = Object.keys(d[p.id] || {}).length;
      var st = !p.guardrails.passed ? ["Guardrail flag", "var(--lav)"] : done >= n ? ["Reviewed", "var(--teal)"] : done ? ["In review · " + done + "/" + n, "var(--blue)"] : ["Not started", "var(--muted)"];
      var wp = Math.round(w / n * 100);
      return '<a class="ra-row" href="analysis.html?p=' + p.id + '"><span class="ra-name">' + esc(p.name) + '</span><span class="ra-src">' + p.source + '</span>' +
        '<span class="ra-bar" title="' + w + " of " + n + ' steps carry waste"><span class="bar" aria-hidden="true" style="height:8px;flex:1"><span style="width:' + wp + '%;background:var(--cer)"></span><span style="width:' + (100 - wp) + '%;background:var(--sky)"></span></span><span class="sr-only">' + w + " of " + n + " steps carry waste</span><span>" + w + "/" + n + "</span></span>" +
        '<span class="ra-hand">' + p.guardrails.handoffsBefore + " → " + p.guardrails.handoffsAfter + '</span><span class="ra-st"><span class="dot" style="background:' + st[1] + '"></span>' + st[0] + "</span></a>";
    }).join("");
    var mixRows = Object.keys(mix).sort(function (a, b) { return mix[b] - mix[a]; }), max = mix[mixRows[0]];
    var mixHtml = mixRows.map(function (k) {
      return '<div class="mix"><span>' + k + '</span><span class="bar"><span style="width:' + Math.round(mix[k] / max * 100) + '%;background:linear-gradient(90deg,var(--peri),var(--lav))"></span></span><b>' + mix[k] + "</b></div>";
    }).join("");
    var byProc = {};
    q.forEach(function (x) { if (!(d[x.pid] && d[x.pid][x.n])) byProc[x.proc] = (byProc[x.proc] || 0) + 1; });
    var bp = Object.keys(byProc).sort(function (a, b) { return byProc[b] - byProc[a]; }).slice(0, 4), bmax = byProc[bp[0]] || 1;
    var lowPct = open ? Math.round(low / open * 100) : 0;
    var ring = function (v, label, pct, color, aria) {
      return '<div class="gauge"><div class="ring" role="img" aria-label="' + aria + '" style="width:104px;height:104px;background:conic-gradient(' + color + " 0 " + pct + "%, var(--track) " + pct + '% 100%)"><span style="width:82px;height:82px;font-family:var(--f-display);font-size:24px;font-weight:600">' + v + "</span></div><span>" + label + "</span></div>";
    };
    document.getElementById("main").innerHTML =
      '<div class="pagehead"><div><h1 style="font-size:32px">Welcome back, Demo User</h1><p>' + P.length + " invented processes · " + open + ' labels waiting for you</p></div><a class="btn btn-ghost" href="review.html" style="min-height:44px">Start reviewing →</a></div>' +
      '<div class="kpis">' + kpis + "</div>" +
      '<div class="row"><section class="card" style="flex:2 1 560px" aria-labelledby="ra"><div class="card-head"><h2 id="ra">Recent analyses</h2><a href="analysis.html">View all</a></div>' +
      '<div class="ra-row ra-headrow" aria-hidden="true"><span>Process</span><span>Input</span><span>Waste in steps</span><span>Handoffs</span><span>Status</span></div>' + rows +
      '<div class="legend"><span><i style="background:var(--cer)"></i>Waste</span><span><i style="background:var(--sky)"></i>Value-adding</span></div></section>' +
      '<section class="card" style="flex:1 1 320px" aria-labelledby="wm"><div class="card-head"><h2 id="wm">Waste by type</h2></div><div style="display:flex;flex-direction:column;gap:12px">' + mixHtml + "</div></section></div>" +
      '<div class="row"><section class="card" style="flex:1 1 420px" aria-labelledby="nr"><div class="card-head"><h2 id="nr">Review queue</h2><a href="review.html">Open</a></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:24px;align-items:center"><div class="ring" role="img" aria-label="' + open + " labels to review: " + low + " low and " + (open - low) + ' medium confidence" style="width:128px;height:128px;background:conic-gradient(var(--lav) 0 ' + lowPct + "%, var(--cer) " + lowPct + '% 100%)"><span style="width:100px;height:100px"><b style="font-family:var(--f-display);font-size:30px;line-height:1">' + open + '</b><small class="muted">to review</small></span></div>' +
      '<div style="flex:1 1 200px;min-width:0;display:flex;flex-direction:column;gap:8px"><div style="display:flex;gap:8px;margin-bottom:4px"><span class="pill" style="background:rgba(145,142,244,.2);color:var(--low-ink)">' + low + ' low</span><span class="pill" style="background:rgba(15,158,213,.16);color:var(--med-ink)">' + (open - low) + " medium</span></div>" +
      bp.map(function (k) { return '<div class="bp"><span>' + esc(k) + '</span><span class="bar" style="height:6px" aria-hidden="true"><span style="width:' + Math.round(byProc[k] / bmax * 100) + '%;background:var(--link)"></span></span><b>' + byProc[k] + "</b></div>"; }).join("") +
      (open ? "" : '<p class="note">Every label has been reviewed in this browser.</p>') + "</div></div></section>" +
      '<section class="card" style="flex:1 1 420px" aria-labelledby="mq"><div class="card-head"><h2 id="mq">Model quality</h2><a href="' + SITE + 'projects/kit-results.html">How it\'s tested</a></div>' +
      '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px">' +
      ring(data.evaluation.label_match, "Labels match the answer key", 95, "var(--teal)", "About 19 of 20 labels match the answer key") +
      ring(passed + "/" + P.length, "Processes pass every guardrail", Math.round(passed / P.length * 100), "var(--cer)", passed + " of " + P.length + " processes pass every guardrail") +
      ring(vaRemoved, "Value-adding steps removed", 100, "var(--lav)", vaRemoved + " value-adding steps removed") +
      '</div><p class="note" style="text-align:center;margin-top:14px">Evaluation on held-out invented processes · 3 runs · prompt ' + data.evaluation.prompt + "</p></section></div>";
  }

  // ---------- Analysis ----------
  function analysis(data) {
    var params = new URLSearchParams(location.search);
    var p = data.processes.filter(function (x) { return x.id === params.get("p"); })[0] || data.processes[0];
    setup("analyses", '<a href="index.html">Home</a> / <a href="analysis.html">Analyses</a> / ' + esc(p.name), data);
    var state = { view: params.get("view") === "future" ? "future" : "current", sel: (p.labels.filter(function (l) { return l.confidence !== "high"; })[0] || p.labels[0]).n, override: false };
    var roles = [];
    p.steps.forEach(function (s) { if (roles.indexOf(s.role) < 0) roles.push(s.role); });
    var lab = {}, chg = {};
    p.labels.forEach(function (l) { lab[l.n] = l; });
    p.changes.forEach(function (c) { chg[c.n] = c; });
    var N = p.steps.length, g = p.guardrails;
    var src = p.source === "Image" ? ' · <a href="https://github.com/tfmontague/lean-waste-classifier/blob/main/data/samples/purchase-request-map.png" target="_blank" rel="noopener">see the input map</a>' :
      p.source === "PDF" ? ' · <a href="https://github.com/tfmontague/lean-waste-classifier/blob/main/data/samples/vendor-setup-sop.pdf" target="_blank" rel="noopener">see the input PDF</a>' : "";
    var options = data.processes.map(function (x) { return '<option value="' + x.id + '"' + (x.id === p.id ? " selected" : "") + ">" + esc(x.name) + (x.heldout ? " (held-out)" : "") + "</option>"; }).join("");
    var stat = function (label, v, color) { return '<div class="stat"><dt>' + label + '</dt><dd style="color:' + (color || "var(--ink)") + '">' + v + "</dd></div>"; };

    function render() {
      var fut = state.view === "future", dec = decisions()[p.id] || {};
      var cols = "104px repeat(" + (N - 1) + ", minmax(128px, 1fr) 20px) minmax(128px, 1fr)";
      var lanes = roles.map(function (r, i) {
        var k = (i % 5) + 1;
        return '<div class="lane-title" style="grid-row:' + (i + 1) + ";background:linear-gradient(var(--l" + k + "bg),var(--l" + k + "bg)),var(--card);color:var(--l" + k + 'fg)">' + esc(r) + '</div><div class="lane-wash" aria-hidden="true" style="grid-row:' + (i + 1) + ";background:var(--l" + k + 'w)"></div>';
      }).join("");
      var links = "";
      for (var i = 0; i < N - 1; i++) {
        var a = p.steps[i], b = p.steps[i + 1], r1 = roles.indexOf(a.role) + 1, r2 = roles.indexOf(b.role) + 1;
        var top = Math.min(r1, r2), span = Math.abs(r1 - r2) + 1;
        var y1 = ((r1 - top + 0.5) / span * 100).toFixed(2), y2 = ((r2 - top + 0.5) / span * 100).toFixed(2);
        links += '<div class="link" aria-hidden="true" style="grid-column:' + (2 * a.n + 1) + ";grid-row:" + top + " / span " + span + '"><svg viewBox="0 0 20 100" preserveAspectRatio="none" width="20" height="100%"><path d="M0 ' + y1 + " H10 V" + y2 + ' H14" fill="none" stroke="#0F9ED5" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"></path></svg><span class="head" style="top:calc(' + y2 + '% - 5px)"></span></div>';
      }
      var cards = p.steps.map(function (s, idx) {
        var l = lab[s.n], c = chg[s.n] || { action: "keep" }, va = !isWaste(l.label), sel = s.n === state.sel;
        var removed = fut && c.action === "remove", changed = fut && !removed && c.action !== "keep";
        var tag = va ? "Value-adding" : l.label, tbg = va ? "rgba(152,185,242,.2)" : "rgba(15,158,213,.18)", tfg = va ? "var(--val-ink)" : "var(--waste-ink)";
        if (fut) { tag = ACTION[c.action] || c.action; tbg = changed ? "rgba(145,142,244,.2)" : removed ? "var(--chip)" : tbg; tfg = changed ? "var(--low-ink)" : removed ? "var(--muted)" : tfg; }
        if (dec[s.n]) tag = "✓ " + tag;
        var text = changed && c.new_text ? c.new_text : s.text;
        return '<button type="button" class="step' + (sel ? " sel" : "") + (removed ? " removed" : "") + '" data-n="' + s.n + '" aria-pressed="' + sel + '" title="' + esc(text) + '" style="grid-column:' + (2 * s.n) + ";grid-row:" + (roles.indexOf(s.role) + 1) + ";animation-delay:" + idx * 35 + 'ms">' +
          '<span class="sn">' + s.n + (s.kind === "decision" ? " · decision" : "") + '</span><span class="st">' + esc(text) + '</span><span class="tag" style="background:' + tbg + ";color:" + tfg + '">' + esc(tag) + "</span></button>";
      }).join("");
      var s = p.steps.filter(function (x) { return x.n === state.sel; })[0], l = lab[s.n], c = chg[s.n] || { action: "keep" }, mine = dec[s.n];
      var pills = LABELS.map(function (x) { var on = x === (mine || l.label); return '<button type="button" class="choice' + (on ? " on" : "") + '" data-label="' + x + '" aria-pressed="' + on + '">' + x + "</button>"; }).join("");
      var reviewed = Object.keys(dec).length;
      document.getElementById("map-title").textContent = fut ? "Future state · " + g.stepsAfter + " steps, " + g.handoffsAfter + " handoffs" : "Current state · " + g.stepsBefore + " steps, " + g.handoffsBefore + " handoffs";
      document.getElementById("vcur").setAttribute("aria-pressed", !fut);
      document.getElementById("vfut").setAttribute("aria-pressed", fut);
      document.getElementById("legend").innerHTML = fut ?
        '<span><i style="background:var(--lav)"></i>Changed</span><span><i style="background:var(--muted)"></i>Removed</span><span><i style="background:var(--sky)"></i>Kept</span>' :
        '<span><i style="background:var(--cer)"></i>Waste</span><span><i style="background:var(--sky)"></i>Value-adding</span>';
      document.getElementById("grid").style.gridTemplateColumns = cols; document.getElementById("grid").style.minWidth = (104 + N * 128 + (N - 1) * 20) + "px";
      document.getElementById("grid").innerHTML = lanes + links + cards;
      document.getElementById("summary").innerHTML = fut ? '<p style="margin:0;color:var(--ink2)"><b style="color:var(--ink)">Proposed future state.</b> ' + esc(p.summary) + "</p>" +
        (p.newSteps.length ? '<p class="note" style="margin-top:6px">New step: ' + p.newSteps.map(function (n) { return esc(n.text) + " (" + esc(n.role) + ")"; }).join("; ") + "</p>" : "") : "";
      document.getElementById("insp").innerHTML =
        '<div style="flex:1 1 320px;min-width:0;display:flex;flex-direction:column;gap:10px"><p class="eyebrow" style="color:var(--muted)">Step ' + s.n + " · " + esc(s.role) + '</p><p style="margin:0;font-size:15px;color:var(--ink)">' + esc(s.text) + "</p>" +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center"><span style="font-family:var(--f-display);font-size:24px;font-weight:600;color:' + (isWaste(l.label) ? "var(--waste-ink)" : "var(--val-ink)") + '">' + esc(l.label) + '</span><span class="pill" style="border:1px solid var(--line2);color:var(--ink2);font-weight:500">' + l.confidence + ' confidence</span><span class="note">Runner-up: ' + esc(l.runner_up) + "</span></div>" +
        (fut && c.action !== "keep" ? '<p style="margin:0;font-size:14px;color:var(--ink2)"><b style="color:var(--low-ink)">' + (ACTION[c.action] || c.action) + ":</b> " + esc(c.new_text || c.rationale) + "</p>" : "") + "</div>" +
        '<div style="flex:2 1 460px;min-width:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:20px"><div><h3 class="mini">Why</h3><p class="body">' + esc(l.rationale) + '</p></div><div><h3 class="mini">Suggested countermeasure</h3><p class="body">' + esc(l.countermeasure) + "</p></div></div>" +
        '<div style="flex:1 1 220px;min-width:0;display:flex;flex-direction:column;gap:10px"><p class="note">Reviewed ' + reviewed + " of " + N + "</p>" +
        '<button type="button" class="btn btn-primary" id="accept">' + (mine ? (mine === l.label ? "Accepted ✓" : "Overridden: " + esc(mine)) : "Accept label") + "</button>" +
        '<button type="button" class="btn btn-plain" id="ovr" aria-expanded="' + state.override + '">Override label</button></div>' +
        (state.override ? '<div style="flex:1 1 100%;display:flex;flex-wrap:wrap;gap:8px" role="group" aria-label="Choose a label">' + pills + "</div>" : "");
      document.querySelectorAll(".step").forEach(function (b) { b.onclick = function () { state.sel = +b.dataset.n; state.override = false; render(); }; });
      document.getElementById("accept").onclick = function () { decide(p.id, s.n, mine || l.label); next(); };
      document.getElementById("ovr").onclick = function () { state.override = !state.override; render(); };
      document.querySelectorAll(".choice").forEach(function (b) { b.onclick = function () { decide(p.id, s.n, b.dataset.label); state.override = false; render(); refreshBadge(); }; });
    }
    function next() {
      var dec = decisions()[p.id] || {};
      var nx = p.steps.filter(function (x) { return !dec[x.n]; })[0];
      if (nx) state.sel = nx.n;
      render(); refreshBadge();
    }
    function refreshBadge() { var b = document.querySelector('[data-badge="review"]'); if (b) b.textContent = openCount(queueOf(data)); }

    document.getElementById("main").innerHTML =
      '<div class="pagehead"><div style="min-width:0"><p class="eyebrow">Analysis · ' + p.source.toLowerCase() + " input · prompt " + data.evaluation.prompt + (p.heldout ? " · held-out" : "") + '</p><h1 style="margin-top:2px">' + esc(p.name) + '</h1><p class="note" style="margin-top:4px">Invented process' + src + "</p></div>" +
      '<dl class="stats">' + stat("Steps", g.stepsBefore + " → " + g.stepsAfter) + stat("With waste", p.labels.filter(function (l) { return isWaste(l.label); }).length, "var(--waste-ink)") + stat("Handoffs", g.handoffsBefore + " → " + g.handoffsAfter, "var(--ok-ink)") + stat("Guardrails", g.passed ? "All passed" : "Flagged", g.passed ? "var(--ok-ink)" : "var(--low-ink)") + "</dl></div>" +
      '<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center"><label for="proc" class="note">Process (invented)</label><select id="proc" class="select">' + options + '</select>' +
      '<div class="seg" role="group" aria-label="View"><button type="button" id="vcur">Current state</button><button type="button" id="vfut">Future state</button></div></div>' +
      '<section class="card" aria-label="Swimlane map" style="padding:18px"><div class="card-head" style="flex-wrap:wrap"><h2 id="map-title"></h2><div class="legend" id="legend" style="margin:0"></div></div>' +
      '<p class="note" id="scrollhint" style="margin:-4px 0 10px">Scroll sideways to see every step →</p><div style="overflow-x:auto" id="mapbox"><div id="grid" class="map"></div></div><div id="summary" style="margin-top:12px"></div></section>' +
      '<section class="card insp" id="insp" aria-label="Selected step" aria-live="polite"></section>';
    document.getElementById("proc").onchange = function () { location.href = "analysis.html?p=" + this.value + (state.view === "future" ? "&view=future" : ""); };
    document.getElementById("vcur").onclick = function () { state.view = "current"; render(); };
    document.getElementById("vfut").onclick = function () { state.view = "future"; render(); };
    render();
    var hint = function () { var bx = document.getElementById("mapbox"); document.getElementById("scrollhint").style.display = bx.scrollWidth > bx.clientWidth + 4 ? "" : "none"; };
    hint(); window.addEventListener("resize", hint);
  }

  // ---------- Review queue ----------
  function review(data) {
    setup("review", '<a href="index.html">Home</a> / Review queue', data);
    var Q = queueOf(data), d0 = decisions();
    var state = { sel: Math.max(0, Q.findIndex(function (x) { return !(d0[x.pid] && d0[x.pid][x.n]); })), pick: null };
    document.getElementById("main").innerHTML =
      '<div class="pagehead"><div><h1>Review queue</h1><p>Labels the AI was least sure about, lowest confidence first. You make the final call.</p></div>' +
      '<div style="min-width:260px;display:flex;flex-direction:column;gap:6px"><span class="note" id="prog-t"></span><span class="bar" style="height:8px"><span id="prog" style="background:var(--teal)"></span></span></div></div>' +
      '<div class="row" style="align-items:flex-start"><section class="card qlist" aria-label="Queue" id="qlist"></section><section class="card" id="panel" aria-live="polite" style="flex:2 1 520px;display:flex;flex-direction:column;gap:16px"></section></div>';
    function render() {
      var d = decisions(), done = Q.filter(function (x) { return d[x.pid] && d[x.pid][x.n]; }).length;
      document.getElementById("prog-t").textContent = done + " of " + Q.length + " reviewed";
      document.getElementById("prog").style.width = Math.round(done / Q.length * 100) + "%";
      document.getElementById("qlist").innerHTML = Q.map(function (q, i) {
        var mine = d[q.pid] && d[q.pid][q.n], sel = i === state.sel;
        var status = mine ? "✓ " + (mine === q.label ? "Accepted" : "Overridden") : q.conf;
        var bg = mine ? "rgba(46,196,182,.18)" : q.conf === "low" ? "rgba(145,142,244,.2)" : "rgba(15,158,213,.16)";
        var fg = mine ? "var(--ok-ink)" : q.conf === "low" ? "var(--low-ink)" : "var(--med-ink)";
        return '<button type="button" class="qrow' + (sel ? " sel" : "") + (i % 2 ? " odd" : "") + '" data-i="' + i + '" aria-pressed="' + sel + '"><span class="qt">' + esc(q.text) + '</span><span class="pill" style="background:' + bg + ";color:" + fg + '">' + status + '</span><span class="note">' + esc(q.proc) + " · step " + q.n + "</span></button>";
      }).join("");
      var q = Q[state.sel], mine = d[q.pid] && d[q.pid][q.n], chosen = state.pick || mine || q.label, va = !isWaste(q.label);
      document.getElementById("panel").innerHTML =
        '<p class="eyebrow" style="color:var(--muted)">' + esc(q.proc) + " · step " + q.n + " · " + esc(q.role) + '</p><p style="margin:0;font-size:19px;line-height:1.45;color:var(--ink)">' + esc(q.text) + "</p>" +
        '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px"><div class="lcard" style="background:' + (va ? "rgba(46,196,182,.14)" : "rgba(15,158,213,.14)") + ";border:1px solid " + (va ? "rgba(46,196,182,.45)" : "rgba(15,158,213,.45)") + '"><p class="note" style="color:var(--ink2)">AI label · ' + q.conf + ' confidence</p><p class="lv" style="color:' + (va ? "var(--ok-ink)" : "var(--waste-ink)") + '">' + esc(q.label) + "</p></div>" +
        '<div class="lcard" style="background:var(--well);border:1px dashed var(--line2)"><p class="note">Runner-up</p><p class="lv" style="color:var(--ink2)">' + esc(q.runner) + "</p></div></div>" +
        '<div><h3 class="mini">Why the AI chose it</h3><p class="body">' + esc(q.why) + '</p></div><div><h3 class="mini">Suggested countermeasure</h3><p class="body">' + esc(q.fix) + "</p></div>" +
        '<fieldset style="margin:0;padding:0;border:0"><legend class="mini" style="margin-bottom:8px">Your label</legend><div style="display:flex;flex-wrap:wrap;gap:8px">' +
        LABELS.map(function (x) { var on = x === chosen; return '<button type="button" class="choice' + (on ? " on" : "") + '" data-label="' + x + '" aria-pressed="' + on + '">' + x + "</button>"; }).join("") + "</div></fieldset>" +
        '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center"><button type="button" class="btn btn-primary" id="save" style="min-height:44px">' + (chosen === q.label ? "Accept AI label" : "Save override: " + esc(chosen)) + '</button><button type="button" class="btn btn-plain" id="skip" style="min-height:44px">Skip</button>' +
        '<a class="note" href="analysis.html?p=' + q.pid + '">See it on the process map</a></div><p class="note">Decisions are saved in this browser only.</p>';
      document.querySelectorAll(".qrow").forEach(function (b) { b.onclick = function () { state.sel = +b.dataset.i; state.pick = null; render(); }; });
      document.querySelectorAll(".choice").forEach(function (b) { b.onclick = function () { state.pick = b.dataset.label; render(); }; });
      document.getElementById("save").onclick = function () { decide(q.pid, q.n, chosen); state.pick = null; state.sel = Math.min(state.sel + 1, Q.length - 1); render(); var bd = document.querySelector('[data-badge="review"]'); if (bd) bd.textContent = openCount(Q); };
      document.getElementById("skip").onclick = function () { state.pick = null; state.sel = Math.min(state.sel + 1, Q.length - 1); render(); };
    }
    render();
  }

  window.LWA = { start: function (page) { load().then(function (data) { ({ home: home, analysis: analysis, review: review })[page](data); }).catch(function () {
    document.getElementById("main") ? document.getElementById("main").innerHTML = '<p>Could not load the saved results. Refresh the page to try again.</p>' : document.getElementById("app").innerHTML = '<p style="padding:32px">Could not load the saved results. Refresh the page to try again.</p>';
  }); } };
})();
