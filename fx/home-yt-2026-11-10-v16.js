/* Home 2026-11-10 v16 (index_2026-11-10_v16.html). Local only.
   The featured talk plays on the page: its card (fx/home-media-2026-11-09.js)
   shows the talk's thumbnail with a play chip, and a click swaps in YouTube's
   player, starting at data-yt-start. Nothing from YouTube loads before that
   click (youtube-nocookie.com, so no cookies until it plays either).
   Cmd / Ctrl / Shift / middle click still open the talk on YouTube. A close
   chip puts the thumbnail back; moving to another tab pauses it. */
(function () {
  document.querySelectorAll('.row[data-yt]').forEach(function (row) {
    var box = row.querySelector('.hmm-media');
    if (!box) return;
    var chip = document.createElement('span');
    chip.className = 'hmm-yt-play';
    chip.setAttribute('aria-hidden', 'true');
    chip.textContent = '▶ play the talk';
    box.appendChild(chip);
    var link = row.querySelector('.title');
    if (link) link.setAttribute('aria-label', link.textContent.trim() + ', play the talk here');

    function play() {
      if (row.classList.contains('hmm-yt-on')) return;
      var v = box.querySelector('video');
      if (v && !v.paused) v.pause();
      var f = document.createElement('iframe');
      f.className = 'hmm-yt';
      // enablejsapi: so the page can pause it (below)
      f.src = 'https://www.youtube-nocookie.com/embed/' + row.dataset.yt + '?autoplay=1&rel=0&playsinline=1&enablejsapi=1'
        + '&origin=' + encodeURIComponent(location.origin)
        + (row.dataset.ytStart ? '&start=' + row.dataset.ytStart : '');
      f.title = (link ? link.textContent.trim() : 'Talk') + ' (YouTube)';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      var close = document.createElement('button');
      close.type = 'button';
      close.className = 'hmm-yt-close';
      close.textContent = '× close';
      close.setAttribute('aria-label', 'Close the video');
      close.addEventListener('click', function (e) {
        e.stopPropagation();
        f.remove();
        close.remove();
        row.classList.remove('hmm-yt-on');
        if (link) link.focus();
      });
      // over the player the page gets no pointer moves: drop the view chip
      f.addEventListener('pointerenter', function () {
        var c = document.querySelector('.hmm-cursor');
        if (c) c.classList.remove('is-on');
      });
      box.appendChild(f);
      row.appendChild(close);
      row.classList.add('hmm-yt-on');
    }

    // switching to another tab hides this list: pause the talk there, so
    // it waits at the same moment when the tab is opened again
    var list = row.closest('.list');
    if (list) new MutationObserver(function () {
      var f = row.querySelector('.hmm-yt');
      if (list.hidden && f && f.contentWindow) {
        f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }), '*');
      }
    }).observe(list, { attributes: true, attributeFilter: ['hidden'] });

    row.addEventListener('click', function (e) {
      // the player itself and its close chip handle their own clicks
      if (e.target.closest('.hmm-yt, .hmm-yt-close')) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      play();
    }, true);
  });
})();
