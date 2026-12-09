(function () {
  const LABELS = ["Defects", "Overproduction", "Waiting", "Non-utilized talent", "Transportation",
    "Inventory", "Motion", "Extra-processing", "Value-adding"];
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let data, map, expert = {};

  function renderSide() {
    const labels = map.steps.map((s) => expert[s.n] || s.label);
    const va = labels.filter((l) => l === "Value-adding").length;
    $("va").textContent = `${va} of ${labels.length}`;
    const ov = map.steps.filter((s) => expert[s.n] && expert[s.n] !== s.label);
    $("ov").textContent = ov.length;
    const counts = LABELS.slice(0, 8).map((l) => [l, labels.filter((x) => x === l).length]);
    const max = Math.max(1, ...counts.map((c) => c[1]));
    $("bars").innerHTML = counts.map(([l, c]) => `<div class="lw-row"><span>${l}</span><div class="lw-track"><i style="width:${c / max * 100}%"></i></div><b>${c}</b></div>`).join("");
    $("log").innerHTML = ov.length ? `<table><thead><tr><th>#</th><th>AI</th><th>You</th></tr></thead><tbody>` +
      ov.map((s) => `<tr><td>${s.n}</td><td>${esc(s.label)}</td><td>${esc(expert[s.n])}</td></tr>`).join("") + `</tbody></table>`
      : `<p class="hint">No overrides yet. Change a label to record one.</p>`;
  }

  function renderSteps() {
    const flagged = map.steps.filter((s) => s.confidence !== "high").length;
    $("flag-note").innerHTML = `<b>${map.steps.length} steps labeled.</b> ${flagged} ${flagged === 1 ? "is" : "are"} medium or low confidence (marked <span class="lw-flag">check</span>): look at those first.`;
    $("steps").innerHTML = map.steps.map((s) => {
      const cur = expert[s.n] || s.label, over = cur !== s.label;
      return `<article class="panel lw-step${over ? " over" : ""}">
        <div class="lw-top"><span class="lw-n">${s.n}</span><p>${esc(s.text)}</p></div>
        <div class="lw-meta">
          <label class="lw-sel ${cur === "Value-adding" ? "va" : ""}"><span class="sr-only">Label for step ${s.n}</span>
            <select data-n="${s.n}">${LABELS.map((l) => `<option${l === cur ? " selected" : ""}>${l}</option>`).join("")}</select></label>
          <span class="lw-conf c-${s.confidence}">${s.confidence} confidence</span>
          ${s.confidence !== "high" ? `<span class="lw-flag">check</span>` : ""}
          <span class="lw-ru">runner-up: ${esc(s.runner_up)}</span>
          ${over ? `<span class="lw-over">overridden · AI said ${esc(s.label)}</span>` : ""}
        </div>
        <p class="lw-why">${esc(s.rationale)}</p>
        <p class="lw-cm"><b>Countermeasure:</b> ${esc(s.countermeasure)}</p>
      </article>`;
    }).join("");
  }

  function pick(id) {
    map = data.maps.find((m) => m.id === id); expert = {};
    document.querySelectorAll("#maps button").forEach((b) => b.classList.toggle("active", b.dataset.m === id));
    renderSteps(); renderSide();
  }

  fetch("../assets/lean-waste-classifier/demo-data.json").then((r) => r.json()).then((d) => {
    data = d;
    $("maps").innerHTML = d.maps.map((m) => `<button type="button" data-m="${m.id}">${esc(m.name)}</button>`).join("");
    $("maps").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) pick(b.dataset.m); });
    $("steps").addEventListener("change", (e) => {
      const sel = e.target.closest("select"); if (!sel) return;
      const n = +sel.dataset.n, s = map.steps.find((x) => x.n === n);
      if (sel.value === s.label) delete expert[n]; else expert[n] = sel.value;
      const y = window.scrollY; renderSteps(); renderSide(); window.scrollTo(0, y);
    });
    pick(d.maps[0].id);
  });
})();
