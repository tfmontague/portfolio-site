// Click a screenshot to see it enlarged; click outside it, the close button or press Esc to close.
(function () {
  var box = document.createElement("div");
  box.className = "lightbox";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.setAttribute("aria-label", "Enlarged screenshot");
  box.innerHTML = '<button type="button" class="lightbox-close" aria-label="Close">&times;</button><figure><img alt=""><figcaption></figcaption></figure>';
  document.body.appendChild(box);
  var img = box.querySelector("img"), cap = box.querySelector("figcaption"), last = null;
  function close() { box.classList.remove("open"); document.body.style.overflow = ""; if (last) last.focus(); }
  document.addEventListener("click", function (e) {
    var a = e.target.closest(".ov-shots a, article a");
    if (a && a.querySelector("img") && !box.contains(a)) {
      e.preventDefault();
      var src = a.querySelector("img");
      img.src = a.getAttribute("href"); img.alt = src.alt;
      var fc = a.closest("figure") && a.closest("figure").querySelector("figcaption");
      var nxt = !fc && a.closest("p") && a.closest("p").nextElementSibling;
      cap.textContent = fc ? fc.textContent : (nxt && nxt.querySelector("em") ? nxt.textContent : src.alt);
      last = a; box.classList.add("open"); document.body.style.overflow = "hidden";
      box.querySelector(".lightbox-close").focus();
      return;
    }
    if (box.classList.contains("open") && (e.target === box || e.target.closest(".lightbox-close") || e.target.tagName === "FIGURE")) close();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && box.classList.contains("open")) close(); });
})();
