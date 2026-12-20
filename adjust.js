'use strict';
/* Brightness / contrast / saturation */

(function () {
  let img = null;
  let file = null;

  document.addEventListener('DOMContentLoaded', () => {
    const inp = $('#ad-file');
    if (inp) inp.addEventListener('change', load);
    ['#ad-brightness', '#ad-contrast', '#ad-saturation'].forEach((s) => {
      const el = $(s);
      if (el) el.addEventListener('input', draw);
    });
    const r = $('#ad-reset');
    if (r)
      r.addEventListener('click', () => {
        $('#ad-brightness').value = 100;
        $('#ad-contrast').value = 100;
        $('#ad-saturation').value = 100;
        draw();
      });
    const d = $('#ad-download');
    if (d) d.addEventListener('click', downloadImg);
  });

  async function load() {
    file = $('#ad-file').files[0];
    if (!file) return;
    clearResults('#ad-results');
    try {
      img = await loadImage(URL.createObjectURL(file));
      $('#ad-tools').style.display = 'block';
      setStatus('#ad-status', '');
      draw();
    } catch (e) {
      setStatus('#ad-status', errText(e), 'err');
    }
  }

  function filter() {
    return (
      'brightness(' + $('#ad-brightness').value + '%) ' +
      'contrast(' + $('#ad-contrast').value + '%) ' +
      'saturate(' + $('#ad-saturation').value + '%)'
    );
  }

  function draw() {
    if (!img) return;
    const cv = $('#ad-canvas');
    const maxW = Math.min(760, cv.parentElement.clientWidth || 700);
    const scale = Math.min(1, maxW / img.naturalWidth);
    cv.width = Math.max(1, Math.round(img.naturalWidth * scale));
    cv.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.filter = filter();
    ctx.drawImage(img, 0, 0, cv.width, cv.height);
  }

  async function downloadImg() {
    if (!img) return setStatus('#ad-status', t('ad.err.nofile'), 'warn');
    const fmt = $('#ad-format').value;
    const cv = document.createElement('canvas');
    cv.width = img.naturalWidth;
    cv.height = img.naturalHeight;
    const ctx = cv.getContext('2d');
    if (fmt === 'image/jpeg') {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, cv.width, cv.height);
    }
    ctx.filter = filter();
    ctx.drawImage(img, 0, 0);
    const blob = await canvasToBlob(cv, fmt, 0.92);
    const ext = fmt === 'image/png' ? 'png' : fmt === 'image/webp' ? 'webp' : 'jpg';
    const name = baseName(file.name) + '-edited.' + ext;
    addResult('#ad-results', { name, detail: fmtBytes(blob.size), blob, filename: name, preview: URL.createObjectURL(blob) });
    setStatus('#ad-status', t('ad.done'), 'ok');
  }
})();
