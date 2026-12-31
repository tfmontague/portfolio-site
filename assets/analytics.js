// Visitor stats with Umami (cookieless). Page views are automatic; this file names the clicks worth counting.
// Must load before Umami's own script, so the owner switch below is read first.
// Leave yourself out of the numbers: open any page once per browser with ?owner=1 (?owner=0 counts you again).
(function () {
  try {
    var owner = new URLSearchParams(location.search).get("owner");
    if (owner === "1") localStorage.setItem("umami.disabled", "1");
    if (owner === "0") localStorage.removeItem("umami.disabled");
  } catch (e) { /* storage blocked: nothing to do */ }

  function name(a) {
    var href = a.getAttribute("href") || "", url;
    if (/^mailto:/i.test(href)) return ["email-click"];
    try { url = new URL(a.href); } catch (e) { return null; }
    var host = url.hostname.replace(/^www\./, ""), path = url.pathname, m;
    if (/Topaz-Montague-Resume\.pdf$/.test(path)) return [a.hasAttribute("download") ? "resume-download" : "resume-open"];
    if (host === "linkedin.com") return ["linkedin-click"];
    if (host === "github.com") return ["github-click", path.split("/")[2] || "profile"];
    if (host === "credly.com" || host === "coursera.org") return ["credential-click", (a.querySelector(".abbr") || a).textContent.trim()];
    if (/\.streamlit\.app$/.test(host)) return ["live-app-open", host.split(".")[0]];
    if (url.origin !== location.origin) return null;
    // Opening a demo or case study counts; moving around inside one does not.
    if ((m = path.match(/^\/app\/([^/]+)\//)) && location.pathname.indexOf(m[0]) !== 0) return ["demo-open", m[1]];
    if ((m = path.match(/^\/projects\/([^/]+?)(\.html)?$/)) && !/^kit-/.test(m[1]) && path !== location.pathname) return ["case-study-open", m[1]];
    return null;
  }

  function onClick(e) {
    if (e.type === "auxclick" && e.button !== 1) return;
    var a = e.target.closest && e.target.closest("a[href]");
    var hit = a && name(a);
    if (!hit || !window.umami) return;
    var data = { page: location.pathname };
    if (hit[1]) data.item = hit[1];
    try { window.umami.track(hit[0], data); } catch (err) { /* never get in the way of the click */ }
  }
  // Capture phase, so clicks still count when the resume pop-up takes over the link.
  document.addEventListener("click", onClick, true);
  document.addEventListener("auxclick", onClick, true);
})();
