// Capacity Forecaster instant demo. Same model as the Streamlit app: coefficients trained
// offline (train.py) and loaded from demo-data.json. Synthetic data; nothing is sent anywhere.
(function () {
  var esc = PF.esc, icon = PF.icon, store = PF.store;
  var LIVE = "https://capacity-forecaster.streamlit.app/";
  var SITE = "../../";
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var LEVEL = 0.8, KEY = "cf.assumptions";
  var COLORS = { "Add-on service": "#0F9ED5", "Amendment": "#6F9CEB", "Expansion": "#918EF4", "New client": "#2EC4B6" };
  var D;

  // ---------- model ----------
  function ym(s) { var a = s.split("-").map(Number); return { y: a[0], m: a[1] }; }
  function addMonths(o, k) { var t = o.y * 12 + (o.m - 1) + k; return { y: Math.floor(t / 12), m: (t % 12) + 1 }; }
  function label(o) { return MONTHS[o.m - 1] + " " + o.y; }
  function expected(month, type) {
    var M = D.model, n = M.types.length, c = M.coef, o = ym(M.origin);
    var t = ((month.y - o.y) * 12 + month.m - o.m) / 12, i = M.types.indexOf(type);
    var z = c[i] + c[n + i] * t;
    if (month.m > 1) z += c[2 * n + month.m - 2];
    return Math.exp(z);
  }
  function explain() {
    var M = D.model, n = M.types.length, c = M.coef, growth = {};
    M.types.forEach(function (t, i) { growth[t] = Math.exp(c[n + i]) - 1; });
    var eff = [1].concat(c.slice(2 * n).map(Math.exp)), mean = eff.reduce(function (a, b) { return a + b; }, 0) / eff.length, month = {};
    MONTHS.forEach(function (mn, i) { month[mn] = eff[i] / mean - 1; });
    return { growth: growth, month: month };
  }
  // Exact quantile of total hours = sum(hours_i * N_i), N_i ~ Poisson(lam_i); mirrors model_runtime.py.
  function pmf(lam) { var k = Math.floor(lam + 12 * Math.sqrt(lam) + 20), p = new Float64Array(k + 1); p[0] = Math.exp(-lam); for (var i = 1; i <= k; i++) p[i] = p[i - 1] * lam / i; return p; }
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function hoursQuantile(lams, hours, q) {
    var hrs = hours.map(Math.round), nz = hrs.filter(function (h) { return h > 0; });
    if (!nz.length) return 0;
    var g = nz.reduce(gcd), dist = new Float64Array([1]);
    lams.forEach(function (lam, i) {
      if (hrs[i] <= 0) return;
      var p = pmf(lam), step = hrs[i] / g, out = new Float64Array(dist.length + (p.length - 1) * step);
      for (var a = 0; a < dist.length; a++) { var da = dist[a]; if (!da) continue; for (var b = 0; b < p.length; b++) out[a + b * step] += da * p[b]; }
      dist = out;
    });
    var c = 0;
    for (var i = 0; i < dist.length; i++) { c += dist[i]; if (c >= q) return i * g; }
    return (dist.length - 1) * g;
  }
  function assumptions() {
    var d = D.defaults, s = store.get(KEY, null) || {};
    var hours = {}; D.model.types.forEach(function (t) { hours[t] = s.hours && s.hours[t] != null ? s.hours[t] : d.hours[t]; });
    return { headcount: s.headcount || d.headcount, hpc: s.hpc || d.hours_per_consultant, hours: hours,
      types: s.types && s.types.length ? s.types : D.model.types.slice(), planHigh: s.planHigh !== false };
  }
  function forecast(a) {
    var last = ym(D.model.last), rows = [];
    for (var h = 1; h <= D.defaults.horizon; h++) {
      var month = addMonths(last, h);
      var lam = a.types.map(function (t) { return expected(month, t); }), hrs = a.types.map(function (t) { return a.hours[t]; });
      var exp = lam.reduce(function (s, l, i) { return s + l * hrs[i]; }, 0);
      var r = { month: month, byType: {}, goLives: lam.reduce(function (s, b) { return s + b; }, 0), need: exp / a.hpc,
        low: hoursQuantile(lam, hrs, (1 - LEVEL) / 2) / a.hpc, high: hoursQuantile(lam, hrs, 1 - (1 - LEVEL) / 2) / a.hpc };
      a.types.forEach(function (t, i) { r.byType[t] = lam[i]; });
      r.plan = a.planHigh ? r.high : r.need; r.gap = r.plan - a.headcount;
      rows.push(r);
    }
    return rows;
  }
  var f1 = function (x) { return x.toFixed(1); };
  var sign = function (x) { return (x > 0 ? "+" : x < 0 ? "−" : "") + Math.abs(x).toFixed(1); };
  var pct = function (x) { return Math.abs(x) < 0.005 ? "flat" : (x > 0 ? "+" : "−") + Math.abs(Math.round(x * 100)) + "%"; };

  function setup(active, crumb) {
    PF.frame({
      name: "Capacity Forecaster", mark: "CF", home: "index.html", site: SITE, role: "Implementation lead",
      active: active, crumb: crumb, live: LIVE, liveLabel: "Open the live app",
      nav: [
        { id: "home", label: "Home", icon: "home", href: "index.html" },
        { id: "forecast", label: "Forecast & staffing", icon: "chart", href: "forecast.html" },
        { id: "accuracy", label: "Accuracy", icon: "check", href: "accuracy.html" },
        { id: "eval", label: "Evaluation", icon: "list", href: SITE + "projects/kit-results.html" },
        { id: "card", label: "Model card", icon: "card", href: SITE + "projects/kit-model-card-capacity-forecaster.html" }
      ]
    });
  }
  var kpi = function (cls, ic, val, lab, sub, href) {
    return '<a class="kpi ' + cls + '" href="' + href + '" style="text-decoration:none"><span class="ico">' + icon(ic, 22) + '</span><dl class="txt" style="margin:0;display:flex;flex-direction:column"><dd class="val">' + val + "</dd><dt>" + lab + '</dt><dd class="sub">' + sub + "</dd></dl></a>";
  };
  var IC = { cal: "M3 5h18v16H3zM16 3v4M8 3v4M3 10h18", users: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8", alert: "M12 3l10 18H2L12 3zM12 10v5M12 18h.01", chart: "M3 3v18h18M7 15l4-4 3 3 5-6" };

  // Monthly need chart: expected bar, 80% range whisker, team line (CSS, no library)
  function needChart(rows, a) {
    var max = Math.max(a.headcount, Math.max.apply(null, rows.map(function (r) { return r.high; }))) * 1.12;
    var step = max > 60 ? 20 : 10, top = Math.ceil(max / step) * step, ticks = [];
    for (var v = top; v >= 0; v -= step) ticks.push(v);
    var p = function (x) { return (x / top * 100).toFixed(2) + "%"; };
    var cols = rows.map(function (r) {
      var short = r.gap > 0.5;
      return '<div class="nc-col"><div class="nc-plot"><span class="nc-bar" style="height:' + p(r.need) + ";background:" + (short ? "#0F9ED5" : "#306BAC") + '"></span>' +
        '<span class="nc-wh" style="bottom:' + p(r.low) + ";height:" + p(r.high - r.low) + '"></span><span class="nc-cap" style="bottom:' + p(r.high) + '"></span><span class="nc-cap" style="bottom:' + p(r.low) + '"></span>' +
        '<span class="nc-lab" style="bottom:' + p(r.plan) + '">' + f1(r.plan) + "</span></div><span class=\"nc-x\">" + MONTHS[r.month.m - 1] + "</span></div>";
    }).join("");
    var aria = "Consultants needed by month. " + rows.map(function (r) { return label(r.month) + ": expected " + f1(r.need) + ", range " + f1(r.low) + " to " + f1(r.high); }).join("; ") + ". Team: " + a.headcount + ".";
    return '<div class="nc" role="img" aria-label="' + aria + '"><div class="nc-y" aria-hidden="true">' + ticks.map(function (t) { return "<span>" + t + "</span>"; }).join("") + '</div><div class="nc-area">' + cols +
      '<span class="nc-team" style="bottom:calc(22px + (100% - 22px) * ' + (a.headcount / top).toFixed(4) + ')"><b>Team ' + a.headcount + "</b></span></div></div>";
  }
  var legend = '<div class="legend"><span><i style="background:#306BAC"></i>Expected need</span><span><i style="background:#0F9ED5"></i>Short-staffed month</span><span><i style="background:#918EF4;height:2px"></i>80% range</span><span><i style="border-top:2px dashed #2EC4B6;height:0;border-radius:0"></i>Your team</span></div>';

  // ---------- Home ----------
  function home() {
    setup("home", "Home");
    var a = assumptions(), rows = forecast(a), ex = explain();
    var total = rows.reduce(function (s, r) { return s + r.goLives; }, 0);
    var peak = rows.reduce(function (x, y) { return y.plan > x.plan ? y : x; });
    var short = rows.filter(function (r) { return r.gap > 0.5; });
    var worst = short.length ? rows.reduce(function (x, y) { return y.gap > x.gap ? y : x; }) : null;
    var light = rows.reduce(function (x, y) { return y.gap < x.gap ? y : x; });
    var basis = a.planHigh ? "busy month" : "expected";
    var w = D.evaluation.hours_wape, v2 = w["Shared-season model (v2)"], base = w["Seasonal naive (baseline)"], noise = w["Noise floor (true expected values)"];
    var first = rows[0].month, lastm = rows[rows.length - 1].month;
    var types = a.types.map(function (t) { return [t, rows.reduce(function (s, r) { return s + r.byType[t]; }, 0)]; }).sort(function (x, y) { return y[1] - x[1]; });
    var tmax = types[0][1];
    var season = MONTHS.map(function (m) { var v = ex.month[m]; return '<div class="sz"><div class="sz-plot"><span style="' + (v >= 0 ? "bottom:50%" : "top:50%") + ";height:" + Math.min(50, Math.abs(v) / 0.25 * 50).toFixed(1) + "%;background:" + (v >= 0 ? "#0F9ED5" : "#98B9F2") + '"></span></div><span>' + m[0] + "</span></div>"; }).join("");
    var opt = function (n, t, bg, fg) { return '<div class="opt"><span style="background:' + bg + ";color:" + fg + '">' + n + "</span><span>" + t + "</span></div>"; };
    document.getElementById("main").innerHTML =
      '<div class="pagehead"><div><h1 style="font-size:32px">Welcome back, Demo User</h1><p>Forecast for ' + LONG[first.m - 1].slice(0, 3) + " " + first.y + " – " + LONG[lastm.m - 1].slice(0, 3) + " " + lastm.y + " · team of " + a.headcount + ' consultants</p></div><a class="btn btn-ghost" href="forecast.html" style="min-height:44px">Adjust assumptions →</a></div>' +
      '<div class="kpis">' +
      kpi("k1", IC.cal, Math.round(total), "Go-lives expected", "Next " + rows.length + " months", "forecast.html") +
      kpi("k2", IC.users, f1(peak.plan), "Peak need, " + basis, label(peak.month) + " · " + sign(peak.plan - a.headcount) + " vs. team", "forecast.html") +
      kpi("k3", IC.alert, short.length + " of " + rows.length, "Months short-staffed", "Planning to the " + basis, "forecast.html") +
      kpi("k4", IC.chart, (v2 * 100).toFixed(1) + "%", "Forecast error in hours", "vs. " + (base * 100).toFixed(1) + "% for last year's month", "accuracy.html") + "</div>" +
      '<div class="row"><section class="card" style="flex:2 1 600px" aria-labelledby="fc"><div class="card-head" style="flex-wrap:wrap"><h2 id="fc">Consultants needed vs. your team</h2>' + legend.replace('class="legend"', 'class="legend" style="margin:0"') + "</div>" + needChart(rows, a) +
      '<p class="note" style="margin-top:12px">Labels show the ' + basis + " figure you plan to. Synthetic data.</p></section>" +
      '<section class="card" style="flex:1 1 320px;display:flex;flex-direction:column;gap:14px" aria-labelledby="act"><h2 id="act">Recommendation</h2>' +
      (worst ? '<div class="callout"><p class="ct">Act before ' + LONG[worst.month.m - 1] + '</p><p>Short about ' + f1(worst.gap) + " consultants at the " + basis + " figure.</p></div>" +
        opt(1, "Bring forward hiring or contractors for " + short.map(function (r) { return MONTHS[r.month.m - 1]; }).join(", ") + ".", "rgba(15,158,213,.18)", "var(--waste-ink)") +
        opt(2, "Move flexible go-lives into " + LONG[light.month.m - 1] + ", the lightest month.", "rgba(46,196,182,.18)", "var(--ok-ink)") +
        (a.planHigh ? opt(3, "Or plan to the expected need and accept about 1 short month in 10.", "rgba(145,142,244,.2)", "var(--low-ink)") : "")
        : '<div class="callout ok"><p class="ct">Covered</p><p>Your team covers the forecast in every month at this planning basis.</p></div>') +
      "</section></div>" +
      '<div class="row"><section class="card" style="flex:1 1 300px" aria-labelledby="wt"><div class="card-head"><h2 id="wt">Go-lives by work type</h2></div><div style="display:flex;flex-direction:column;gap:12px">' +
      types.map(function (t) { return '<div class="hb"><span>' + t[0] + '</span><span class="bar"><span style="width:' + (t[1] / tmax * 100).toFixed(1) + "%;background:" + COLORS[t[0]] + '"></span></span><b>' + Math.round(t[1]) + "</b></div>"; }).join("") +
      '</div><p class="note" style="margin-top:12px">Next ' + rows.length + " months, expected</p></section>" +
      '<section class="card" style="flex:1 1 380px" aria-labelledby="dr"><div class="card-head"><h2 id="dr">What drives demand</h2></div><div class="season" role="img" aria-label="Demand by month vs. an average month: ' + MONTHS.map(function (m) { return m + " " + pct(ex.month[m]); }).join(", ") + '">' + season + "</div>" +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px">' + D.model.types.slice().sort(function (x, y) { return ex.growth[y] - ex.growth[x]; }).map(function (t) { return '<span class="pill" style="background:var(--chip);color:var(--ink2)">' + t + " " + (Math.abs(ex.growth[t]) < 0.01 ? "flat" : pct(ex.growth[t]) + "/yr") + "</span>"; }).join("") + "</div></section>" +
      '<section class="card" style="flex:1 1 320px;display:flex;flex-direction:column;gap:14px" aria-labelledby="mq"><div class="card-head" style="margin:0"><h2 id="mq">Model quality</h2><a href="accuracy.html">How it\'s tested</a></div>' +
      '<div class="qrow2"><b>' + (v2 * 100).toFixed(1) + '%</b><span>Error in consultant hours (baseline ' + (base * 100).toFixed(1) + "%)</span></div>" +
      '<div class="qrow2"><b style="color:var(--ok-ink)">' + Math.round(D.evaluation.coverage_80 * 100) + '%</b><span>Months inside the 80% range (target 80%)</span></div>' +
      '<div class="qrow2"><b style="color:var(--low-ink)">' + (noise * 100).toFixed(1) + '%</b><span>Error that is pure randomness, so plan to a range</span></div><p class="note">Rolling backtest on synthetic data</p></section></div>';
  }

  // ---------- Forecast & staffing ----------
  function forecastPage() {
    setup("forecast", '<a href="index.html">Home</a> / Forecast &amp; staffing');
    var d = D.defaults;
    var SCEN = {
      today: ["Today", "Today's team and assumptions.", {}],
      freeze: ["Hiring freeze", "Four consultants leave and are not replaced.", { headcount: d.headcount - 4 }],
      complex: ["Bigger new clients", "Each new-client go-live needs 220 hours instead of 150.", { hours: { "New client": 220 } }],
      util: ["Higher utilization", "Each consultant delivers 140 project hours a month instead of 120. Watch the burnout risk.", { hpc: 140 }]
    };
    document.getElementById("main").innerHTML =
      '<div class="pagehead"><div><p class="eyebrow">Explainable forecasting · next 6 months</p><h1 style="margin-top:2px">Forecast &amp; staffing</h1><p>Change the assumptions and the forecast updates. Your settings carry over to Home.</p></div></div>' +
      '<div class="row" style="align-items:flex-start"><section class="card ctl" style="flex:1 1 280px;max-width:360px" aria-label="Assumptions">' +
      '<h2 style="font-size:17px">Scenario</h2><div class="scen" id="scen">' + Object.keys(SCEN).map(function (k) { return '<button type="button" data-s="' + k + '">' + SCEN[k][0] + "</button>"; }).join("") + '</div><p class="note" id="scen-note"></p>' +
      '<h2 style="font-size:17px;margin-top:18px">Your team</h2><label class="fld">Consultants on the team<input type="number" id="headcount" min="1" max="200"></label>' +
      '<label class="fld">Project hours per consultant per month<input type="number" id="hpc" min="40" max="200" step="10"></label>' +
      '<h2 style="font-size:17px;margin-top:18px">Hours per go-live</h2>' + D.model.types.map(function (t, i) { return '<label class="fld">' + t + '<input type="number" data-h="' + i + '" min="0" max="2000" step="5"></label>'; }).join("") +
      '<h2 style="font-size:17px;margin-top:18px">Plan to</h2><div class="seg" role="radiogroup" aria-label="Planning basis"><button type="button" role="radio" id="b-high">Busy month (80% high)</button><button type="button" role="radio" id="b-exp">Expected</button></div>' +
      '<h2 style="font-size:17px;margin-top:18px">Work types</h2><div class="chips">' + D.model.types.map(function (t, i) { return '<label class="chk"><input type="checkbox" data-t="' + i + '"><span style="background:' + COLORS[t] + '"></span>' + t + "</label>"; }).join("") + "</div>" +
      '<button type="button" class="btn btn-plain" id="reset" style="margin-top:18px;width:100%">Reset to defaults</button></section>' +
      '<div style="flex:3 1 560px;min-width:0;display:flex;flex-direction:column;gap:24px"><div id="callout"></div>' +
      '<section class="card" aria-labelledby="fch"><div class="card-head" style="flex-wrap:wrap"><h2 id="fch">Consultants needed vs. your team</h2></div><div id="chart"></div>' + legend + "</section>" +
      '<div class="row"><section class="card" style="flex:2 1 380px" aria-labelledby="tb"><div class="card-head"><h2 id="tb">Month by month</h2></div><div style="overflow-x:auto"><table class="tbl"><thead><tr><th scope="col">Month</th><th scope="col">Go-lives</th><th scope="col">Expected need</th><th scope="col">Busy month</th><th scope="col" id="gap-h">Gap</th></tr></thead><tbody id="tbody"></tbody></table></div></section>' +
      '<section class="card" style="flex:1 1 280px" aria-labelledby="why"><div class="card-head"><h2 id="why">Why this forecast</h2></div><ul class="why" id="whylist"></ul></section></div></div></div>';
    var a = assumptions();
    function fill() {
      document.getElementById("headcount").value = a.headcount; document.getElementById("hpc").value = a.hpc;
      document.querySelectorAll("[data-h]").forEach(function (el) { el.value = a.hours[D.model.types[+el.dataset.h]]; });
      document.querySelectorAll("[data-t]").forEach(function (el) { el.checked = a.types.indexOf(D.model.types[+el.dataset.t]) >= 0; });
    }
    function read() {
      var hours = {}; document.querySelectorAll("[data-h]").forEach(function (el) { hours[D.model.types[+el.dataset.h]] = Math.max(0, Math.round(+el.value || 0)); });
      var types = []; document.querySelectorAll("[data-t]").forEach(function (el) { if (el.checked) types.push(D.model.types[+el.dataset.t]); });
      a = { headcount: Math.max(1, +document.getElementById("headcount").value || 1), hpc: Math.max(1, +document.getElementById("hpc").value || 1), hours: hours, types: types, planHigh: a.planHigh };
    }
    function render() {
      document.getElementById("b-high").setAttribute("aria-checked", a.planHigh); document.getElementById("b-exp").setAttribute("aria-checked", !a.planHigh);
      document.getElementById("b-high").setAttribute("aria-pressed", a.planHigh); document.getElementById("b-exp").setAttribute("aria-pressed", !a.planHigh);
      if (!a.types.length) { document.getElementById("callout").innerHTML = '<div class="callout"><p class="ct">Pick at least one work type</p></div>'; document.getElementById("chart").innerHTML = ""; document.getElementById("tbody").innerHTML = ""; return; }
      store.set(KEY, a);
      var rows = forecast(a), short = rows.filter(function (r) { return r.gap > 0.5; }), basis = a.planHigh ? "busy month" : "expected";
      if (short.length) {
        var worst = rows.reduce(function (x, y) { return y.gap > x.gap ? y : x; }), light = rows.reduce(function (x, y) { return y.gap < x.gap ? y : x; });
        document.getElementById("callout").innerHTML = '<div class="callout"><p class="ct">Act before ' + label(worst.month) + '</p><p>You would be short about ' + f1(worst.gap) + " consultants that month (" + basis + "). Bring forward hiring or contractors, or move flexible go-lives into " + LONG[light.month.m - 1] + ", the lightest month. Short in " + short.length + " of " + rows.length + " months.</p></div>";
      } else {
        document.getElementById("callout").innerHTML = '<div class="callout ok"><p class="ct">Covered</p><p>Your team of ' + a.headcount + " covers the forecast in every month at the " + basis + " figure.</p></div>";
      }
      document.getElementById("chart").innerHTML = needChart(rows, a);
      document.getElementById("gap-h").textContent = "Gap (" + basis + ")";
      document.getElementById("tbody").innerHTML = rows.map(function (r) {
        return '<tr><td style="white-space:nowrap">' + label(r.month) + "</td><td>" + Math.round(r.goLives) + "</td><td>" + f1(r.need) + "</td><td>" + f1(r.high) + '</td><td style="font-weight:600;color:' + (r.gap > 0.5 ? "var(--waste-ink)" : "var(--ok-ink)") + '">' + (r.gap > 0.5 ? "Short " + f1(r.gap) : "Covered (" + sign(r.gap) + ")") + "</td></tr>";
      }).join("");
      var ex = explain(), m = Object.keys(ex.month).sort(function (x, y) { return ex.month[y] - ex.month[x]; });
      document.getElementById("whylist").innerHTML =
        "<li><b>Growth.</b> " + a.types.map(function (t) { return t + " " + (Math.abs(ex.growth[t]) < 0.01 ? "flat" : pct(ex.growth[t]) + "/yr"); }).join(", ") + ".</li>" +
        "<li><b>Calendar.</b> Busiest: " + m[0] + " (" + pct(ex.month[m[0]]) + ") and " + m[1] + " (" + pct(ex.month[m[1]]) + "). Quietest: " + m[11] + " (" + pct(ex.month[m[11]]) + "). All work types share it.</li>" +
        "<li><b>Uncertainty.</b> The purple range is where need lands about 8 months in 10. Even a perfect model has " + (D.evaluation.hours_wape["Noise floor (true expected values)"] * 100).toFixed(1) + "% error here.</li>";
    }
    function scenario(k) {
      var s = SCEN[k][2], base = { headcount: d.headcount, hpc: d.hours_per_consultant, hours: JSON.parse(JSON.stringify(d.hours)) };
      a = { headcount: s.headcount || base.headcount, hpc: s.hpc || base.hpc, hours: Object.assign(base.hours, s.hours || {}), types: D.model.types.slice(), planHigh: a.planHigh };
      fill(); mark(k); render();
    }
    function mark(k) {
      document.querySelectorAll("#scen button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.s === k); });
      document.getElementById("scen-note").textContent = k ? SCEN[k][1] : "Custom scenario.";
    }
    var t;
    document.querySelectorAll(".ctl input").forEach(function (el) { el.addEventListener("input", function () { clearTimeout(t); t = setTimeout(function () { read(); mark(match()); render(); }, 80); }); });
    document.querySelectorAll("#scen button").forEach(function (b) { b.onclick = function () { scenario(b.dataset.s); }; });
    document.getElementById("b-high").onclick = function () { a.planHigh = true; render(); };
    document.getElementById("b-exp").onclick = function () { a.planHigh = false; render(); };
    document.getElementById("reset").onclick = function () { store.set(KEY, null); a = assumptions(); fill(); mark("today"); render(); };
    function match() {
      return Object.keys(SCEN).filter(function (k) {
        var s = SCEN[k][2], hrs = Object.assign(JSON.parse(JSON.stringify(d.hours)), s.hours || {});
        return a.headcount === (s.headcount || d.headcount) && a.hpc === (s.hpc || d.hours_per_consultant) && a.types.length === D.model.types.length &&
          D.model.types.every(function (t) { return a.hours[t] === hrs[t]; });
      })[0] || null;
    }
    fill(); mark(match()); render();
  }

  // ---------- Accuracy ----------
  function accuracy() {
    setup("accuracy", '<a href="index.html">Home</a> / Accuracy');
    var w = D.evaluation.hours_wape, keys = Object.keys(w), max = Math.max.apply(null, keys.map(function (k) { return w[k]; }));
    var tip = { "Seasonal naive (baseline)": "Same month last year", "Holt-Winters": "Classic smoothing model", "Trend + month model (v1)": "My first model", "Shared-season model (v2)": "Chosen: one calendar for all work types", "Noise floor (true expected values)": "Best possible: the randomness left over" };
    document.getElementById("main").innerHTML =
      '<div class="pagehead"><div><p class="eyebrow">Rolling backtest · 4 origins · synthetic data</p><h1 style="margin-top:2px">How accurate is it?</h1><p>Error in consultant hours over the next 6 months (lower is better).</p></div></div>' +
      '<div class="row"><section class="card" style="flex:2 1 520px" aria-labelledby="acc"><div class="card-head"><h2 id="acc">Error in consultant hours by model</h2></div><div style="display:flex;flex-direction:column;gap:14px">' +
      keys.map(function (k) { var chosen = k.indexOf("v2") >= 0, floor = k.indexOf("Noise") >= 0; return '<div class="acc"><span><b>' + esc(tip[k] || k) + "</b><small>" + esc(k) + '</small></span><span class="bar" style="height:12px"><span style="width:' + (w[k] / max * 100).toFixed(1) + "%;background:" + (chosen ? "#0F9ED5" : floor ? "#918EF4" : "#6F9CEB") + '"></span></span><b>' + (w[k] * 100).toFixed(1) + "%</b></div>"; }).join("") +
      "</div></section>" +
      '<section class="card" style="flex:1 1 300px;display:flex;flex-direction:column;gap:14px" aria-labelledby="cov"><h2 id="cov">What this means</h2>' +
      '<div class="qrow2"><b style="color:var(--ok-ink)">' + Math.round(D.evaluation.coverage_80 * 100) + '%</b><span>of months landed inside the 80% range, so the range is honest</span></div>' +
      '<p class="body" style="margin:0">The chosen model beats "same month last year" by ' + ((w["Seasonal naive (baseline)"] - w["Shared-season model (v2)"]) * 100).toFixed(1) + ' points. The gap to the noise floor is small, which is why the app plans to a range instead of a single number.</p>' +
      '<a href="' + SITE + 'projects/capacity-forecaster.html">Read the case study</a></section></div>';
  }

  window.CF = { start: function (page) {
    fetch(SITE + "assets/capacity-forecaster/demo-data.json").then(function (r) { return r.json(); }).then(function (d) { D = d; ({ home: home, forecast: forecastPage, accuracy: accuracy })[page](); })
      .catch(function () { document.getElementById("app").innerHTML = '<p style="padding:32px">Could not load the saved model. Refresh the page to try again.</p>'; });
  } };
})();
