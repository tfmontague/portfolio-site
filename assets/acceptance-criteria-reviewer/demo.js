(function () {
  const CAT = { ambiguous_term: "Ambiguous word or phrase", untestable: "Not testable",
    missing_edge_case: "Missing edge case", not_gwt: "Not in Given/When/Then form", invest: "INVEST problem" };
  const PTS = { high: 25, medium: 12, low: 5 };
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let data, set, dec = {};

  const key = (s, i) => `${s.id}#${i}`;
  const storyScore = (s, acc) => Math.max(0, 100 - s.findings.reduce((t, f, i) => t + (acc && dec[key(s, i)] === "accept" ? 0 : PTS[f.severity] || 0), 0));
  const setScore = (acc) => Math.round(set.stories.reduce((t, s) => t + storyScore(s, acc), 0) / set.stories.length);

  function revised(s) {
    const crit = [...s.criteria], todo = [];
    s.findings.forEach((f, i) => {
      if (dec[key(s, i)] !== "accept") return;
      const rw = f.suggested_rewrite.replace(/^Add:\s*/, "");
      const ph = (f.phrase || "").trim().replace(/\.$/, "").toLowerCase();
      const k = ph ? crit.findIndex((c) => (typeof c === "string" ? c : c.text).toLowerCase().includes(ph)) : -1;
      if ((f.category === "ambiguous_term" || f.category === "untestable") && k >= 0) crit[k] = { text: rw, changed: true };
      else if (f.category === "missing_edge_case") crit.push({ text: rw, added: true });
      else todo.push(`${CAT[f.category]}: ${rw}`);
    });
    return { crit, todo };
  }

  function renderScore() {
    const b = setScore(false), a = setScore(true);
    $("score-before").textContent = b; $("score-after").textContent = a;
    $("score-after").className = "ar-big" + (a > b ? " up" : "");
    const v = Object.values(dec);
    $("decisions").textContent = `${v.filter((x) => x === "accept").length} accepted · ${v.filter((x) => x === "reject").length} rejected`;
  }

  function renderReview() {
    $("review").innerHTML = set.stories.map((s) => {
      const fs = s.findings.map((f, i) => {
        const d = dec[key(s, i)] || "";
        return `<div class="ar-f ${d}" data-k="${key(s, i)}">
          <div class="ar-f-top"><span class="ar-sev sev-${f.severity}">${f.severity}</span><strong>${CAT[f.category]}</strong></div>
          ${f.phrase ? `<blockquote>${esc(f.phrase)}</blockquote>` : ""}
          <p>${esc(f.issue)}</p>
          <p class="ar-rw"><b>Suggested:</b> ${esc(f.suggested_rewrite)}</p>
          <div class="ar-btns"><button type="button" data-d="accept" aria-pressed="${d === "accept"}">Accept</button><button type="button" data-d="reject" aria-pressed="${d === "reject"}">Reject</button></div>
        </div>`;
      }).join("");
      return `<article class="panel ar-story">
        <div class="ar-head"><h3>${s.id} · ${esc(s.title)}</h3><span class="ar-pill">score ${storyScore(s, true)}</span></div>
        <p class="ar-text"><em>${esc(s.story)}</em></p>
        <ul class="ar-crit">${s.criteria.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
        ${s.findings.length ? fs : `<p class="ar-clean">No problems found.</p>`}
      </article>`;
    }).join("");
  }

  function renderRevised() {
    $("revised").innerHTML = set.stories.map((s) => {
      const r = revised(s);
      return `<article class="panel ar-story"><h3>${s.id} · ${esc(s.title)}</h3><p class="ar-text"><em>${esc(s.story)}</em></p>
        <ul class="ar-crit">${r.crit.map((c) => typeof c === "string" ? `<li>${esc(c)}</li>`
          : `<li class="${c.added ? "added" : "changed"}">${esc(c.text)} <span class="ar-tag">${c.added ? "added" : "rewritten"}</span></li>`).join("")}</ul>
        ${r.todo.length ? `<p class="m-label">Still to do (your call)</p><ul class="ar-todo">${r.todo.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
      </article>`;
    }).join("");
  }

  function render() { renderScore(); renderReview(); renderRevised(); }

  function pick(id) {
    set = data.sets.find((s) => s.id === id); dec = {};
    document.querySelectorAll("#sets button").forEach((b) => b.classList.toggle("active", b.dataset.s === id));
    $("set-note").textContent = set.context;
    render();
  }

  fetch("../assets/acceptance-criteria-reviewer/demo-data.json").then((r) => r.json()).then((d) => {
    data = d;
    $("sets").innerHTML = d.sets.map((s) => `<button type="button" data-s="${s.id}">${esc(s.name)}</button>`).join("");
    $("sets").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) pick(b.dataset.s); });
    $("review").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-d]"); if (!b) return;
      const k = b.closest(".ar-f").dataset.k;
      dec[k] = dec[k] === b.dataset.d ? undefined : b.dataset.d;
      if (!dec[k]) delete dec[k];
      const y = window.scrollY; render(); window.scrollTo(0, y);
    });
    $("reset").onclick = () => { dec = {}; render(); };
    const sw = () => { const rv = $("view-revised").checked; $("review").hidden = rv; $("revised").hidden = !rv; };
    $("view-review").onchange = sw; $("view-revised").onchange = sw;
    pick(d.sets[0].id);
  });
})();
