'use strict';
/* Image resize (batch) - width and height, aspect lock, target file size */

(function () {
  const S = { ratio: 0, ow: 0, oh: 0, target: 0, lock: true };

  document.addEventListener('DOMContentLoaded', () => {
    const mode = $('#rz-mode');
    const sync = () => {
      const m = mode.value;
      $('#rz-width-wrap').style.display = m === 'width' ? 'block' : 'none';
      $('#rz-both-wrap').style.display = m === 'both' ? 'block' : 'none';
      $('#rz-percent-wrap').style.display = m === 'percent' ? 'block' : 'none';
      $('#rz-box-wrap').style.display = m === 'fit' ? 'block' : 'none';
    };
    if (mode) mode.addEventListener('change', sync);

    const q = $('#rz-quality');
    if (q) q.addEventListener('input', () => ($('#rz-q-val').textContent = q.value));
    const run = $('#rz-run');
    if (run) run.addEventListener('click', runResize);

    const file = $('#rz-file');
    if (file) file.addEventListener('change', readFirst);

    const lock = $('#rz-lock');
    if (lock)
      lock.addEventListener('change', () => {
        S.lock = lock.checked;
        updateStretchNote();
      });
    const w = $('#rz-w');
    const h = $('#rz-h');
    if (w)
      w.addEventListener('input', () => {
        if (!S.lock || !S.ratio) return updateStretchNote();
        const v = parseInt(w.value, 10);
        if (v > 0) h.value = Math.max(1, Math.round(v / S.ratio));
        updateStretchNote();
      });
    if (h)
      h.addEventListener('input', () => {
        if (!S.lock || !S.ratio) return updateStretchNote();
        const v = parseInt(h.value, 10);
        if (v > 0) w.value = Math.max(1, Math.round(v * S.ratio));
        updateStretchNote();
      });

    $$('#rz-sizes .chip').forEach((b) =>
      b.addEventListener('click', () => {
        $$('#rz-sizes .chip').forEach((x) => x.classList.toggle('active', x === b));
        const kb = parseInt(b.dataset.kb, 10);
        S.target = kb;
        $('#rz-custom-wrap').style.display = kb === -1 ? 'flex' : 'none';
      })
    );
    sync();
    updateStretchNote();
  });

  async function readFirst() {
    const f = ($('#rz-file').files || [])[0];
    if (!f) return;
    try {
      const img = await loadImage(URL.createObjectURL(f));
      S.ow = img.naturalWidth;
      S.oh = img.naturalHeight;
      S.ratio = S.ow / S.oh;
      $('#rz-w').value = S.ow;
      $('#rz-h').value = S.oh;
      updateStretchNote();
    } catch (e) { /* leave the defaults */ }
  }

  function updateStretchNote() {
    const el = $('#rz-stretch');
    if (!el) return;
    const w = parseInt($('#rz-w').value, 10);
    const h = parseInt($('#rz-h').value, 10);
    if (!S.ow || !S.oh || !w || !h || S.lock) {
      el.style.display = 'none';
      return;
    }
    const r = w / h;
    if (Math.abs(r - S.ratio) / S.ratio > 0.02) {
      el.textContent = t('rz.stretch.warn', { ow: S.ow, oh: S.oh });
      el.style.display = 'block';
    } else {
      el.style.display = 'none';
    }
  }

  function targetBytes() {
    if (S.target === 0) return 0;
    if (S.target > 0) return S.target * 1024;
    const n = parseFloat($('#rz-custom').value);
    if (!n || n <= 0) return 0;
    return Math.round(n * 1024);
  }

  function targetSize(img, mode) {
    const w0 = img.naturalWidth;
    const h0 = img.naturalHeight;
    if (mode === 'percent') {
      const p = Math.max(1, Math.min(400, parseFloat($('#rz-percent').value) || 50));
      return [Math.round((w0 * p) / 100), Math.round((h0 * p) / 100)];
    }
    if (mode === 'fit') {
      const m = ($('#rz-box').value || '').match(/(\d+)\s*[x×*]\s*(\d+)/i);
      if (!m) throw new Error(t('rz.err.box'));
      const bw = parseInt(m[1], 10);
      const bh = parseInt(m[2], 10);
      const s = Math.min(bw / w0, bh / h0, 1);
      return [Math.max(1, Math.round(w0 * s)), Math.max(1, Math.round(h0 * s))];
    }
    if (mode === 'both') {
      const w = Math.max(16, Math.min(8000, parseInt($('#rz-w').value, 10) || w0));
      const h = Math.max(16, Math.min(8000, parseInt($('#rz-h').value, 10) || h0));
      return [w, h];
    }
    const w = Math.max(16, Math.min(8000, parseInt($('#rz-width').value, 10) || 1080));
    return [w, Math.max(1, Math.round((h0 * w) / w0))];
  }

  /* highest quality that still lands under the target, by binary search */
  async function fitToSize(canvas, type, target, startQuality) {
    let lo = 0.2;
    let hi = Math.max(0.4, Math.min(1, startQuality));
    let best = null;
    let bestQ = 0;
    let smallest = null;
    for (let i = 0; i < 7; i++) {
      const mid = (lo + hi) / 2;
      const blob = await canvasToBlob(canvas, type, mid);
      if (!smallest || blob.size < smallest.size) smallest = blob;
      if (blob.size <= target) {
        best = blob;
        bestQ = mid;
        lo = mid;
      } else {
        hi = mid;
      }
    }
    return { blob: best || smallest, hit: !!best, quality: bestQ || 0.2 };
  }

  async function runResize() {
    const files = Array.from($('#rz-file').files || []);
    if (!files.length) return setStatus('#rz-status', t('rz.err.nofile'), 'warn');
    const btn = $('#rz-run');
    btn.disabled = true;
    clearResults('#rz-results');
    setBar('#rz-bar', 3);
    setStatus('#rz-status', t('rz.working'));
    const target = targetBytes();
    let note = '';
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
        let blob;
        let hit = false;
        if (target && type !== 'image/png') {
          const r = await fitToSize(c, type, target, quality);
          blob = r.blob;
          hit = r.hit;
        } else {
          blob = await canvasToBlob(c, type, quality);
          if (target && type === 'image/png') note = t('rz.png.target');
        }
        const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg';
        const name = baseName(f.name) + '-' + tw + 'x' + th + '.' + ext;
        const fromKb = fmtBytes(f.size);
        const toKb = fmtBytes(blob.size);
        let detail = img.naturalWidth + 'x' + img.naturalHeight + ' · ' + fromKb + ' → ' + tw + 'x' + th + ' · ' + toKb;
        if (target) {
          detail += hit
            ? ' · ' + t('rz.target.hit', { target: fmtBytes(target) })
            : ' · ' + t('rz.target.miss', { target: fmtBytes(target), got: toKb });
        }
        done.push({ name, blob, preview: URL.createObjectURL(blob), detail });
        setBar('#rz-bar', 3 + Math.round(((i + 1) / files.length) * 90));
      }
      done.forEach((d) => addResult('#rz-results', { name: d.name, detail: d.detail, blob: d.blob, filename: d.name, preview: d.preview }));
      if (done.length > 1) {
        await ensureJsZip();
        const zip = new JSZip();
        done.forEach((d) => zip.file(d.name, d.blob));
        const zblob = await zip.generateAsync({ type: 'blob' });
        addResult('#rz-results', { name: 'resized-images.zip', detail: done.length + ' images', blob: zblob, filename: 'resized-images.zip' });
      }
      setBar('#rz-bar', 100);
      setStatus('#rz-status', t('rz.done', { n: done.length }) + (note ? ' ' + note : ''), 'ok');
    } catch (e) {
      setStatus('#rz-status', t('rz.fail', { msg: errText(e) }), 'err');
    } finally {
      btn.disabled = false;
    }
  }
})();
