'use strict';
/* Footer badge: total visits. One count per page load. */

(function () {
  function go() {
    var wrap = document.getElementById('visits');
    var out = document.getElementById('visit-count');
    if (!wrap || !out || !window.fetch) return;
    fetch('/api/visits', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d || typeof d.visits !== 'number') return;
        out.textContent = d.visits.toLocaleString('en-IN');
        wrap.hidden = false;
      })
      .catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go);
  else go();
})();
