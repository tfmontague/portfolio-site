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
    const M = D.model, n = M.types.length, c = M.coef, o = ym(M.origin);
    const t = ((month.y - o.y) * 12 + month.m - o.m) / 12;
    const i = M.types.indexOf(type);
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

  // ---------- scenarios ----------
  const SCENARIOS = {
    today: { note: "Today's team and assumptions.", set: () => ({}) },
    freeze: { note: "Hiring freeze: four consultants leave and are not replaced.", set: () => ({ headcount: D.defaults.headcount - 4 }) },
    complex: { note: "New clients take longer: each new-client go-live needs 220 hours instead of 150.", set: () => ({ hours: { "New client": 220 } }) },
    util: { note: "Higher utilization: each consultant delivers 140 project hours a month instead of 120. Note what that does to burnout risk.", set: () => ({ hpc: 140 }) },
  };

  function applyScenario(key) {
    const base = { headcount: D.defaults.headcount, hpc: D.defaults.hours_per_consultant, hours: { ...D.defaults.hours } };
    const s = SCENARIOS[key].set();
    const v = { ...base, ...s, hours: { ...base.hours, ...(s.hours || {}) } };
    $("headcount").value = v.headcount; $("hpc").value = v.hpc;
    D.model.types.forEach((t) => ($("hours-" + slug(t)).value = v.hours[t]));
    document.querySelectorAll("#scenarios button").forEach((b) => b.classList.toggle("active", b.dataset.s === key));
    $("scenario-note").textContent = SCENARIOS[key].note;
    render();
  }

  // ---------- inputs ----------
  const slug = (s) => s.toLowerCase().replace(/[^a-z]+/g, "-");
  function readInputs() {
    const types = D.model.types.filter((t) => $("type-" + slug(t)).checked);
    const hours = {}; D.model.types.forEach((t) => (hours[t] = Math.max(0, Math.round(+$("hours-" + slug(t)).value || 0))));
    return { headcount: +$("headcount").value, hpc: Math.max(1, +$("hpc").value), hours, types, planHigh: $("plan-high").checked };
  }
  const fmt1 = (x) => x.toFixed(1);
  const sign = (x) => (x > 0 ? "+" : "") + x.toFixed(1);
  const pct = (x) => (Math.abs(x) < 0.005 ? "flat" : (x > 0 ? "+" : "") + Math.round(x * 100) + "%");

  function buildControls() {
    D.model.types.forEach((t) => {
      $("effort-inputs").insertAdjacentHTML("beforeend",
        `<label class="ctl"><span>${t}</span><input id="hours-${slug(t)}" type="number" min="0" max="2000" step="5" value="${D.defaults.hours[t]}"></label>`);
      $("type-inputs").insertAdjacentHTML("beforeend",
        `<input type="checkbox" id="type-${slug(t)}" checked><label for="type-${slug(t)}">${t}</label>`);
    });
    document.querySelectorAll("#controls input").forEach((el) => el.addEventListener("input", () => {
      document.querySelectorAll("#scenarios button").forEach((b) => b.classList.remove("active"));
      $("scenario-note").textContent = "Custom scenario.";
      schedule();
    }));
    document.querySelectorAll("#scenarios button").forEach((b) => b.addEventListener("click", () => applyScenario(b.dataset.s)));
    // On phones the controls start collapsed above the results.
    $("controls-toggle").addEventListener("click", () => {
      const open = $("controls").classList.toggle("collapsed") === false;
      $("controls-toggle").setAttribute("aria-expanded", String(open));
    });
  }

  let timer; function schedule() { clearTimeout(timer); timer = setTimeout(render, 60); }

  // count-up animation for headline numbers
  function animate(el, to, decimals) {
    const from = parseFloat(el.dataset.v || to), t0 = performance.now(), dur = 380;
    el.dataset.v = to;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = (from + (to - from) * e).toFixed(decimals);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ---------- render ----------
  function render() {
    const inp = readInputs();
    $("headcount-out").textContent = inp.headcount;
    $("hpc-out").textContent = inp.hpc;
    $("controls-summary").textContent = `${inp.headcount} consultants · ${inp.hpc} h/month · ${inp.planHigh ? "busy month" : "expected"} · ${inp.types.length} of ${D.model.types.length} work types`;
    if (!inp.types.length) { $("results").classList.add("empty"); $("empty-msg").hidden = false; return; }
    $("results").classList.remove("empty"); $("empty-msg").hidden = true;
    const rows = capacity(inp);
    rows.forEach((r) => { r.plan = inp.planHigh ? r.high : r.need; r.gap = r.plan - inp.headcount; });
    const short = rows.filter((r) => r.gap > 0.5);
    const peak = rows.reduce((a, b) => (b.plan > a.plan ? b : a));

    animate($("m-golives"), Math.round(rows.reduce((a, r) => a + r.goLives, 0)), 0);
    animate($("m-peak"), peak.plan, 1);
    const d = peak.plan - inp.headcount;
    $("m-peak-delta").textContent = `${sign(d)} vs. your team`;
    $("m-peak-delta").className = "delta " + (d > 0.5 ? "bad" : "good");
    $("m-short").textContent = `${short.length} of ${rows.length}`;
    $("month-dots").innerHTML = rows.map((r) => `<span class="dot ${r.gap > 0.5 ? "bad" : "good"}" title="${label(r.month)}: ${sign(r.gap)}">${MONTHS[r.month.m - 1][0]}</span>`).join("");

    const call = $("callout");
    if (short.length) {
      const worst = rows.reduce((a, b) => (b.gap > a.gap ? b : a));
      const light = rows.reduce((a, b) => (b.gap < a.gap ? b : a));
      call.className = "callout warn";
      call.innerHTML = `<strong>Act before ${label(worst.month)}.</strong> You'd be short about ${fmt1(worst.gap)} consultants that month. Options: bring forward hiring or contractors, or move flexible go-lives into ${MONTHS[light.month.m - 1]}, the lightest month.`;
    } else {
      call.className = "callout ok";
      call.innerHTML = "<strong>Covered.</strong> Your team covers the forecast in every month at this planning basis.";
    }

    $("gap-head").textContent = `Gap vs. team (${inp.planHigh ? "busy month" : "expected"})`;
    $("table-body").innerHTML = rows.map((r) =>
      `<tr><td>${label(r.month)}</td><td>${fmt1(r.need)}</td><td>${fmt1(r.high)}</td><td class="${r.gap > 0.5 ? "neg" : "pos"}">${sign(r.gap)}</td></tr>`).join("");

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
    const W = 800, H = 330, L = 40, R = 14, T = 14, B = 32;
    const hist = Object.keys(D.history).sort().slice(-24).map((k) => {  // last 2 years keep the forecast readable
      const v = D.history[k]; let hrs = 0; inp.types.forEach((t) => (hrs += (v[t] || 0) * inp.hours[t]));
      return { month: ym(k), need: hrs / inp.hpc };
    });
    const all = [...hist.map((h) => h.month), ...rows.map((r) => r.month)];
    const idx = (mo) => (mo.y * 12 + mo.m) - (all[0].y * 12 + all[0].m);
    const n = idx(all[all.length - 1]);
    const vals = [...hist.map((h) => h.need), ...rows.map((r) => r.high), inp.headcount];
    const yMax = Math.ceil(Math.max(...vals) * 1.1 / 5) * 5;
    const yMin = Math.max(0, Math.floor(Math.min(...hist.map((h) => h.need), inp.headcount) * 0.8 / 5) * 5);
    const x = (mo) => L + (idx(mo) / n) * (W - L - R);
    const y = (v) => T + (1 - (v - yMin) / (yMax - yMin)) * (H - T - B);
    const path = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("");
    let s = "";
    for (let v = yMin; v <= yMax; v += 5) s += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${L - 8}" y="${y(v) + 4}" class="tick" text-anchor="end">${v}</text>`;
    all.forEach((mo) => { if (mo.m === 1 || mo.m === 7) s += `<text x="${x(mo)}" y="${H - 8}" class="tick" text-anchor="middle">${MONTHS[mo.m - 1]} ${mo.y}</text>`; });
    const f0 = rows[0].month;
    s += `<rect x="${x(f0) - 6}" y="${T}" width="${W - R - x(f0) + 6}" height="${H - T - B}" class="future"/>`;
    s += `<text x="${x(f0)}" y="${T + 14}" class="future-label">Forecast</text>`;
    const band = [...rows.map((r) => [x(r.month), y(r.high)]), ...rows.slice().reverse().map((r) => [x(r.month), y(r.need)])];
    s += `<path d="${path(band)}Z" class="band"/>`;
    s += `<path d="${path(hist.map((h) => [x(h.month), y(h.need)]))}" class="hist"/>`;
    const lastH = hist[hist.length - 1];
    s += `<path d="${path([[x(lastH.month), y(lastH.need)], ...rows.map((r) => [x(r.month), y(r.need)])])}" class="fc"/>`;
    rows.forEach((r) => (s += `<circle cx="${x(r.month)}" cy="${y(r.need)}" r="4" class="fc-dot ${r.gap > 0.5 ? "bad" : ""}"/>`));
    s += `<line x1="${L}" x2="${W - R}" y1="${y(inp.headcount)}" y2="${y(inp.headcount)}" class="team"/>`;
    s += `<text x="${L + 6}" y="${y(inp.headcount) - 7}" class="team-label">Your team: ${inp.headcount}</text>`;
    s += `<line id="hover-line" class="hover-line" y1="${T}" y2="${H - B}" x1="-10" x2="-10"/>`;
    const svgEl = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Consultants needed: past and next six months against team size">${s}</svg>`;
    const chart = $("chart"), tip = $("tip");
    chart.innerHTML = svgEl; chart.appendChild(tip);

    // hover tooltip
    const points = [...hist.map((h) => ({ month: h.month, need: h.need, past: true })), ...rows.map((r) => ({ month: r.month, need: r.need, high: r.high }))];
    const svg = chart.querySelector("svg"), line = svg.querySelector("#hover-line");
    const move = (ev) => {
      const box = svg.getBoundingClientRect(), px = ((ev.clientX - box.left) / box.width) * W;
      let best = points[0]; points.forEach((p) => { if (Math.abs(x(p.month) - px) < Math.abs(x(best.month) - px)) best = p; });
      const bx = x(best.month);
      line.setAttribute("x1", bx); line.setAttribute("x2", bx);
      tip.hidden = false;
      tip.innerHTML = `<strong>${label(best.month)}</strong>` + (best.past
        ? `<span>Actual need: ${fmt1(best.need)}</span>`
        : `<span>Expected: ${fmt1(best.need)}</span><span>Busy month: ${fmt1(best.high)}</span>`) +
        `<span class="tip-team">Team: ${inp.headcount}</span>`;
      const left = (bx / W) * box.width;
      tip.style.left = (bx > W * 0.55 ? Math.max(0, left - 170) : Math.min(box.width - 170, left + 12)) + "px";
      tip.style.top = "18px";
    };
    svg.addEventListener("mousemove", move);
    svg.addEventListener("mouseleave", () => { tip.hidden = true; line.setAttribute("x1", -10); line.setAttribute("x2", -10); });
  }

  function renderAccuracy() {
    const e = D.evaluation;
    $("accuracy-body").innerHTML = Object.entries(e.hours_wape).map(([k, v]) =>
      `<tr${k.includes("v2") ? ' class="hl"' : ""}><td>${k}</td><td>${(v * 100).toFixed(1)}%</td></tr>`).join("");
    $("coverage").textContent = Math.round(e.coverage_80 * 100) + "%";
  }

  fetch("../assets/capacity-forecaster/demo-data.json", { cache: "no-cache" })
    .then((r) => r.json())
    .then((d) => { D = d; buildControls(); renderAccuracy(); applyScenario("today"); })
    .catch(() => { $("results").innerHTML = '<p class="callout warn">The demo data could not load. Try the full app instead.</p>'; });
})();
