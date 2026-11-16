/* Home media v17 (2026-11-11), index_2026-11-11_v17.html. Local only.
   fx/home-media-2026-11-09.js with the loops and stills from videos/high or
   videos/low (videos/README.md), and data-hmm-still rows (the lab cards)
   whose image zooms in a little instead of playing a loop.
   Before: home media iterations (2026-11-09), index_2026-11-09_v13.html.
   Reads ?it=<layout>,<add-on>,... (fx/home-media-list-2026-11-09.js), sets
   html[data-hmm] for fx/home-media-2026-11-09.css and gives every work row
   its image: a poster, and a muted loop that plays on hover. Rows with no
   images yet get a dot tile. Where there is no hover (phones), or with the
   m-inview add-on, the image nearest the middle of the screen plays instead.
   ?bar=0 hides the switcher (the index's thumbnails), ?at=work scrolls to
   the work list. On the page: [ and ] step through the layouts, \ hides the
   bar. */
(function () {
  var root = document.documentElement;
  var list = window.HMM_LIST || [];
  var q = new URLSearchParams(location.search);
  var byId = {};
  list.forEach(function (it) { byId[it.id] = it; });

  // one layout (the last named wins), any number of add-ons
  var layout = null, mods = [];
  // a version page can fix its mix (window.HMM_FIXED, e.g. v14); ?it= still
  // overrides, except on the live home (window.HMM_LIVE): no ?it, no switcher
  if (window.HMM_LIVE) { q.delete('it'); q.set('bar', '0'); }
  (q.get('it') || window.HMM_FIXED || '').split(',').forEach(function (x) {
    x = x.trim();
    var it = byId[x];
    if (!it) return;
    if (it.kind === 'layout') layout = it;
    if (it.kind === 'mod' && mods.indexOf(x) < 0) mods.push(x);
  });
  var on = (layout ? [layout.id] : []).concat(mods);
  if (on.length) root.setAttribute('data-hmm', on.join(' '));
  var has = function (id) { return on.indexOf(id) > -1; };

  // v17: high when the screen has the pixels for it (a 1440 window on a sharp
  // screen, or a big one); phones and small windows get the 960 files.
  // Chosen once, at load.
  var DIR = 'videos/' + (innerWidth * (devicePixelRatio || 1) >= 1800 ? 'high' : 'low') + '/home/';
  // photos, the talk's still and Muvin's logo look the same in both themes: one file each
  var ONE = /^(lab-|knob$|muvin$)/;
  // a row's loop: data-hmm-key (rows the live home has no preview for, e.g.
  // the featured talk in v14) or its data-preview
  function keyOf(row) { return row.getAttribute('data-hmm-key') || row.dataset.preview || ''; }
  // and its loop, when that isn't the poster's name (data-hmm-loop: the
  // featured talk plays the Sketch tales film, v14)
  function loopOf(row) { return row.getAttribute('data-hmm-loop') || keyOf(row); }
  var theme = function () { return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; };
  var src = function (key, ext) { return DIR + key + '-' + (ONE.test(key) ? 'light' : theme()) + '.' + ext; };
  var canHover = matchMedia('(hover: hover) and (pointer: fine)');
  var wide = matchMedia('(min-width: 1024px)');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ---------- a frame: poster, loop, progress line, label ---------- */
  function frame(key, name, still) {
    var box = el('div', 'hmm-media' + (key ? '' : ' is-empty') + (still ? ' is-still' : ''));
    box.setAttribute('aria-hidden', 'true');
    if (key) {
      var img = el('img', 'hmm-poster');
      img.alt = '';
      img.decoding = 'async';
      if (key !== '*') img.src = src(key, 'webp'); // '*': filled in later
      // a still (v17): no loop; "playing" zooms the image in a little
      if (still) { box.hmmKey = key; box.append(img, el('span', 'hmm-bar'), el('span', 'hmm-label')); return box; }
      var v = el('video', 'hmm-video');
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.preload = 'none';
      v.setAttribute('muted', '');
      v.setAttribute('playsinline', '');
      v.addEventListener('playing', function () { box.classList.add('is-playing'); });
      v.addEventListener('pause', function () { box.classList.remove('is-playing'); });
      box.append(img, v, el('span', 'hmm-bar'));
      box.hmmKey = key;
    } else {
      box.appendChild(el('span', 'hmm-empty', name ? name.replace(/[^A-Za-z ]/g, '').split(' ').map(function (w) { return w[0]; }).join('').slice(0, 2) : ''));
    }
    box.appendChild(el('span', 'hmm-label'));
    return box;
  }
  function load(box) {
    var v = box.querySelector('video');
    if (!v) return null;
    var want = src(box.hmmLoop || box.hmmKey, 'mp4');
    if (v.getAttribute('src') !== want) { v.setAttribute('src', want); v.preload = 'auto'; }
    return v;
  }
  // (2026-11-12) when a loop can't play, the card still comes alive: its
  // still in colour (.is-held), zooming a little unless motion is reduced.
  // Reduced motion: no loops at all. Phones in Low Power Mode refuse to
  // autoplay: play() is rejected.
  function play(box) {
    if (box && box.classList.contains('is-still')) return box.classList.add('is-playing');
    if (box && reduce) return box.classList.add('is-held');
    var v = box && load(box);
    if (!v) return;
    var p = v.play();
    if (p && p.catch) p.catch(function () { if (box.parentNode && box.parentNode.classList.contains('hmm-on')) box.classList.add('is-held'); });
  }
  function stop(box) {
    if (box) box.classList.remove('is-held');
    if (box && box.classList.contains('is-still')) return box.classList.remove('is-playing');
    var v = box && box.querySelector('video');
    if (v && !v.paused) v.pause();
  }

  if (!layout) return bar();
  // the type holds still: summaries always shown, only the image changes
  // (fx/home-media-2026-11-09.css, "the text holds still")
  root.classList.add('hmm-still');

  /* ---------- give every row its frame ---------- */
  var rows = [].slice.call(document.querySelectorAll('.section.work .list .row'));
  var frames = [];
  rows.forEach(function (row) {
    var t = row.querySelector('.title');
    var box = frame(keyOf(row), t ? t.textContent : '', row.hasAttribute('data-hmm-still'));
    box.hmmLoop = loopOf(row);
    row.hmmBox = box;
    row.classList.add('hmm-row');
    if (box.hmmKey) row.classList.add('hmm-has');
    if (layout.place === 'title' || layout.place === 'letters') {
      var title = row.querySelector('.row-title');
      if (layout.place === 'title') title.insertBefore(box, t.nextSibling);
      else if (box.hmmKey) letters(t, box);
    } else if (layout.place === 'afterhead') {
      row.insertBefore(box, row.querySelector('.row-head').nextSibling);
    } else {
      row.insertBefore(box, row.firstChild);
    }
    frames.push(box);
  });

  /* in-letters: the title's text is drawn again over the frame, black on
     white (white on black in dark), and the pair blended onto the page so
     only the letters show the image (fx/home-media-2026-11-09.css) */
  function letters(t, box) {
    // a wrapper holds the position, so the link's whole-row click area
    // (.title::after, placed against the row) stays as it is
    var w = el('span', 'hmm-tw');
    var text = t.textContent;
    while (t.firstChild) w.appendChild(t.firstChild);
    t.appendChild(w);
    var k = el('span', 'hmm-knock');
    k.setAttribute('aria-hidden', 'true');
    k.append(box, el('span', 'hmm-knock-text', text));
    w.appendChild(k);
  }

  /* ---------- the stage (split-stage) and the cursor loop (follow) ---------- */
  var stage = null, float = null;
  if (layout.id === 'split-stage') {
    stage = el('div', 'hmm-stage');
    stage.slots = [frame('*'), frame('*')];
    stage.slots.forEach(function (s) { s.classList.add('hmm-slot'); s.hmmKey = null; stage.appendChild(s); });
    stage.cur = 0;
    var work = document.querySelector('.section.work');
    work.insertBefore(stage, work.querySelector('.list'));
    showStage(firstKey(), false);
    document.querySelectorAll('.section.work .tab').forEach(function (b) {
      b.addEventListener('click', function () { setTimeout(function () { showStage(firstKey(), false); }, 0); });
    });
  }
  function firstKey() {
    var r = document.querySelector('.section.work .list:not([hidden]) .row[data-preview], .section.work .list:not([hidden]) .row[data-hmm-key]');
    return r ? keyOf(r) : null;
  }
  function showStage(key, go) {
    if (!stage) return;
    var s = stage.slots[stage.cur];
    stage.classList.toggle('is-empty', !key);
    if (!key) { stop(s); return; }
    if (s.hmmKey === key) { if (go) play(s); return; }
    var old = s;
    stage.cur = 1 - stage.cur;
    s = stage.slots[stage.cur];
    s.hmmKey = key;
    s.querySelector('img').src = src(key, 'webp');
    var v = s.querySelector('video');
    v.removeAttribute('src');
    v.load();
    if (go) play(s);
    s.classList.add('is-front');
    old.classList.remove('is-front');
    stop(old);
  }

  if (layout.id === 'follow') {
    float = frame('*');
    float.hmmKey = null;
    float.classList.add('hmm-float');
    document.body.appendChild(float);
    var fx = 0, fy = 0, tx = 0, ty = 0, running = false;
    addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY;
      if (!running) { running = true; requestAnimationFrame(step); }
    }, { passive: true });
    function step() {
      fx += (tx - fx) * (reduce ? 1 : 0.16);
      fy += (ty - fy) * (reduce ? 1 : 0.16);
      float.style.transform = 'translate(' + (fx + 24) + 'px,' + (fy - float.offsetHeight / 2) + 'px)';
      if (Math.abs(tx - fx) + Math.abs(ty - fy) > 0.5) requestAnimationFrame(step); else running = false;
    }
  }
  function showFloat(key) {
    if (!float) return;
    if (!key) { float.classList.remove('is-on'); stop(float); return; }
    if (float.hmmKey !== key) {
      float.hmmKey = key;
      float.querySelector('img').src = src(key, 'webp');
      var v = float.querySelector('video');
      v.removeAttribute('src');
      v.load();
    }
    float.classList.add('is-on');
    play(float);
  }

  /* ---------- hover: the row's frame plays ---------- */
  var current = null;
  function enter(row) {
    var box = row.hmmBox;
    if (current && current !== row && !has('m-hold')) leave(current, true);
    if (current && current !== row && has('m-hold')) { stop(current.hmmBox); current.classList.remove('hmm-on'); }
    current = row;
    row.classList.add('hmm-on');
    root.classList.add('hmm-any');
    // the stage and the cursor loop are desktop only; phones play the row's own
    if (stage && wide.matches) showStage(keyOf(row) || null, true);
    else if (float && wide.matches && canHover.matches) showFloat(keyOf(row) || null);
    else if (box.hmmKey) play(box);
  }
  function leave(row, force) {
    if (has('m-hold') && !force) return;
    row.classList.remove('hmm-on');
    stop(row.hmmBox);
    if (float) showFloat(null);
    if (current === row) { current = null; root.classList.remove('hmm-any'); }
  }
  rows.forEach(function (row) {
    // the summary is already open, so on phones one tap opens the project
    // (app.js would hold the first tap back to open the row)
    // (buttons inside a row, e.g. v16's close chip, still get their clicks)
    row.addEventListener('click', function (e) { if (!e.target.closest('button')) e.stopPropagation(); }, true);
    var hoverOnly = row.hasAttribute('data-hmm-hover');
    row.addEventListener('mouseenter', function () { if (canHover.matches && (!autoMode() || hoverOnly)) enter(row); });
    row.addEventListener('mouseleave', function () { if (canHover.matches && (!autoMode() || hoverOnly)) { leave(row); soon(); } });
    row.addEventListener('focusin', function () { enter(row); });
    row.addEventListener('focusout', function () { if (!autoMode()) leave(row); });
  });

  /* ---------- no hover (phones) or m-inview: the frame nearest the middle
     of the screen plays ---------- */
  function autoMode() { return has('m-inview') || !canHover.matches || !!window.HMM_SCROLL60; }
  var ticking = false;
  function pick() {
    ticking = false;
    if (!autoMode()) return;
    // the scroll mode runs with reduced motion too: cards come into colour, still
    if (window.HMM_SCROLL60) return scroll60();
    if (reduce) return;
    var cx = innerWidth / 2, cy = innerHeight / 2, best = null, bd = Infinity;
    rows.forEach(function (row) {
      if (!row.offsetParent) return; // a hidden tab
      var r = (!row.hmmBox.offsetParent ? row : row.hmmBox).getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return;
      var d = Math.hypot(Math.max(r.left - cx, 0, cx - r.right), Math.max(r.top - cy, 0, cy - r.bottom));
      if (d < bd) { bd = d; best = row; }
    });
    if (best && best !== current) enter(best);
    if (!best && current) leave(current, true);
  }
  /* v17.1 (window.HMM_SCROLL60): the scroll decides, on desktop too: every
     card with at least 60% of its image on screen plays in colour; the rest
     sit dimmed in grey (m-dim, m-gray). Hover does nothing. */
  function scroll60() {
    var any = false;
    rows.forEach(function (row) {
      var box = row.hmmBox, on = false;
      // data-hmm-hover rows (the featured talk) wait for the pointer, where there is one
      if (row.hasAttribute('data-hmm-hover') && canHover.matches) return;
      if (row.offsetParent && box.hmmKey) {
        var r = box.getBoundingClientRect();
        var seen = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) * Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0));
        on = r.width > 0 && seen / (r.width * r.height) >= 0.6;
      }
      if (on && !row.classList.contains('hmm-on')) { row.classList.add('hmm-on'); play(box); }
      if (!on && row.classList.contains('hmm-on')) { row.classList.remove('hmm-on'); stop(box); }
      any = any || on;
    });
    root.classList.toggle('hmm-any', any);
  }
  function soon() { if (!ticking) { ticking = true; requestAnimationFrame(pick); } }
  addEventListener('scroll', soon, { passive: true });
  addEventListener('resize', soon);
  document.querySelectorAll('.section.work .list').forEach(function (l) { l.addEventListener('scroll', soon, { passive: true }); });
  document.querySelectorAll('.section.work .tab').forEach(function (b) { b.addEventListener('click', function () { setTimeout(soon, 50); }); });
  setTimeout(soon, 600);

  /* ---------- progress line and label ---------- */
  function tick() {
    document.querySelectorAll('.hmm-media.is-playing').forEach(function (box) {
      var v = box.querySelector('video');
      if (v && v.duration) box.style.setProperty('--hmm-p', (v.currentTime / v.duration).toFixed(4));
    });
    requestAnimationFrame(tick);
  }
  if (has('m-progress')) requestAnimationFrame(tick);

  /* ---------- the view cursor ---------- */
  if (has('m-cursor') && canHover.matches) {
    var chip = el('span', 'hmm-cursor', 'view ↗');
    chip.setAttribute('aria-hidden', 'true');
    document.body.appendChild(chip);
    addEventListener('pointermove', function (e) {
      // below-right of the pointer, or (window.HMM_CURSOR_RIGHT, v14) level with it on its right
      chip.style.transform = window.HMM_CURSOR_RIGHT
        ? 'translate(' + (e.clientX + 22) + 'px,' + (e.clientY - chip.offsetHeight / 2) + 'px)'
        : 'translate(' + (e.clientX + 14) + 'px,' + (e.clientY + 14) + 'px)';
      var row = e.target.closest && e.target.closest('.hmm-row');
      // not over a card already playing its talk in place (v16)
      chip.classList.toggle('is-on', !!(row && row.querySelector('a.title') && !row.classList.contains('hmm-yt-on')));
    }, { passive: true });
  }

  /* ---------- theme: swap posters, and loops already loaded ---------- */
  document.addEventListener('themechange', function () {
    document.querySelectorAll('.hmm-media').forEach(function (box) {
      if (!box.hmmKey) return;
      var img = box.querySelector('img');
      if (img) img.src = src(box.hmmKey, 'webp');
      var v = box.querySelector('video');
      if (v && v.getAttribute('src')) {
        var was = !v.paused;
        v.setAttribute('src', src(box.hmmLoop || box.hmmKey, 'mp4'));
        if (was) play(box);
      }
    });
  });

  bar();

  /* ---------- switcher bar ---------- */
  function bar() {
    if (q.get('at') === 'work') {
      var go = function () {
        var w = document.querySelector('.section.work');
        if (w) scrollTo(0, w.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(root).getPropertyValue('--hm-head')) || 0));
      };
      addEventListener('load', function () { go(); setTimeout(go, 400); });
    }
    if (q.get('bar') === '0' || (window.HMM_FIXED && !q.get('it'))) return;
    var layouts = list.filter(function (it) { return it.kind === 'layout' || it.kind === 'base'; });
    var i = Math.max(0, layouts.indexOf(layout || byId.current));
    function go(d) {
      var n = layouts[(i + d + layouts.length) % layouts.length];
      var ids = (n.kind === 'layout' ? [n.id] : []).concat(mods);
      q.set('it', ids.join(','));
      if (!ids.length) q.delete('it');
      location.search = q.toString();
    }
    var b = el('div', 'hmm-switch');
    var prev = el('button', '', '[');
    var next = el('button', '', ']');
    prev.type = next.type = 'button';
    prev.title = 'Previous layout ([)';
    next.title = 'Next layout (])';
    prev.onclick = function () { go(-1); };
    next.onclick = function () { go(1); };
    var name = el('span', 'hmm-switch-name', String(i).padStart(2, '0') + ' ' + (layout ? layout.name : 'Live home') + (mods.length ? ' + ' + mods.map(function (m) { return byId[m].name.toLowerCase(); }).join(', ') : ''));
    var idx = el('a', '', 'all');
    idx.href = 'home_media_iterations.html#it-' + (layout ? layout.id : 'current');
    b.append(prev, name, next, idx);
    document.body.appendChild(b);
    addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === '[') go(-1);
      if (e.key === ']') go(1);
      if (e.key === '\\') b.hidden = !b.hidden;
    });
  }
})();
