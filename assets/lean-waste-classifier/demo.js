(function () {
  const LABELS = ["Defects", "Overproduction", "Waiting", "Non-utilized talent", "Transportation",
    "Inventory", "Motion", "Extra-processing", "Value-adding"];
  const COLORS = { "Defects": "#F4B4B4", "Overproduction": "#F9D29C", "Waiting": "#FBE59B", "Non-utilized talent": "#D9C7F2",
    "Transportation": "#BFD7FF", "Inventory": "#C8E6C9", "Motion": "#B8E8F0", "Extra-processing": "#F7C6E0", "Value-adding": "#2EC4B6" };
  const ACT = { keep: "Keep", remove: "Remove", simplify: "Simplify", automate: "Automate", combine: "Combine", move: "Move to another role" };
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let data, ex, labels = {}, dec = {}, renderSeq = 0;
  mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: "base", flowchart: { htmlLabels: true, wrappingWidth: 400 } });

  // ---- same logic as process.py ----
  function q(s, width = 30, limit = 95) {
    s = s.length > limit ? s.slice(0, limit).replace(/\s+\S*$/, "") + "…" : s;
    const out = []; let line = "";
    s.replace(/"/g, "'").replace(/#/g, "no.").split(/\s+/).forEach((w) => {
      if (line && line.length + w.length > width) { out.push(line); line = w; } else line = (line + " " + w).trim();
    });
    out.push(line); return out.join("<br/>");
  }
  function mermaidCode(seq, labs, future) {
    const L = ["flowchart TD"], roles = [...new Set(seq.map((s) => s.role || "Unassigned"))];
    roles.forEach((r, ri) => {
      L.push(`  subgraph L${ri}["${q(r, 40)}"]`);
      seq.forEach((s, i) => {
        if ((s.role || "Unassigned") !== r) return;
        const t = q(`${s.n ?? i + 1}. ${s.text}`);
        L.push(s.kind === "decision" ? `    s${i}{{"${t}"}}` : `    s${i}["${t}"]`);
      });
      L.push("  end");
    });
    seq.slice(1).forEach((_, i) => L.push(`  s${i} --> s${i + 1}`));
    Object.entries(COLORS).forEach(([w, c]) => L.push(`  classDef ${w.replace(/[ -]/g, "")} fill:${c},stroke:#081026,color:#081026`));
    L.push("  classDef kept fill:#E8ECF6,stroke:#8492B8,color:#081026", "  classDef changed fill:#BFD7FF,stroke:#2F66E6,color:#081026",
      "  classDef added fill:#2EC4B6,stroke:#1A8F86,color:#081026");
    seq.forEach((s, i) => {
      const cls = future ? ({ kept: "kept", new: "added" }[s.status] || "changed") : (labs[s.n] || "").replace(/[ -]/g, "");
      if (cls) L.push(`  class s${i} ${cls}`);
    });
    return L.join("\n");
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

  async function draw(el, code) {
    const id = "m" + (++renderSeq);
    try { const { svg } = await mermaid.render(id, code); $(el).innerHTML = svg; }
    catch (e) { $(el).innerHTML = `<p class="hint">Diagram could not be drawn.</p>`; }
  }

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
    draw("flow-current", mermaidCode(ex.steps, labels, false));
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
    draw("flow-future", mermaidCode(fut, {}, true));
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
