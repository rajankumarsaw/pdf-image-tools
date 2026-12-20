'use strict';
/* Footer visitor badge: one count per page view, plus an approximate unique
   visitor count (first visit on that browser, kept in localStorage). */

(function () {
  var KEY = 'rpt.seen.v1';
  var fresh = false;
  try {
    if (!localStorage.getItem(KEY)) {
      localStorage.setItem(KEY, String(Date.now()));
      fresh = true;
    }
  } catch (e) {
    /* private mode: count the view, skip the unique */
  }
  function num(n) {
    return typeof n === 'number' ? n.toLocaleString('en-IN') : '0';
  }
  function show(d) {
    if (!d || typeof d.visits !== 'number') return;
    var wrap = document.getElementById('visits');
    var v = document.getElementById('visit-count');
    var u = document.getElementById('visit-uniques');
    if (!wrap || !v) return;
    v.textContent = num(d.visits);
    if (u && typeof d.visitors === 'number') u.textContent = num(d.visitors);
    wrap.hidden = false;
  }
  function go() {
    var url = '/api/visits' + (fresh ? '?new=1' : '');
    if (!window.fetch) return;
    fetch(url, { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(show)
      .catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go);
  else go();
})();
