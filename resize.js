'use strict';
/* Image resize (batch) */

(function () {
  document.addEventListener('DOMContentLoaded', () => {
    const mode = $('#rz-mode');
    const sync = () => {
      const m = mode.value;
      $('#rz-width-wrap').style.display = m === 'width' ? 'block' : 'none';
      $('#rz-percent-wrap').style.display = m === 'percent' ? 'block' : 'none';
      $('#rz-box-wrap').style.display = m === 'fit' ? 'block' : 'none';
    };
    if (mode) mode.addEventListener('change', sync);
    const q = $('#rz-quality');
    if (q) q.addEventListener('input', () => ($('#rz-q-val').textContent = q.value));
    const run = $('#rz-run');
    if (run) run.addEventListener('click', runResize);
    sync();
  });

  function targetSize(img, mode) {
    const w0 = img.naturalWidth;
    const h0 = img.naturalHeight;
    if (mode === 'percent') {
      const p = Math.max(1, Math.min(400, parseFloat($('#rz-percent').value) || 50));
      return [Math.round((w0 * p) / 100), Math.round((h0 * p) / 100)];
    }
    if (mode === 'fit') {
      const m = ($('#rz-box').value || '').match(/(\d+)\s*[x×*]\s*(\d+)/i);
      if (!m) throw new Error('Box aise likho: 1080x1080');
      const bw = parseInt(m[1], 10);
      const bh = parseInt(m[2], 10);
      const s = Math.min(bw / w0, bh / h0, 1);
      return [Math.max(1, Math.round(w0 * s)), Math.max(1, Math.round(h0 * s))];
    }
    const w = Math.max(16, Math.min(8000, parseInt($('#rz-width').value, 10) || 1080));
    return [w, Math.max(1, Math.round((h0 * w) / w0))];
  }

  async function runResize() {
    const files = Array.from($('#rz-file').files || []);
    if (!files.length) return setStatus('#rz-status', 'Pehle images chuno.', 'warn');
    const btn = $('#rz-run');
    btn.disabled = true;
    clearResults('#rz-results');
    setBar('#rz-bar', 3);
    setStatus('#rz-status', 'Resize chal raha hai...');
    try {
      const mode = $('#rz-mode').value;
      const fmtSel = $('#rz-format').value;
      const quality = parseFloat($('#rz-quality').value);
      const done = [];
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const url = URL.createObjectURL(f);
        const img = await loadImage(url);
        const [tw, th] = targetSize(img, mode);
        const c = document.createElement('canvas');
        c.width = tw;
        c.height = th;
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, tw, th);
        let type = fmtSel === 'same' ? f.type || 'image/jpeg' : fmtSel;
        if (!/^image\/(png|jpeg|webp)$/.test(type)) type = 'image/jpeg';
        const blob = await canvasToBlob(c, type, quality);
        const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg';
        const name = baseName(f.name) + '-' + tw + 'x' + th + '.' + ext;
        done.push({ name, blob, preview: URL.createObjectURL(blob), from: img.naturalWidth + 'x' + img.naturalHeight, to: tw + 'x' + th });
        setBar('#rz-bar', 3 + Math.round(((i + 1) / files.length) * 90));
      }
      done.forEach((d) =>
        addResult('#rz-results', { name: d.name, detail: d.from + ' → ' + d.to, blob: d.blob, filename: d.name, preview: d.preview })
      );
      if (done.length > 1) {
        const zip = new JSZip();
        done.forEach((d) => zip.file(d.name, d.blob));
        const zblob = await zip.generateAsync({ type: 'blob' });
        addResult('#rz-results', { name: 'resized-images.zip', detail: done.length + ' images', blob: zblob, filename: 'resized-images.zip' });
      }
      setBar('#rz-bar', 100);
      setStatus('#rz-status', done.length + ' image ready.', 'ok');
    } catch (e) {
      setStatus('#rz-status', 'Fail: ' + errText(e), 'err');
    } finally {
      btn.disabled = false;
    }
  }
})();
