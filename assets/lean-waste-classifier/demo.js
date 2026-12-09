(function () {
  const LABELS = ["Defects", "Overproduction", "Waiting", "Non-utilized talent", "Transportation",
    "Inventory", "Motion", "Extra-processing", "Value-adding"];
  const COLORS = { "Defects": "#F4B4B4", "Overproduction": "#F9D29C", "Waiting": "#FBE59B", "Non-utilized talent": "#D9C7F2",
    "Transportation": "#BFD7FF", "Inventory": "#C8E6C9", "Motion": "#B8E8F0", "Extra-processing": "#F7C6E0", "Value-adding": "#2EC4B6" };
  const ACT = { keep: "Keep", remove: "Remove", simplify: "Simplify", automate: "Automate", combine: "Combine", move: "Move to another role" };
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let data, ex, labels = {}, dec = {};

  // ---- horizontal swimlane, same layout as process.py swimlane_svg() ----
  const x = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  function wrap(t, width, max) {
    const out = []; let line = "";
    t.split(/\s+/).forEach((w) => { if (line && line.length + 1 + w.length > width) { out.push(line); line = w; } else line = (line + " " + w).trim(); });
    out.push(line);
    if (out.length > max) { out.length = max; out[max - 1] = out[max - 1].slice(0, width - 1).trim() + "…"; }
    return out;
  }
  function swimlane(seq, labs, future) {
    const LL = 150, PAD = 18, COL = 170, BW = 146, BH = 86, LH = 134;
    const roles = [...new Set(seq.map((s) => s.role || "Unassigned"))];
    const W = LL + PAD * 2 + COL * seq.length - (COL - BW), H = LH * roles.length;
    const o = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Figtree, Helvetica, Arial, sans-serif" role="img" aria-label="Swimlane process map">`,
      `<defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#8492B8"/></marker></defs>`,
      `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="12" fill="#fff" stroke="#E3E8F2"/>`];
    roles.forEach((r, i) => {
      const y = i * LH;
      if (i % 2) o.push(`<rect x="1" y="${y}" width="${W - 2}" height="${LH}" fill="#F7F9FD"/>`);
      if (i) o.push(`<line x1="1" y1="${y}" x2="${W - 1}" y2="${y}" stroke="#E3E8F2"/>`);
      const ls = wrap(r.toUpperCase(), 17, 3);
      ls.forEach((ln, k) => o.push(`<text x="14" y="${y + LH / 2 + 4 + (k - 0.5 * (ls.length - 1)) * 14}" font-family="IBM Plex Mono, monospace" font-size="11" letter-spacing="1" fill="#2F66E6">${x(ln)}</text>`));
    });
    o.push(`<line x1="${LL}" y1="1" x2="${LL}" y2="${H - 1}" stroke="#E3E8F2"/>`);
    const pos = seq.map((s, i) => [LL + PAD + i * COL, roles.indexOf(s.role || "Unassigned") * LH + (LH - BH) / 2 - 8]);
    for (let i = 0; i < seq.length - 1; i++) {
      const [x1, y1] = pos[i], [x2, y2] = pos[i + 1], a = [x1 + BW, y1 + BH / 2], b = [x2, y2 + BH / 2];
      if (a[1] === b[1]) o.push(`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0] - 1}" y2="${b[1]}" stroke="#8492B8" stroke-width="1.4" marker-end="url(#arr)"/>`);
      else { const xm = a[0] + (COL - BW) / 2; o.push(`<path d="M${a[0]},${a[1]} H${xm} V${b[1]} H${b[0] - 1}" fill="none" stroke="#8492B8" stroke-width="1.4" stroke-dasharray="4 3" marker-end="url(#arr)"/>`); }
    }
    seq.forEach((s, i) => {
      const [bx, by] = pos[i];
      let fill, note, nc = "#5B6785";
      if (future) { const st = s.status || "kept"; fill = { kept: "#E8ECF6", new: "#2EC4B6" }[st] || "#BFD7FF"; note = { kept: "", new: "new step" }[st] ?? st; }
      else { const lab = labs[s.n] || ""; fill = COLORS[lab] || "#fff"; note = lab; if (lab === "Waiting") nc = "#B7791F"; }
      if (s.kind === "decision") { const c = 12; o.push(`<polygon points="${bx + c},${by} ${bx + BW - c},${by} ${bx + BW},${by + BH / 2} ${bx + BW - c},${by + BH} ${bx + c},${by + BH} ${bx},${by + BH / 2}" fill="${fill}" stroke="#5B6785"/>`); }
      else o.push(`<rect x="${bx}" y="${by}" width="${BW}" height="${BH}" rx="8" fill="${fill}" stroke="#5B6785"/>`);
      const ls = wrap(`${future ? i + 1 : s.n}. ${s.text}`, s.kind === "decision" ? 19 : 23, 5), top = by + BH / 2 - (ls.length - 1) * 7 + 4;
      o.push(`<text text-anchor="middle" font-size="11.5" fill="#081026">${ls.map((ln, k) => `<tspan x="${bx + BW / 2}" y="${top + k * 14}">${x(ln)}</tspan>`).join("")}</text>`);
      if (note) o.push(`<text x="${bx + BW / 2}" y="${by + BH + 15}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="${nc}">${x(note)}</text>`);
    });
    o.push("</svg>");
    return o.join("");
  }

  function applyChanges(steps, p) {
    const ch = Object.fromEntries(p.changes.map((c) => [c.n, c])), merged = {};
    p.changes.forEach((c) => { if (dec["c" + c.n] === "accept" && c.action === "combine" && c.combine_with) merged[c.combine_with] = c; });
    const out = [];
    steps.forEach((s) => {
      const c = ch[s.n];
      let st = { text: s.text, role: s.role, kind: s.kind, status: "kept" };
      if (c && dec["c" + s.n] === "accept" && c.action !== "keep") {
        if (c.action === "remove" || c.action === "combine") st = null;
        else st = { ...st, text: c.new_text || s.text, status: c.action, role: c.action === "automate" ? "System" : (c.new_role || st.role) };
      }
      if (st && merged[s.n]) { if (merged[s.n].new_text) st.text = merged[s.n].new_text; if (st.status === "kept") st.status = "combine"; }
      if (st) out.push(st);
      p.new_steps.forEach((a, i) => { if (a.after_n === s.n && dec["a" + i] === "accept") out.push({ text: a.text, role: a.role, kind: "step", status: "new" }); });
    });
    return out;
  }
  const handoffs = (seq) => { const r = seq.map((s) => s.role || "").filter((x) => x.toLowerCase() !== "system"); return r.slice(1).filter((x, i) => x !== r[i]).length; };

  function draw(el, svg) { $(el).innerHTML = svg; }

  function renderLabels() {
    const lab = Object.fromEntries(ex.labels.map((l) => [l.n, l]));
    const flagged = ex.labels.filter((l) => l.confidence !== "high").length;
    $("flag-note").innerHTML = `${flagged} label${flagged === 1 ? " is" : "s are"} medium or low confidence (marked <span class="lw-flag">check</span>): look at those first.`;
    $("labels").innerHTML = ex.steps.map((s) => {
      const l = lab[s.n] || {}, cur = labels[s.n], over = cur !== l.label;
      return `<tr class="${over ? "over" : ""}"><td>${s.n}</td><td>${esc(s.text)}<div class="la-why">${esc(l.rationale)}<br><b>Countermeasure:</b> ${esc(l.countermeasure)}</div></td>
        <td>${esc(s.role)}</td>
        <td><select data-n="${s.n}" style="background:${COLORS[cur]}" aria-label="Waste for step ${s.n}">${LABELS.map((x) => `<option${x === cur ? " selected" : ""}>${x}</option>`).join("")}</select>
          ${over ? `<div class="lw-over">overridden · AI: ${esc(l.label)}</div>` : `<div class="lw-ru">runner-up: ${esc(l.runner_up)}</div>`}</td>
        <td>${esc(l.confidence)} ${l.confidence !== "high" ? '<span class="lw-flag">check</span>' : ""}</td></tr>`;
    }).join("");
    draw("flow-current", swimlane(ex.steps, labels, false));
  }

  function renderFuture() {
    const p = ex.future, ai = Object.fromEntries(ex.labels.map((l) => [l.n, l.label]));
    $("summary").textContent = p.summary || "";
    const replaced = new Set(p.new_steps.flatMap((a) => a.replaces));
    const double = p.changes.filter((c) => replaced.has(c.n) && c.action !== "remove").map((c) => c.n);
    const vaRemoved = p.changes.filter((c) => ai[c.n] === "Value-adding" && ["remove", "combine"].includes(c.action)).map((c) => c.n);
    $("guard").innerHTML = (double.length || vaRemoved.length)
      ? `<div class="la-warn">Guardrail check: ${double.length ? `step ${double.join(", ")} is changed <b>and</b> replaced by a new step, so accept only one.` : ""} ${vaRemoved.length ? `Value-adding step ${vaRemoved.join(", ")} removed.` : ""}</div>`
      : `<div class="la-ok">Guardrail checks passed: no value-adding step removed, every change tied to its waste.</div>`;
    const stepTxt = Object.fromEntries(ex.steps.map((s) => [s.n, s.text]));
    const cards = p.changes.filter((c) => c.action !== "keep").map((c) => ({ k: "c" + c.n, head: `Step ${c.n} · ${ACT[c.action]}${double.includes(c.n) ? " ⚠️" : ""}`,
      waste: c.waste_addressed, from: stepTxt[c.n], to: c.new_text || (c.action === "remove" ? "(removed)" : ""), why: c.rationale }))
      .concat(p.new_steps.map((a, i) => ({ k: "a" + i, head: `New step after ${a.after_n} · ${esc(a.role)}`, waste: "", from: "", to: a.text,
        why: `Replaces step ${a.replaces.join(", ")}. ${a.rationale}` })));
    $("changes").innerHTML = cards.map((c) => `<div class="ar-f ${dec[c.k] || ""}" data-k="${c.k}">
      <div class="ar-f-top"><strong>${c.head}</strong>${c.waste ? `<span class="la-chip" style="background:${COLORS[c.waste] || "#eee"}">${esc(c.waste)}</span>` : ""}</div>
      ${c.from ? `<blockquote>${esc(c.from)}</blockquote>` : ""}${c.to ? `<p class="ar-rw">→ ${esc(c.to)}</p>` : ""}<p>${esc(c.why)}</p>
      <div class="ar-btns"><button type="button" data-d="accept" aria-pressed="${dec[c.k] === "accept"}">Accept</button><button type="button" data-d="reject" aria-pressed="${dec[c.k] === "reject"}">Reject</button></div></div>`).join("");
    const fut = applyChanges(ex.steps, p);
    const acc = Object.values(dec).filter((x) => x === "accept").length;
    $("m-steps").innerHTML = `${ex.steps.length} → ${fut.length}`;
    $("m-hand").innerHTML = `${handoffs(ex.steps)} → ${handoffs(fut)}`;
    $("m-acc").textContent = `${acc} of ${cards.length}`;
    draw("flow-future", swimlane(fut, {}, true));
  }

  function pick(id) {
    ex = data.examples.find((e) => e.id === id); dec = {};
    labels = Object.fromEntries(ex.labels.map((l) => [l.n, l.label]));
    document.querySelectorAll("#examples button").forEach((b) => b.classList.toggle("active", b.dataset.e === id));
    $("ex-note").textContent = ex.input === "png" ? "Input: a picture of a swimlane map (invented). The app read the steps and roles from the image."
      : ex.input === "pdf" ? "Input: a PDF procedure (invented). The app read the steps and roles from the document."
      : "Input: a pasted list of steps (invented). The text and order are kept exactly; the model adds the role for each step.";
    $("source").innerHTML = ex.input === "png" ? `<details class="panel la-src"><summary>Show the uploaded picture</summary><img src="../assets/lean-waste-classifier/sample-purchase-request-map.png" alt="Invented swimlane map of an equipment purchase request"></details>` : "";
    $("legend").innerHTML = Object.entries(COLORS).map(([w, c]) => `<span style="background:${c}">${w}</span>`).join("");
    renderLabels(); renderFuture();
  }

  fetch("../assets/lean-waste-classifier/demo-data.json").then((r) => r.json()).then((d) => {
    data = d;
    $("examples").innerHTML = d.examples.map((e) => `<button type="button" data-e="${e.id}">${esc(e.name)}</button>`).join("");
    $("examples").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) pick(b.dataset.e); });
    $("labels").addEventListener("change", (e) => { const s = e.target.closest("select"); if (!s) return; labels[+s.dataset.n] = s.value; renderLabels(); });
    $("changes").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-d]"); if (!b) return;
      const k = b.closest(".ar-f").dataset.k;
      if (dec[k] === b.dataset.d) delete dec[k]; else dec[k] = b.dataset.d;
      const y = window.scrollY; renderFuture(); window.scrollTo(0, y);
    });
    pick(d.examples[3].id);
  });
})();
