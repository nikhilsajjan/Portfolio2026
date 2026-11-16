/* Home 2026-11-11 (v17, v17.1): press previews. Local only.
   A card whose title links out to an article (a.title[data-press="<id>"])
   opens that article's preview here instead: a small panel with the logo,
   headline, source and date, one line, and a link out. VCCircle can't be
   embedded (it only lets its own site frame it), so the article itself opens
   in a new tab. Cmd/Ctrl/Shift/middle click still go straight to it.
   The panel is the <dialog id="press-<id>"> in the page. */
(function () {
  // capture on document: the engine's row listener would stop the click first
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.title[data-press]');
    if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var d = document.getElementById('press-' + a.getAttribute('data-press'));
    if (!d || !d.showModal) return;
    e.preventDefault();
    d.showModal();
  }, true);
  document.querySelectorAll('dialog.press').forEach(function (d) {
    // a click on the dim backdrop (outside the panel) closes it
    d.addEventListener('click', function (e) {
      var r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
    });
    d.querySelector('.press-close').addEventListener('click', function () { d.close(); });
    // the outbound link closes it too, so the page is as it was on return
    d.querySelector('.press-go').addEventListener('click', function () { setTimeout(function () { d.close(); }, 0); });
  });
})();
