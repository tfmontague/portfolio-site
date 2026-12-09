(function () {
  const DOMAINS = ["Scope & goals", "Integrations", "Data & compliance",
    "Stakeholders & governance", "Timeline & resourcing", "Change readiness & training"];
  const COLORS = { 1: "#2EC4B6", 2: "#7FD8C9", 3: "#F5A524", 4: "#F07B3F", 5: "#D64545" };
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let data, client, step = 0;

  function assessment() {
    const n = client.turns.length;
    return step >= n ? client.steps[client.steps.length - 1] : client.steps[step];
  }

  function render() {
    const n = client.turns.length, a = assessment();
    $("step").max = n; $("step").value = step; $("step-out").textContent = `${step} of ${n}`;
    $("prev").disabled = step === 0; $("next").disabled = step === n;
    $("next").textContent = step === n - 1 ? "Finish →" : "Next →";

    let html = "";
    client.turns.slice(0, step).forEach((t, i) => {
      html += `<div class="dc-q"><span class="dc-tag">Q${i + 1} · ${esc(t.domain)}</span>${esc(t.question)}</div>`;
      html += `<div class="dc-a">${esc(t.answer)}</div>`;
    });
    if (step < n && a.next_question) {
      const q = a.next_question;
      html += `<div class="dc-q dc-next"><span class="dc-tag">Next question · ${esc(q.domain)}</span>${esc(q.text)}` +
        `<span class="dc-why">Why: ${esc(q.why)}</span></div>`;
    } else if (step === n) {
      html += `<div class="dc-done">Interview complete. Summary and kickoff plan are ready for the implementation lead to review.</div>`;
    }
    $("chat").innerHTML = html;
    requestAnimationFrame(() => { const c = $("chat"); c.scrollTop = c.scrollHeight; });

    const scores = Object.fromEntries((a.domain_scores || []).map((d) => [d.domain, d]));
    $("domains").innerHTML = DOMAINS.map((dom) => {
      const d = scores[dom] || { risk: 3, confidence: "low", evidence: "Not discussed yet." };
      const r = +d.risk || 3, low = d.confidence === "low";
      return `<div class="dc-dom"><div class="dc-dom-top"><strong>${esc(dom)}</strong><span>risk ${r}/5 · ${esc(d.confidence)}</span></div>` +
        `<div class="dc-bar" role="img" aria-label="${esc(dom)} risk ${r} of 5"><i style="width:${r * 20}%;background:${COLORS[r]};opacity:${low ? 0.4 : 1}"></i></div>` +
        `<p>${esc(d.evidence)}</p></div>`;
    }).join("");

    const risks = a.top_risks || [];
    $("risks-panel").hidden = !risks.length;
    $("risks").innerHTML = risks.map((t) =>
      `<div class="dc-risk sev-${esc(t.severity)}"><strong>${esc(t.risk)}</strong>` +
      `<p>${esc(t.domain)} · ${esc(t.severity)} · Mitigation: ${esc(t.mitigation)}</p></div>`).join("");

    const plan = step === n ? (a.kickoff_plan || []) : [];
    $("plan-panel").hidden = !plan.length;
    $("plan").innerHTML = plan.length ? `<table><thead><tr><th>When</th><th>Action</th><th>Owner</th></tr></thead><tbody>` +
      plan.map((p) => `<tr><td>${esc(p.week)}</td><td>${esc(p.action)}</td><td>${esc(p.owner)}</td></tr>`).join("") +
      `</tbody></table>` : "";
  }

  function pick(id) {
    client = data.clients.find((c) => c.id === id); step = 0;
    document.querySelectorAll("#clients button").forEach((b) => b.classList.toggle("active", b.dataset.c === id));
    $("client-note").textContent = `${client.profile} Interviewee: ${client.role}.` +
      (client.heldout ? " Held-out client: written after the prompt was tuned." : "");
    render();
  }

  fetch("../assets/discovery-copilot/demo-data.json").then((r) => r.json()).then((d) => {
    data = d;
    $("clients").innerHTML = d.clients.map((c) =>
      `<button type="button" data-c="${c.id}">${esc(c.name)}${c.heldout ? " ·&nbsp;held-out" : ""}</button>`).join("");
    $("clients").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) pick(b.dataset.c); });
    $("prev").onclick = () => { step = Math.max(0, step - 1); render(); };
    $("next").onclick = () => { step = Math.min(client.turns.length, step + 1); render(); };
    $("step").oninput = (e) => { step = +e.target.value; render(); };
    pick(d.clients[0].id);
  });
})();
