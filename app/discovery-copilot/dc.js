// Discovery Copilot instant demo: replays saved interviews with 5 invented clients. No API calls.
(function () {
  var esc = PF.esc, icon = PF.icon;
  var LIVE = "https://discovery-copilot.streamlit.app/";
  var SITE = "../../";
  var DOMAINS = ["Scope & goals", "Integrations", "Data & compliance", "Stakeholders & governance", "Timeline & resourcing", "Change readiness & training"];
  var SHORT = { "Scope & goals": "Scope", "Integrations": "Integrations", "Data & compliance": "Data", "Stakeholders & governance": "Stakeholders", "Timeline & resourcing": "Timeline", "Change readiness & training": "Change" };
  var SEV = { high: 0, medium: 1, low: 2 };
  var D;

  function final(c) { return c.steps[c.steps.length - 1]; }
  function avg(c) { var s = final(c).domain_scores; return s.reduce(function (a, d) { return a + d.risk; }, 0) / s.length; }
  function heat(v) { return v >= 5 ? ["#918EF4", "#0B1430"] : v >= 4 ? ["#0F9ED5", "#FFFFFF"] : v >= 3 ? ["rgba(15,158,213,.35)", "var(--ink)"] : ["rgba(46,196,182,.2)", "var(--ink)"]; }
  function barColor(v) { return v >= 5 ? "#918EF4" : v >= 4 ? "#0F9ED5" : v >= 3 ? "#6F9CEB" : "#2EC4B6"; }
  function sevPill(s) {
    var c = s === "high" ? ["rgba(145,142,244,.2)", "var(--low-ink)"] : s === "medium" ? ["rgba(15,158,213,.16)", "var(--med-ink)"] : ["var(--chip)", "var(--ink2)"];
    return '<span class="pill" style="background:' + c[0] + ";color:" + c[1] + '">' + s + "</span>";
  }
  function allRisks() {
    var out = [];
    D.clients.forEach(function (c) { final(c).top_risks.forEach(function (r) { out.push(Object.assign({ client: c.name, cid: c.id }, r)); }); });
    return out.sort(function (a, b) { return SEV[a.severity] - SEV[b.severity]; });
  }

  function setup(active, crumb) {
    PF.frame({
      name: "Discovery Copilot", mark: "DC", home: "index.html", site: SITE, role: "Implementation lead",
      active: active, crumb: crumb, live: LIVE, liveLabel: "Run your own interview",
      nav: [
        { id: "home", label: "Home", icon: "home", href: "index.html" },
        { id: "interviews", label: "Interviews", icon: "list", href: "interview.html" },
        { id: "risks", label: "Risk register", icon: "M12 3l10 18H2L12 3zM12 10v5M12 18h.01", href: "risks.html" },
        { id: "plans", label: "Kickoff plans", icon: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5", href: "plans.html" },
        { id: "eval", label: "Evaluation", icon: "chart", href: SITE + "projects/kit-results.html" },
        { id: "card", label: "Model card", icon: "card", href: SITE + "projects/kit-model-card-discovery-copilot.html" }
      ]
    });
  }
  var kpi = function (cls, ic, val, lab, sub, href) {
    return '<a class="kpi ' + cls + '" href="' + href + '" style="text-decoration:none"><span class="ico">' + icon(ic, 22) + '</span><dl class="txt" style="margin:0;display:flex;flex-direction:column"><dd class="val">' + val + "</dd><dt>" + lab + '</dt><dd class="sub">' + sub + "</dd></dl></a>";
  };

  // ---------- Home ----------
  function home() {
    setup("home", "Home");
    var C = D.clients, risks = allRisks(), high = risks.filter(function (r) { return r.severity === "high"; });
    var dom = DOMAINS.map(function (d) {
      var v = C.reduce(function (a, c) { return a + final(c).domain_scores.filter(function (x) { return x.domain === d; })[0].risk; }, 0) / C.length;
      return [d, v];
    });
    var worst = dom.slice().sort(function (a, b) { return b[1] - a[1]; })[0];
    var held = C.filter(function (c) { return c.heldout; }).length;
    var plans = C.filter(function (c) { return (final(c).kickoff_plan || []).length; }).length;
    var grid = '<div class="hm" role="table" aria-label="Risk score from 1 to 5 by client and domain"><div class="hm-row hm-head" role="row"><span role="columnheader">Client</span>' + DOMAINS.map(function (d) { return '<span role="columnheader">' + SHORT[d] + "</span>"; }).join("") + '<span role="columnheader">Avg</span></div>' +
      C.map(function (c) {
        var s = final(c).domain_scores;
        return '<a class="hm-row" role="row" href="interview.html?c=' + c.id + '"><span role="rowheader"><b>' + esc(c.name) + "</b><small>" + (c.heldout ? "Held-out client" : "Tuning client") + "</small></span>" +
          DOMAINS.map(function (d) { var v = s.filter(function (x) { return x.domain === d; })[0].risk, h = heat(v); return '<span role="cell" class="hm-cell" style="background:' + h[0] + ";color:" + h[1] + '" title="' + esc(d) + ": " + v + ' of 5">' + v + "</span>"; }).join("") +
          '<span role="cell" class="hm-avg">' + avg(c).toFixed(1) + "</span></a>";
      }).join("") + "</div>";
    var b = C[0], plan = (final(b).kickoff_plan || []).slice(0, 3);
    document.getElementById("main").innerHTML =
      '<div class="pagehead"><div><h1 style="font-size:32px">Welcome back, Demo User</h1><p>' + C.length + " invented clients · " + risks.length + " top risks · " + plans + ' kickoff plans drafted</p></div><a class="btn btn-ghost" href="interview.html" style="min-height:44px">Replay an interview →</a></div>' +
      '<div class="kpis">' +
      kpi("k1", "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8", C.length, "Clients interviewed", (C.length - held) + " tuning · " + held + " held-out", "interview.html") +
      kpi("k2", "M12 3l10 18H2L12 3zM12 10v5M12 18h.01", high.length, "High-severity risks", "of " + risks.length + " top risks", "risks.html") +
      kpi("k3", "M3 3v18h18M7 15l4-4 3 3 5-6", worst[1].toFixed(1) + " / 5", "Riskiest domain", worst[0], "risks.html") +
      kpi("k4", "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5", plans + " of " + C.length, "Kickoff plans drafted", "Ready for review", "plans.html") + "</div>" +
      '<div class="row"><section class="card" style="flex:2 1 620px" aria-labelledby="cl"><div class="card-head"><h2 id="cl">Client risk by domain</h2><a href="interview.html">Replay interviews</a></div><div style="overflow-x:auto">' + grid + "</div>" +
      '<div class="scale"><span>Risk 1</span><i></i><span>5</span></div></section>' +
      '<section class="card" style="flex:1 1 340px;display:flex;flex-direction:column;gap:10px" aria-labelledby="tr"><div class="card-head" style="margin:0"><h2 id="tr">Top risks</h2><a href="risks.html">Risk register</a></div>' +
      high.slice(0, 5).map(function (r) { return '<a class="rk" href="interview.html?c=' + r.cid + '&step=end"><span>' + esc(r.risk) + "</span>" + sevPill(r.severity) + '<small>' + esc(r.client.split(" ")[0]) + " · " + esc(SHORT[r.domain] || r.domain) + "</small></a>"; }).join("") + "</section></div>" +
      '<div class="row"><section class="card" style="flex:1 1 380px" aria-labelledby="dm"><div class="card-head"><h2 id="dm">Average risk by domain</h2></div><div style="display:flex;flex-direction:column;gap:12px">' +
      dom.map(function (d) { return '<div class="hb" style="grid-template-columns:190px minmax(0,1fr) 34px"><span>' + d[0] + '</span><span class="bar"><span style="width:' + (d[1] / 5 * 100) + '%;background:linear-gradient(90deg,var(--peri),var(--lav))"></span></span><b>' + d[1].toFixed(1) + "</b></div>"; }).join("") + "</div></section>" +
      '<section class="card" style="flex:1 1 320px;display:flex;flex-direction:column;gap:12px" aria-labelledby="kp"><div class="card-head" style="margin:0"><h2 id="kp">Kickoff plan · ' + esc(b.name.split(" ")[0]) + '</h2><a href="plans.html">All plans</a></div>' +
      plan.map(function (p) { return '<div class="kp"><span>' + esc(p.week) + "</span><span>" + esc(p.action) + "</span></div>"; }).join("") + "</section>" +
      '<section class="card" style="flex:1 1 320px;display:flex;flex-direction:column;gap:14px" aria-labelledby="mq"><div class="card-head" style="margin:0"><h2 id="mq">Model quality</h2><a href="' + SITE + 'projects/kit-results.html">How it\'s tested</a></div>' +
      '<div class="qrow2"><b style="color:var(--ok-ink)">11/11</b><span>Planted risks found on tuning clients</span></div><div class="qrow2"><b style="color:var(--low-ink)">5/6</b><span>On held-out clients, same as v1</span></div><div class="qrow2"><b>17/17</b><span>AI judge verdicts a person agreed with</span></div><p class="note">Evaluation on invented clients</p></section></div>';
  }

  // ---------- Interview replay ----------
  function interview() {
    var p = new URLSearchParams(location.search);
    var c = D.clients.filter(function (x) { return x.id === p.get("c"); })[0] || D.clients[0];
    var n = c.turns.length, step = p.get("step") === "end" ? n : 0, timer = null;
    setup("interviews", '<a href="index.html">Home</a> / <a href="interview.html">Interviews</a> / ' + esc(c.name));
    document.getElementById("main").innerHTML =
      '<div class="pagehead"><div style="min-width:0"><p class="eyebrow">Interview replay · saved results · ' + (c.heldout ? "held-out client" : "tuning client") + '</p><h1 style="margin-top:2px">' + esc(c.name) + '</h1><p class="note" style="margin-top:4px">' + esc(c.profile) + " Interviewee: " + esc(c.role) + ".</p></div>" +
      '<label class="note" style="display:flex;flex-direction:column;gap:4px">Client (invented)<select class="select" id="pick">' + D.clients.map(function (x) { return '<option value="' + x.id + '"' + (x.id === c.id ? " selected" : "") + ">" + esc(x.name) + (x.heldout ? " (held-out)" : "") + "</option>"; }).join("") + "</select></label></div>" +
      '<div class="player card" style="padding:14px 18px"><button type="button" class="btn btn-plain" id="prev" aria-label="Previous answer">←</button><button type="button" class="btn btn-primary" id="play" style="min-width:110px"></button><button type="button" class="btn btn-plain" id="nxt">Next answer →</button>' +
      '<label class="sr-only" for="scrub">Answers shown</label><input type="range" id="scrub" min="0" max="' + n + '" style="flex:1 1 200px;accent-color:#306BAC"><span class="note" id="pos" style="min-width:90px;text-align:right"></span></div>' +
      '<div class="row" style="align-items:flex-start"><section class="card" style="flex:1 1 460px" aria-label="Interview"><div class="card-head"><h2>Conversation</h2></div><div id="chat" class="chat" aria-live="polite"></div></section>' +
      '<div style="flex:1 1 420px;min-width:0;display:flex;flex-direction:column;gap:24px"><section class="card" aria-labelledby="rs"><div class="card-head"><h2 id="rs">Live risk summary</h2><span class="note" id="conf-note"></span></div><div id="doms" style="display:flex;flex-direction:column;gap:14px"></div></section>' +
      '<section class="card" aria-labelledby="tr2" id="risk-card"><div class="card-head"><h2 id="tr2">Top risks so far</h2></div><div id="risks" style="display:flex;flex-direction:column;gap:10px"></div></section></div></div>' +
      '<section class="card" id="plan-card" aria-labelledby="pl" hidden><div class="card-head"><h2 id="pl">Draft kickoff plan</h2><button type="button" class="btn btn-plain" id="md">Download as Markdown</button></div><p class="note" style="margin:-4px 0 10px">A draft for the implementation lead to review and edit before it is shared.</p><div style="overflow-x:auto"><table class="tbl"><thead><tr><th scope="col">When</th><th scope="col">Action</th><th scope="col">Owner</th></tr></thead><tbody id="plan"></tbody></table></div></section>';
    function assess() { return step >= n ? final(c) : c.steps[step]; }
    function render() {
      var a = assess();
      document.getElementById("scrub").value = step;
      document.getElementById("pos").textContent = step + " of " + n + " answers";
      document.getElementById("prev").disabled = step === 0;
      document.getElementById("nxt").disabled = step === n;
      document.getElementById("play").textContent = timer ? "Pause" : step === n ? "Replay" : step ? "Resume" : "Play";
      var html = "";
      c.turns.slice(0, step).forEach(function (t, i) {
        html += '<div class="msg q"><span class="tagq">Q' + (i + 1) + " · " + esc(t.domain) + "</span>" + esc(t.question) + ((c.steps[i].next_question || {}).why ? '<span class="why2">Why this question: ' + esc(c.steps[i].next_question.why) + "</span>" : "") + "</div>";
        html += '<div class="msg a"><span class="tagq">' + esc(c.role) + "</span>" + esc(t.answer) + "</div>";
      });
      if (step < n && a.next_question) html += '<div class="msg q next"><span class="tagq">Next question · ' + esc(a.next_question.domain) + "</span>" + esc(a.next_question.text) + "</div>";
      if (step === n) html += '<div class="done">Interview complete. The risk summary and kickoff plan are ready for review.</div>';
      if (!step) html = '<p class="note">Press Play to replay the interview. The risk summary on the right updates after each answer.</p>' + html;
      var chat = document.getElementById("chat"); chat.innerHTML = html; chat.scrollTop = chat.scrollHeight;
      var sc = {}; (a.domain_scores || []).forEach(function (d) { sc[d.domain] = d; });
      document.getElementById("conf-note").textContent = step ? "Faded bars = low confidence" : "Everything starts at 3 until evidence comes in";
      document.getElementById("doms").innerHTML = DOMAINS.map(function (d) {
        var x = sc[d] || { risk: 3, confidence: "low", evidence: "Not discussed yet." }, r = +x.risk || 3;
        return '<div><div class="dtop"><b>' + esc(d) + "</b><span>" + r + "/5 · " + esc(x.confidence) + '</span></div><span class="bar" role="img" aria-label="' + esc(d) + " risk " + r + ' of 5" style="height:10px;margin:6px 0"><span style="width:' + r * 20 + "%;background:" + barColor(r) + ";opacity:" + (x.confidence === "low" ? 0.45 : 1) + ';transition:width .4s ease"></span></span><p class="note" style="font-size:13px">' + esc(x.evidence) + "</p></div>";
      }).join("");
      var rk = a.top_risks || [];
      document.getElementById("risk-card").hidden = !rk.length;
      document.getElementById("risks").innerHTML = rk.map(function (r) { return '<div class="rk2"><div style="display:flex;justify-content:space-between;gap:10px"><b>' + esc(r.risk) + "</b>" + sevPill(r.severity) + '</div><p class="note" style="font-size:13px;margin-top:4px">' + esc(r.domain) + " · Mitigation: " + esc(r.mitigation) + "</p></div>"; }).join("");
      var pl = step === n ? (a.kickoff_plan || []) : [];
      document.getElementById("plan-card").hidden = !pl.length;
      document.getElementById("plan").innerHTML = pl.map(function (x) { return '<tr><td style="white-space:nowrap">' + esc(x.week) + "</td><td>" + esc(x.action) + "</td><td>" + esc(x.owner) + "</td></tr>"; }).join("");
    }
    function stop() { clearInterval(timer); timer = null; }
    document.getElementById("pick").onchange = function () { location.href = "interview.html?c=" + this.value; };
    document.getElementById("prev").onclick = function () { stop(); step = Math.max(0, step - 1); render(); };
    document.getElementById("nxt").onclick = function () { stop(); step = Math.min(n, step + 1); render(); };
    document.getElementById("scrub").oninput = function () { stop(); step = +this.value; render(); };
    document.getElementById("play").onclick = function () {
      if (timer) { stop(); render(); return; }
      if (step === n) step = 0;
      var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce) { step = n; render(); return; }
      step++; timer = setInterval(function () { if (step >= n) { stop(); render(); return; } step++; render(); }, 2200); render();
    };
    document.getElementById("md").onclick = function () {
      var a = final(c), lines = ["# Discovery summary: " + c.name, "", "_Invented client. Draft for review. " + "Independent portfolio project built with synthetic data._", "", "## Risk by domain", ""];
      a.domain_scores.forEach(function (d) { lines.push("- **" + d.domain + "**: " + d.risk + "/5 (" + d.confidence + "). " + d.evidence); });
      lines.push("", "## Top risks", ""); a.top_risks.forEach(function (r, i) { lines.push((i + 1) + ". **" + r.risk + "** (" + r.severity + ", " + r.domain + "). Mitigation: " + r.mitigation); });
      lines.push("", "## Draft kickoff plan", "", "| When | Action | Owner |", "| --- | --- | --- |"); (a.kickoff_plan || []).forEach(function (x) { lines.push("| " + x.week + " | " + x.action + " | " + x.owner + " |"); });
      var blob = new Blob([lines.join("\n")], { type: "text/markdown" }), u = URL.createObjectURL(blob), el = document.createElement("a");
      el.href = u; el.download = "discovery-" + c.id + ".md"; document.body.appendChild(el); el.click(); el.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 1000);
    };
    render();
  }

  // ---------- Risk register ----------
  function risks() {
    setup("risks", '<a href="index.html">Home</a> / Risk register');
    var R = allRisks(), f = { sev: "all", client: "all" };
    document.getElementById("main").innerHTML =
      '<div class="pagehead"><div><h1>Risk register</h1><p>The top risks from every interview, with the client\'s own words as evidence.</p></div></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center"><div class="seg" role="group" aria-label="Severity" id="sev">' + ["all", "high", "medium", "low"].map(function (s) { return '<button type="button" data-s="' + s + '">' + (s === "all" ? "All" : s[0].toUpperCase() + s.slice(1)) + "</button>"; }).join("") + "</div>" +
      '<label class="note" for="cf">Client</label><select class="select" id="cf"><option value="all">All clients</option>' + D.clients.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + "</option>"; }).join("") + '</select><span class="note" id="cnt"></span></div>' +
      '<section class="card" aria-label="Risks"><div id="list" style="display:flex;flex-direction:column"></div></section>';
    function render() {
      var rows = R.filter(function (r) { return (f.sev === "all" || r.severity === f.sev) && (f.client === "all" || r.cid === f.client); });
      document.querySelectorAll("#sev button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.s === f.sev); });
      document.getElementById("cnt").textContent = rows.length + " risks";
      document.getElementById("list").innerHTML = rows.map(function (r, i) {
        return '<div class="reg' + (i % 2 ? " odd" : "") + '"><div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px"><b>' + esc(r.risk) + "</b>" + sevPill(r.severity) + '</div><p class="note" style="margin-top:2px">' + esc(r.client) + " · " + esc(r.domain) + '</p><p class="body" style="font-size:14px;margin-top:6px"><b style="color:var(--ink)">Evidence:</b> ' + esc(r.evidence) + '</p><p class="body" style="font-size:14px;margin-top:4px"><b style="color:var(--ok-ink)">Mitigation:</b> ' + esc(r.mitigation) + "</p></div>";
      }).join("") || '<p class="note">No risks match these filters.</p>';
    }
    document.querySelectorAll("#sev button").forEach(function (b) { b.onclick = function () { f.sev = b.dataset.s; render(); }; });
    document.getElementById("cf").onchange = function () { f.client = this.value; render(); };
    render();
  }

  // ---------- Kickoff plans ----------
  function plans() {
    setup("plans", '<a href="index.html">Home</a> / Kickoff plans');
    document.getElementById("main").innerHTML =
      '<div class="pagehead"><div><h1>Kickoff plans</h1><p>Drafts for the implementation lead to review. Each one answers the risks the interview found.</p></div></div>' +
      D.clients.map(function (c) {
        var pl = final(c).kickoff_plan || [];
        return '<section class="card" aria-label="' + esc(c.name) + '"><div class="card-head"><h2>' + esc(c.name) + '</h2><a href="interview.html?c=' + c.id + '&step=end">See the interview</a></div><div style="overflow-x:auto"><table class="tbl"><thead><tr><th scope="col">When</th><th scope="col">Action</th><th scope="col">Owner</th></tr></thead><tbody>' +
          pl.map(function (x) { return '<tr><td style="white-space:nowrap">' + esc(x.week) + "</td><td>" + esc(x.action) + "</td><td>" + esc(x.owner) + "</td></tr>"; }).join("") + "</tbody></table></div></section>";
      }).join("");
  }

  window.DC = { start: function (page) {
    fetch(SITE + "assets/discovery-copilot/demo-data.json").then(function (r) { return r.json(); }).then(function (d) { D = d; ({ home: home, interview: interview, risks: risks, plans: plans })[page](); })
      .catch(function () { document.getElementById("app").innerHTML = '<p style="padding:32px">Could not load the saved interviews. Refresh the page to try again.</p>'; });
  } };
})();
