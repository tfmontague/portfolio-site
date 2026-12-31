// Shared frame for the portfolio's instant-demo apps: menu, top bar, light/dark toggle, small helpers.
(function () {
  var ICONS = {
    home: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
    plus: "M12 5v14M5 12h14",
    list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
    check: "M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11",
    chart: "M3 3v18h18M7 15l4-4 3 3 5-6",
    card: "M4 4h16v16H4zM8 9h8M8 13h8M8 17h5",
    moon: "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z",
    sun: "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4",
    ext: "M14 3h7v7M21 3l-9 9M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5"
  };
  var DISCLAIMER = "Independent portfolio project built with synthetic data. Not affiliated with or endorsed by any employer or client. Visits are counted anonymously with Umami, without cookies.";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function icon(name, size) {
    size = size || 18;
    return '<svg aria-hidden="true" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + (ICONS[name] || name) + '"></path></svg>';
  }
  // Browser storage can be missing or blocked; every read and write is guarded.
  var store = {
    get: function (k, fallback) { try { var v = localStorage.getItem(k); return v == null ? fallback : JSON.parse(v); } catch (e) { return fallback; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
  };

  function setTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    var b = document.getElementById("theme-btn");
    if (b) b.setAttribute("aria-checked", t === "light" ? "true" : "false");
    store.set("pf.theme", t);
  }

  function frame(cfg) {
    var nav = cfg.nav.map(function (n) {
      var cur = n.id === cfg.active ? ' aria-current="page"' : "";
      var tgt = n.external ? ' target="_blank" rel="noopener"' : "";
      var badge = n.badge != null ? '<span class="badge" data-badge="' + esc(n.id) + '">' + esc(n.badge) + "</span>" : "";
      return '<a href="' + esc(n.href) + '"' + cur + tgt + ">" + icon(n.icon) + '<span class="label">' + esc(n.label) + "</span>" + (n.external ? icon("ext", 14) : "") + badge + "</a>";
    }).join("");
    var light = document.documentElement.getAttribute("data-theme") === "light";
    var side =
      '<aside class="side" aria-label="App navigation">' +
      '<a class="brand" href="' + esc(cfg.home) + '"><span class="brand-mark">' + esc(cfg.mark) + "</span>" + esc(cfg.name) + "</a>" +
      '<div class="ws">Workspace<span>Demo workspace (invented)</span></div>' +
      '<nav class="nav" aria-label="Main">' + nav + "</nav>" +
      '<div class="side-foot"><div class="links"><a href="' + esc(cfg.site) + 'index.html">Portfolio</a><a href="' + esc(cfg.site) + 'projects.html">Projects</a><a href="' + esc(cfg.site) + 'assets/Topaz-Montague-Resume.pdf?v=7976500c">Resume</a></div>' +
      '<div class="user"><span class="avatar" aria-hidden="true">DU</span><span><b>Demo user</b><small>' + esc(cfg.role || "Reviewer") + "</small></span></div></div>" +
      "</aside>";
    var top =
      '<header class="topbar"><p class="crumb">' + cfg.crumb + "</p>" +
      '<div class="tools">' +
      '<button type="button" id="theme-btn" class="theme" role="switch" aria-checked="' + (light ? "true" : "false") + '" aria-label="Light mode">' + icon("moon", 16) + '<span class="track" aria-hidden="true"><span class="knob"></span></span>' + icon("sun", 16) + "</button>" +
      (cfg.live ? '<a class="btn btn-primary" href="' + esc(cfg.live) + '" target="_blank" rel="noopener">' + esc(cfg.liveLabel || "Run on your own input") + "</a>" : "") +
      "</div></header>" +
      '<p class="disclaimer">' + DISCLAIMER + "</p>";
    var root = document.getElementById("app");
    var main = root.innerHTML;
    root.className = "app";
    root.innerHTML = side + '<div class="mainwrap">' + top + '<main class="content" id="main">' + main + "</main></div>";
    document.getElementById("theme-btn").addEventListener("click", function () {
      setTheme(document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light");
    });
  }

  window.PF = { esc: esc, icon: icon, store: store, frame: frame, setTheme: setTheme };
})();
