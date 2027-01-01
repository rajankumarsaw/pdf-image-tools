'use strict';
/* PDF compress - UI on top of compressor.js */

(function () {
  document.addEventListener('DOMContentLoaded', () => {
    $$('input[name="cmp-mode"]').forEach((r) =>
      r.addEventListener('change', () => {
        const el = $('#cmp-strong-opts');
        if (el) el.style.display = currentMode() === 'raster' ? 'flex' : 'none';
      })
    );
    const q = $('#cmp-quality');
    if (q) q.addEventListener('input', () => ($('#cmp-q-val').textContent = q.value));
    const run = $('#cmp-run');
    if (run) run.addEventListener('click', compressRun);
  });

  function currentMode() {
    const r = $$('input[name="cmp-mode"]').find((x) => x.checked);
    return r ? r.value : 'auto';
  }

  async function compressRun() {
    const file = $('#cmp-file').files[0];
    if (!file) return setStatus('#cmp-status', t('cmp.err.nofile'), 'warn');
    if (!window.PDFCompressor) return setStatus('#cmp-status', t('cmp.err.engine'), 'err');
    clearResults('#cmp-results');
    const btn = $('#cmp-run');
    btn.disabled = true;
    setBar('#cmp-bar', 3);
    setStatus('#cmp-status', t('cmp.working'));
    try {
      const bytes = await readAsArrayBuffer(file);
      const mode = currentMode();
      const opts = { mode };
      if (mode === 'raster') {
        opts.dpi = parseInt($('#cmp-dpi').value, 10);
        opts.quality = parseFloat($('#cmp-quality').value);
      }
      const target = parseInt($('#cmp-target').value, 10);
      if (target > 0) opts.targetBytes = target;
      const res = await PDFCompressor.compress(bytes, opts, (p) => {
        setBar('#cmp-bar', p.pct || 3);
        if (p.stage === 'raster') setStatus('#cmp-status', t('cmp.rastering', { pct: p.pct }));
        else if (p.stage === 'images') setStatus('#cmp-status', t('cmp.optimising'));
      });
      setBar('#cmp-bar', 100);
      const blob = new Blob([res.bytes], { type: 'application/pdf' });
      if (res.label === 'original') {
        setStatus('#cmp-status', t('cmp.already', { from: fmtBytes(res.original) }), 'warn');
      } else if (!res.targetMet) {
        /* the file cannot be squeezed as far as asked - say the smallest it got */
        /* one key for the whole line: a status built by gluing two translated
           pieces cannot be translated again when the language is switched */
        setStatus(
          '#cmp-status',
          t('cmp.done.miss', {
            from: fmtBytes(res.original),
            to: fmtBytes(res.size),
            pct: res.pct,
            target: fmtBytes(res.target),
          }),
          'warn'
        );
      } else {
        setStatus('#cmp-status', t('cmp.done', { from: fmtBytes(res.original), to: fmtBytes(res.size), pct: res.pct }), 'ok');
      }
      const detail =
        fmtBytes(res.original) +
        ' → ' +
        fmtBytes(res.size) +
        (res.label === 'raster' ? ' · ' + res.dpi + ' DPI' : '') +
        (res.grayscale ? ' · ' + t('cmp.gray') : '');
      addResult('#cmp-results', {
        name: baseName(file.name) + '-compressed.pdf',
        detail,
        blob,
        filename: baseName(file.name) + '-compressed.pdf',
      });
    } catch (e) {
      setStatus('#cmp-status', errText(e), 'err');
    } finally {
      btn.disabled = false;
    }
  }
})();
