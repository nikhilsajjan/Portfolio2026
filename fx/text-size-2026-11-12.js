/* Text size, site-wide (2026-11-12): the chips read -a  a  +a on every page.
   The darker chip shows where the page is: a at the default size (step 1 of
   app.js's TEXT_STEPS), -a once it's smaller, +a once it's bigger. The middle
   a takes the page back to the default. Load after app.js.
   app.js keeps the step (localStorage 'textStep') and sets the size; a gets
   there by pressing -a or +a, so the size stays app.js's to set. The home page
   has a in its HTML (the dot grid places its cells when it's built); the
   inner pages' top bars get it here, between -a and +a.
   Cmd/Ctrl + plus, minus and 0 work the same chips. Past the largest or
   smallest size (and 0 when already at the default) they're left to the
   browser, so its own zoom still works for anyone who needs it. */
(function () {
  var up = document.querySelector('.text-step[data-step="1"]');
  var down = document.querySelector('.text-step[data-step="-1"]');
  if (!up || !down) return;
  var a = document.querySelector('.text-step-a');
  if (!a) {
    a = document.createElement('button');
    a.type = 'button';
    a.className = 'text-step-a';
    a.textContent = 'a';
    // -a  a  +a, in that order
    up.parentNode.insertBefore(down, up);
    up.parentNode.insertBefore(a, up);
  }
  // the chip look, given only now: app.js has already collected its .text-step
  // buttons (each must carry a data-step), so it leaves a alone
  a.classList.add('text-step');
  var LAST = 4; // app.js: TEXT_STEPS has five sizes, 0..4
  function step() {
    var s = 1;
    try { s = parseInt(localStorage.getItem('textStep'), 10); } catch (e) {}
    return isNaN(s) ? 1 : s;
  }
  function show() {
    var s = step();
    a.classList.toggle('is-on', s === 1);
    down.classList.toggle('is-on', s < 1);
    up.classList.toggle('is-on', s > 1);
    a.setAttribute('aria-pressed', s === 1 ? 'true' : 'false');
    a.setAttribute('aria-label', s === 1 ? 'Default text size' : 'Back to the default text size');
  }
  function reset() {
    for (var n = 0, s = step(); s !== 1 && n < 8; n++, s = step()) (s > 1 ? down : up).click();
    show();
  }
  a.addEventListener('click', reset);
  [up, down].forEach(function (b) { b.addEventListener('click', function () { setTimeout(show, 0); }); });

  addEventListener('keydown', function (e) {
    if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
    var s = step(), k = e.key;
    if ((k === '=' || k === '+') && s < LAST) { e.preventDefault(); up.click(); }
    else if ((k === '-' || k === '_') && s > 0) { e.preventDefault(); down.click(); }
    else if (k === '0' && s !== 1) { e.preventDefault(); reset(); }
  });
  show();
})();
