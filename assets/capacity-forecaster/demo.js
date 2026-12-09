// Instant, client-side version of the Implementation Capacity Forecaster.
// Same model as the Streamlit app: coefficients trained offline (train.py)
// and loaded from demo-data.json. Nothing is sent anywhere.
(function () {
  const $ = (id) => document.getElementById(id);
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const LEVEL = 0.8;
  let D;

  // ---------- model ----------
  const ym = (s) => { const [y, m] = s.split("-").map(Number); return { y, m }; };
  const addMonths = ({ y, m }, k) => { const t = y * 12 + (m - 1) + k; return { y: Math.floor(t / 12), m: (t % 12) + 1 }; };
  const label = ({ y, m }) => `${MONTHS[m - 1]} ${y}`;

  function expected(month, type) {
    const M = D.model, types = M.types, n = types.length, c = M.coef, o = ym(M.origin);
    const t = ((month.y - o.y) * 12 + month.m - o.m) / 12;
    const i = types.indexOf(type);
    let z = c[i] + c[n + i] * t;
    if (month.m > 1) z += c[2 * n + month.m - 2];
    return Math.exp(z);
  }

  function explain() {
    const M = D.model, n = M.types.length, c = M.coef;
    const growth = {}; M.types.forEach((t, i) => (growth[t] = Math.exp(c[n + i]) - 1));
    const eff = [1, ...c.slice(2 * n).map(Math.exp)];
    const mean = eff.reduce((a, b) => a + b, 0) / eff.length;
    const month = {}; MONTHS.forEach((mn, i) => (month[mn] = eff[i] / mean - 1));
    return { growth, month };
  }

  // Exact quantile of total hours = sum(hours_i * N_i), N_i ~ Poisson(lam_i),
  // by convolving each work type's distribution on an hours grid. Mirrors
  // total_hours_quantile() in model_runtime.py, so both give identical answers.
  function pmf(lam) {
    const k = Math.floor(lam + 12 * Math.sqrt(lam) + 20), p = new Float64Array(k + 1);
    p[0] = Math.exp(-lam);
    for (let i = 1; i <= k; i++) p[i] = p[i - 1] * lam / i;
    return p;
  }
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  function hoursQuantile(lams, hours, q) {
    const hrs = hours.map((h) => Math.round(h)), nz = hrs.filter((h) => h > 0);
    if (!nz.length) return 0;
    const g = nz.reduce(gcd);
    let dist = new Float64Array([1]);
    lams.forEach((lam, i) => {
      if (hrs[i] <= 0) return;
      const p = pmf(lam), step = hrs[i] / g, out = new Float64Array(dist.length + (p.length - 1) * step);
      for (let a = 0; a < dist.length; a++) { const da = dist[a]; if (!da) continue; for (let b = 0; b < p.length; b++) out[a + b * step] += da * p[b]; }
      dist = out;
    });
    let c = 0;
    for (let i = 0; i < dist.length; i++) { c += dist[i]; if (c >= q) return i * g; }
    return (dist.length - 1) * g;
  }

  function capacity(inp) {
    const last = ym(D.model.last), rows = [];
    for (let h = 1; h <= D.defaults.horizon; h++) {
      const month = addMonths(last, h);
      const lam = inp.types.map((t) => expected(month, t));
      const hrs = inp.types.map((t) => inp.hours[t]);
      const exp = lam.reduce((a, l, i) => a + l * hrs[i], 0);
      rows.push({ month, goLives: lam.reduce((a, b) => a + b, 0),
        need: exp / inp.hpc, high: hoursQuantile(lam, hrs, 1 - (1 - LEVEL) / 2) / inp.hpc });
    }
    return rows;
  }

  // ---------- inputs ----------
  function readInputs() {
    const types = D.model.types.filter((t) => $("type-" + slug(t)).checked);
    const hours = {}; D.model.types.forEach((t) => (hours[t] = +$("hours-" + slug(t)).value || 0));
    return { headcount: +$("headcount").value || 0, hpc: Math.max(1, +$("hpc").value || 1),
      hours, types, planHigh: $("plan-high").checked };
  }
  const slug = (s) => s.toLowerCase().replace(/[^a-z]+/g, "-");
  const fmt1 = (x) => x.toFixed(1);
  const sign = (x) => (x > 0 ? "+" : "") + x.toFixed(1);
  const pct = (x) => (Math.abs(x) < 0.005 ? "flat" : (x > 0 ? "+" : "") + Math.round(x * 100) + "%");

  function buildControls() {
    const wrap = $("effort-inputs"), types = $("type-inputs");
    D.model.types.forEach((t) => {
      wrap.insertAdjacentHTML("beforeend",
        `<label class="ctl"><span>${t}</span><input id="hours-${slug(t)}" type="number" min="0" max="2000" step="5" value="${D.defaults.hours[t]}"></label>`);
      types.insertAdjacentHTML("beforeend",
        `<label class="chk"><input id="type-${slug(t)}" type="checkbox" checked> ${t}</label>`);
    });
    $("headcount").value = D.defaults.headcount;
    $("hpc").value = D.defaults.hours_per_consultant;
    document.querySelectorAll("#controls input").forEach((el) => el.addEventListener("input", schedule));
  }

  let timer; function schedule() { clearTimeout(timer); timer = setTimeout(render, 120); }

  // ---------- render ----------
  function render() {
    const inp = readInputs();
    if (!inp.types.length) { $("results").classList.add("empty"); $("empty-msg").hidden = false; return; }
    $("results").classList.remove("empty"); $("empty-msg").hidden = true;
    const rows = capacity(inp);
    rows.forEach((r) => { r.plan = inp.planHigh ? r.high : r.need; r.gap = r.plan - inp.headcount; });
    const short = rows.filter((r) => r.gap > 0.5);
    const peak = rows.reduce((a, b) => (b.plan > a.plan ? b : a));

    $("m-golives").textContent = Math.round(rows.reduce((a, r) => a + r.goLives, 0));
    $("m-peak").textContent = fmt1(peak.plan);
    const d = peak.plan - inp.headcount;
    $("m-peak-delta").textContent = `${sign(d)} vs. your team`;
    $("m-peak-delta").className = "delta " + (d > 0.5 ? "bad" : "good");
    $("m-short").textContent = `${short.length} of ${rows.length}`;

    const call = $("callout");
    if (short.length) {
      const worst = rows.reduce((a, b) => (b.gap > a.gap ? b : a));
      const light = rows.reduce((a, b) => (b.gap < a.gap ? b : a));
      call.className = "callout warn";
      call.innerHTML = `<strong>Act before ${label(worst.month)}.</strong> You would be short about ${fmt1(worst.gap)} consultants that month. Options: bring forward hiring or contractors, or move flexible go-lives into ${MONTHS[light.month.m - 1]}, the lightest month.`;
    } else {
      call.className = "callout ok";
      call.innerHTML = "<strong>Covered.</strong> Your team covers the forecast in every month at this planning basis.";
    }

    $("gap-head").textContent = `Gap vs. team (${inp.planHigh ? "high end" : "expected"})`;
    $("table-body").innerHTML = rows.map((r) =>
      `<tr><td>${label(r.month)}</td><td>${fmt1(r.need)}</td><td>${fmt1(r.high)}</td><td class="${r.gap > 0.5 ? "neg" : ""}">${sign(r.gap)}</td></tr>`).join("");

    const ex = explain();
    const growth = inp.types.map((t) => `${t} ${pct(ex.growth[t])}`).join(", ");
    const m = Object.entries(ex.month).sort((a, b) => b[1] - a[1]);
    $("why").innerHTML =
      `<li><strong>Growth:</strong> demand is growing each year by work type: ${growth}.</li>` +
      `<li><strong>Calendar:</strong> the busiest months are ${m[0][0]} (${pct(m[0][1])} vs. an average month) and ${m[1][0]} (${pct(m[1][1])}); the quietest is ${m[11][0]} (${pct(m[11][1])}). All work types share this calendar.</li>` +
      `<li><strong>Uncertainty:</strong> the shaded range shows where demand lands about 8 months in 10.</li>`;

    drawChart(inp, rows);
  }

  function drawChart(inp, rows) {
    const W = 800, H = 340, L = 44, R = 16, T = 16, B = 34;
    const hist = Object.keys(D.history).sort().map((k) => {
      const v = D.history[k]; let hrs = 0; inp.types.forEach((t) => (hrs += (v[t] || 0) * inp.hours[t]));
      return { month: ym(k), need: hrs / inp.hpc };
    });
    const all = [...hist.map((h) => h.month), ...rows.map((r) => r.month)];
    const idx = (mo) => (mo.y * 12 + mo.m) - (all[0].y * 12 + all[0].m);
    const n = idx(all[all.length - 1]);
    const vals = [...hist.map((h) => h.need), ...rows.map((r) => r.high), inp.headcount];
    const yMax = Math.ceil(Math.max(...vals) * 1.1 / 5) * 5, yMin = Math.max(0, Math.floor(Math.min(...hist.map((h) => h.need)) * 0.8 / 5) * 5);
    const x = (mo) => L + (idx(mo) / n) * (W - L - R);
    const y = (v) => T + (1 - (v - yMin) / (yMax - yMin)) * (H - T - B);
    const path = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("");
    let s = "";
    for (let v = yMin; v <= yMax; v += 5) s += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${L - 8}" y="${y(v) + 4}" class="tick" text-anchor="end">${v}</text>`;
    all.forEach((mo) => { if (mo.m === 1 || mo.m === 7) s += `<text x="${x(mo)}" y="${H - 10}" class="tick" text-anchor="middle">${MONTHS[mo.m - 1]} ${mo.y}</text>`; });
    const band = [...rows.map((r) => [x(r.month), y(r.high)]), ...rows.slice().reverse().map((r) => [x(r.month), y(r.need)])];
    s += `<path d="${path(band)}Z" class="band"/>`;
    s += `<path d="${path(hist.map((h) => [x(h.month), y(h.need)]))}" class="hist"/>`;
    s += `<path d="${path(rows.map((r) => [x(r.month), y(r.need)]))}" class="fc"/>`;
    rows.forEach((r) => (s += `<circle cx="${x(r.month)}" cy="${y(r.need)}" r="3.5" class="fc-dot"/>`));
    s += `<line x1="${L}" x2="${W - R}" y1="${y(inp.headcount)}" y2="${y(inp.headcount)}" class="team"/>`;
    s += `<text x="${L + 6}" y="${y(inp.headcount) - 6}" class="team-label">Your team: ${inp.headcount}</text>`;
    $("chart").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Consultants needed: past and next six months against team size">${s}</svg>`;
  }

  function renderAccuracy() {
    const e = D.evaluation;
    $("accuracy-body").innerHTML = Object.entries(e.hours_wape).map(([k, v]) =>
      `<tr${k.includes("v2") ? ' class="hl"' : ""}><td>${k}</td><td>${(v * 100).toFixed(1)}%</td></tr>`).join("");
    $("coverage").textContent = Math.round(e.coverage_80 * 100) + "%";
  }

  fetch("../assets/capacity-forecaster/demo-data.json")
    .then((r) => r.json())
    .then((d) => { D = d; buildControls(); renderAccuracy(); render(); })
    .catch(() => { $("results").innerHTML = '<p class="callout warn">The demo data could not load. Try the full app instead.</p>'; });
})();
