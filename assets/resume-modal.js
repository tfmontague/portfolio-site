// Open the resume in a popup over the page; click outside it, the close button or press Esc to close.
// Desktop shows the PDF itself. Phones and tablets can't show a PDF inside a page, so they get
// page images of the same resume (assets/resume/page-N.jpg), with a Download PDF link.
(function () {
  var touch = window.matchMedia("(max-width: 760px), (pointer: coarse)").matches;
  var box = null, last = null;
  function pages(href) {
    var q = href.indexOf("?") >= 0 ? href.slice(href.indexOf("?")) : "";
    var base = href.replace(/Topaz-Montague-Resume\.pdf.*$/, "resume/page-");
    var html = "";
    for (var i = 1; i <= 3; i++) {
      html += '<img src="' + base + i + ".jpg" + q + '" alt="Resume of Topaz Montague, page ' + i + '" loading="lazy" onerror="this.remove()">';
    }
    return '<div class="resume-pages">' + html + "</div>";
  }
  function build(href) {
    box = document.createElement("div");
    box.className = "resume-modal";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "Resume");
    box.innerHTML = '<div class="resume-panel"><div class="resume-bar"><span>Resume · Topaz Montague</span>' +
      '<span class="resume-actions"><a href="' + href + '" download>Download PDF</a>' +
      '<button type="button" class="resume-close" aria-label="Close">&times;</button></span></div>' +
      (touch ? pages(href) : '<iframe title="Resume of Topaz Montague" src="' + href + '#view=FitH&navpanes=0"></iframe>') + "</div>";
    document.body.appendChild(box);
    box.addEventListener("click", function (e) {
      if (e.target === box || e.target.closest(".resume-close")) close();
    });
  }
  function open(href, link) {
    if (!box) build(href);
    last = link; box.classList.add("open"); document.body.style.overflow = "hidden";
    box.querySelector(".resume-close").focus();
  }
  function close() { box.classList.remove("open"); document.body.style.overflow = ""; if (last) last.focus(); }
  document.addEventListener("click", function (e) {
    var a = e.target.closest('a[href*="Topaz-Montague-Resume.pdf"]');
    if (!a || a.hasAttribute("download") || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    open(a.getAttribute("href"), a);
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && box && box.classList.contains("open")) close(); });
})();
