/* Giftback v2 (2026-11-25): the sub headings in the left rail. fx/case-fx.js
   draws the rail with one square per section; this adds a smaller dot per
   sub heading, placed the same way (where it sits in the page's scroll).
   The sub heading being read shows its name (the section's name steps aside
   while it does); the rest show theirs on hover. Leaves fx/case-fx.js alone, since other pages use it. */
(function () {
  var READ_LINE = 0.35; // the same line fx/case-fx.js reads sections at
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  function slug(t) { return t.toLowerCase().replace(/&[a-z]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

  function build(nav) {
    var subs = [];
    document.querySelectorAll('.gb2 [data-toc]').forEach(function (sec) {
      sec.querySelectorAll(':scope > h3').forEach(function (h) {
        if (!h.id) h.id = sec.id + '-' + slug(h.textContent);
        var a = document.createElement('a');
        a.className = 'gb2-sub';
        a.href = '#' + h.id;
        var s = document.createElement('span');
        s.textContent = h.textContent;
        a.appendChild(s);
        a.addEventListener('click', function (e) {
          e.preventDefault();
          var top = h.getBoundingClientRect().top + scrollY - innerHeight * 0.2;
          scrollTo({ top: top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
          history.replaceState(null, '', '#' + h.id);
        });
        nav.appendChild(a);
        subs.push({ h: h, sec: sec, a: a });
      });
    });
    if (!subs.length) return;

    function place() {
      var total = document.documentElement.scrollHeight - innerHeight;
      subs.forEach(function (x) {
        var at = clamp((x.h.getBoundingClientRect().top + scrollY - innerHeight * READ_LINE) / total, 0, 1);
        x.a.style.top = (at * 100) + '%';
        x.a.dataset.at = at;
      });
    }
    function mark() {
      var total = document.documentElement.scrollHeight - innerHeight;
      var p = total > 0 ? clamp(scrollY / total, 0, 1) : 0;
      var line = innerHeight * READ_LINE, cur = null, curSec = null;
      // every section counts here, also the ones without sub headings
      document.querySelectorAll('.gb2 [data-toc]').forEach(function (sec) { if (sec.getBoundingClientRect().top <= line) curSec = sec; });
      subs.forEach(function (x) { if (x.h.getBoundingClientRect().top <= line) cur = x; });
      // once the next section has started, its sub headings take over
      if (cur && cur.sec !== curSec) cur = null;
      subs.forEach(function (x) {
        x.a.classList.toggle('is-read', +x.a.dataset.at <= p + 0.001);
        x.a.setAttribute('aria-current', x === cur ? 'true' : 'false');
      });
      nav.classList.toggle('gb2-sub-on', !!cur);
    }
    place();
    mark();
    addEventListener('resize', function () { place(); mark(); });
    addEventListener('load', function () { place(); mark(); });
    // pictures loading lazily change the page's height, so place again as they arrive
    document.querySelectorAll('.gb2 img[loading="lazy"]').forEach(function (img) { img.addEventListener('load', place); });
    var queued = false;
    addEventListener('scroll', function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; mark(); });
    }, { passive: true });
  }

  // the rail is built once the page is ready; wait for it
  var tries = 0;
  (function wait() {
    var nav = document.querySelector('.fx-rail');
    if (nav) return build(nav);
    if (++tries < 100) setTimeout(wait, 50);
  })();
})();
