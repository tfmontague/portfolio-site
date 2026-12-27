// Projects page demo clips: play only while mostly on screen, never for reduced-motion visitors,
// and always pausable (WCAG 2.2.2). Clips are silent and show synthetic data.
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var figs = document.querySelectorAll('.pc-clip');
  var PLAY = '<svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12"><path d="M3 1.5v9l7.5-4.5z" fill="currentColor"/></svg>';
  var PAUSE = '<svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12"><rect x="2" y="1.5" width="2.6" height="9" rx="1" fill="currentColor"/><rect x="7.4" y="1.5" width="2.6" height="9" rx="1" fill="currentColor"/></svg>';
  function setBtn(btn, playing) {
    btn.innerHTML = playing ? PAUSE : PLAY;
    btn.setAttribute('aria-label', playing ? 'Pause demo clip' : 'Play demo clip');
    btn.setAttribute('aria-pressed', playing ? 'false' : 'true');
  }
  function play(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  figs.forEach(function (fig) {
    var v = fig.querySelector('video'), btn = fig.querySelector('.pc-pause');
    if (!v || !btn) return;
    v.dataset.user = reduce ? 'paused' : '';
    setBtn(btn, false);
    v.addEventListener('play', function () { setBtn(btn, true); });
    v.addEventListener('pause', function () { setBtn(btn, false); });
    btn.addEventListener('click', function () {
      if (v.paused) { v.dataset.user = ''; play(v); } else { v.dataset.user = 'paused'; v.pause(); }
    });
  });
  if (reduce || !('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var v = e.target;
      if (e.isIntersecting && e.intersectionRatio >= 0.6) { if (v.dataset.user !== 'paused') play(v); }
      else if (!v.paused) { v.pause(); }
    });
  }, { threshold: [0, 0.6] });
  figs.forEach(function (fig) { var v = fig.querySelector('video'); if (v) io.observe(v); });
})();
