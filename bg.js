'use strict';
/* Background remover: AI or plain-colour cutout, then a new background */

(function () {
  const S = { file: null, img: null, cut: null, bgMode: 'none', bgImg: null };

  document.addEventListener('DOMContentLoaded', () => {
    const f = $('#bg-file');
    if (f) f.addEventListener('change', load);
    const mode = $('#bg-mode');
    if (mode)
      mode.addEventListener('change', () => {
        $('#bg-tol-wrap').style.display = mode.value === 'plain' ? 'block' : 'none';
      });
    const tol = $('#bg-tol');
    if (tol) tol.addEventListener('input', () => ($('#bg-tol-val').textContent = tol.value));
    const run = $('#bg-run');
    if (run) run.addEventListener('click', runRemove);
    $$('#bg-bgopts .chip').forEach((b) =>
      b.addEventListener('click', () => {
        $$('#bg-bgopts .chip').forEach((x) => x.classList.toggle('active', x === b));
        S.bgMode = b.dataset.bg;
        $('#bg-color-wrap').style.display = S.bgMode === 'color' ? 'block' : 'none';
        $('#bg-img-wrap').style.display = S.bgMode === 'image' ? 'block' : 'none';
        compose();
      })
    );
    const col = $('#bg-color');
    if (col) col.addEventListener('input', compose);
    const bf = $('#bg-bgfile');
    if (bf)
      bf.addEventListener('change', async () => {
        const file = bf.files[0];
        if (!file) return;
        S.bgImg = await loadImage(URL.createObjectURL(file));
        compose();
      });
    const dl = $('#bg-download');
    if (dl) dl.addEventListener('click', downloadOut);
  });

  async function load() {
    S.file = $('#bg-file').files[0];
    if (!S.file) return;
    clearResults('#bg-results');
    S.cut = null;
    S.bgImg = null;
    try {
      S.img = await loadImage(URL.createObjectURL(S.file));
      const cv = $('#bg-canvas');
      const maxW = Math.min(760, cv.parentElement.clientWidth || 700);
      const sc = Math.min(1, maxW / S.img.naturalWidth);
      cv.width = Math.round(S.img.naturalWidth * sc);
      cv.height = Math.round(S.img.naturalHeight * sc);
      cv.getContext('2d').drawImage(S.img, 0, 0, cv.width, cv.height);
      $('#bg-stage').style.display = 'block';
      $('#bg-after').style.display = 'none';
      setStatus('#bg-status', '');
    } catch (e) {
      setStatus('#bg-status', errText(e), 'err');
    }
  }

  function plainCut(img, tol) {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, c.width, c.height);
    const d = data.data;
    const w = c.width;
    const h = c.height;
    let r = 0, g = 0, b = 0, n = 0;
    const sample = (x, y) => {
      const i = (y * w + x) * 4;
      r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
    };
    for (let x = 0; x < w; x += 2) { sample(x, 0); sample(x, h - 1); }
    for (let y = 0; y < h; y += 2) { sample(0, y); sample(w - 1, y); }
    r /= n; g /= n; b /= n;
    const limit = tol * tol * 3;
    const seen = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let qh = 0, qt = 0;
    const push = (idx) => {
      if (seen[idx]) return;
      const i = idx * 4;
      const dr = d[i] - r, dg = d[i + 1] - g, db = d[i + 2] - b;
      if (dr * dr + dg * dg + db * db <= limit) { seen[idx] = 1; queue[qt++] = idx; }
    };
    for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
    for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
    while (qh < qt) {
      const idx = queue[qh++];
      const x = idx % w;
      const y = (idx / w) | 0;
      if (x > 0) push(idx - 1);
      if (x < w - 1) push(idx + 1);
      if (y > 0) push(idx - w);
      if (y < h - 1) push(idx + w);
    }
    for (let idx = 0; idx < w * h; idx++) if (seen[idx]) d[idx * 4 + 3] = 0;
    ctx.putImageData(data, 0, 0);
    return c;
  }

  /* tighten the mask and soften the edge so there is no white halo */
  function improveEdges(canvas) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const id = ctx.getImageData(0, 0, w, h);
    const d = id.data;
    const lo = 16, hi = 240;
    for (let i = 3; i < d.length; i += 4) {
      let a = (d[i] - lo) / (hi - lo);
      a = a < 0 ? 0 : a > 1 ? 1 : a;
      d[i] = Math.round(a * 255);
    }
    const a0 = new Uint8Array(w * h);
    for (let i = 0, p = 0; i < d.length; i += 4, p++) a0[p] = d[i + 3];
    const a1 = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let s = 0, n = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const yy = y + dy, xx = x + dx;
            if (yy < 0 || xx < 0 || yy >= h || xx >= w) continue;
            s += a0[yy * w + xx];
            n++;
          }
        }
        a1[y * w + x] = s / n;
      }
    }
    for (let i = 0, p = 0; i < d.length; i += 4, p++) d[i + 3] = a1[p];
    ctx.putImageData(id, 0, 0);
  }

  /* server-side mask: the browser sends a 320x320 RGB image, the function
     returns the 320x320 alpha mask. Falls back to the on-device model when
     there is no function (GitHub Pages) or it fails. */
  async function serverMask(img) {
    const S2 = 320;
    const cv = document.createElement('canvas');
    cv.width = S2;
    cv.height = S2;
    const ctx = cv.getContext('2d');
    ctx.drawImage(img, 0, 0, S2, S2);
    const px = ctx.getImageData(0, 0, S2, S2).data;
    const rgb = new Uint8Array(S2 * S2 * 3);
    for (let i = 0, p = 0; i < px.length; i += 4, p += 3) {
      rgb[p] = px[i];
      rgb[p + 1] = px[i + 1];
      rgb[p + 2] = px[i + 2];
    }
    let bin = '';
    for (let i = 0; i < rgb.length; i += 0x8000) bin += String.fromCharCode.apply(null, rgb.subarray(i, i + 0x8000));
    const t0 = performance.now();
    const res = await fetch('/.netlify/functions/remove-bg', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ data: btoa(bin) }),
    });
    if (!res.ok) throw new Error('server ' + res.status);
    const json = await res.json();
    const alpha = atob(json.alpha || '');
    if (alpha.length !== S2 * S2) throw new Error('bad mask');
    const maskCv = document.createElement('canvas');
    maskCv.width = S2;
    maskCv.height = S2;
    const mctx = maskCv.getContext('2d');
    const mid = mctx.createImageData(S2, S2);
    for (let i = 0; i < S2 * S2; i++) {
      const a = alpha.charCodeAt(i);
      mid.data[i * 4] = a;
      mid.data[i * 4 + 1] = a;
      mid.data[i * 4 + 2] = a;
      mid.data[i * 4 + 3] = 255;
    }
    mctx.putImageData(mid, 0, 0);
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const big = document.createElement('canvas');
    big.width = w;
    big.height = h;
    const bctx = big.getContext('2d');
    bctx.imageSmoothingEnabled = true;
    bctx.drawImage(maskCv, 0, 0, w, h);
    const mask = bctx.getImageData(0, 0, w, h).data;
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const octx = out.getContext('2d');
    octx.drawImage(img, 0, 0);
    const id = octx.getImageData(0, 0, w, h);
    for (let i = 0; i < w * h; i++) id.data[i * 4 + 3] = mask[i * 4];
    octx.putImageData(id, 0, 0);
    return { canvas: out, ms: Math.round(performance.now() - t0) };
  }

  async function runRemove() {
    const file = $('#bg-file').files[0];
    if (!file) return setStatus('#bg-status', t('bg.err.nofile'), 'warn');
    const btn = $('#bg-run');
    btn.disabled = true;
    clearResults('#bg-results');
    setBar('#bg-bar', 5);
    const mode = $('#bg-mode').value;
    let serverMs = 0;
    try {
      let cut = null;
      if (mode === 'plain') {
        setStatus('#bg-status', t('bg.working'));
        cut = plainCut(S.img, parseInt($('#bg-tol').value, 10));
        setBar('#bg-bar', 80);
      } else {
        try {
          setStatus('#bg-status', t('bg.server'));
          const srv = await serverMask(S.img);
          cut = srv.canvas;
          setBar('#bg-bar', 90);
          serverMs = srv.ms;
        } catch (e) {
          serverMs = 0;
          setStatus('#bg-status', t('bg.fallback'));
        }
      }
      if (!cut) {
        if (!window.imglyRemoveBackground) {
          setStatus('#bg-status', t('bg.modelload'), 'warn');
          for (let i = 0; i < 120 && !window.imglyRemoveBackground; i++) await new Promise((r) => setTimeout(r, 500));
        }
        if (!window.imglyRemoveBackground) throw new Error(t('bg.nomodel'));
        setStatus('#bg-status', t('bg.modeldownload'));
        const blob = await window.imglyRemoveBackground(file, {
          model: 'isnet_fp16',
          output: { format: 'image/png' },
          progress: (key, cur, total) => {
            if (total) {
              const pct = Math.round((cur / total) * 100);
              setBar('#bg-bar', Math.min(85, pct));
              setStatus('#bg-status', t('bg.downloading', { pct }));
            }
          },
        });
        const outImg = await loadImage(URL.createObjectURL(blob));
        cut = document.createElement('canvas');
        cut.width = outImg.naturalWidth;
        cut.height = outImg.naturalHeight;
        cut.getContext('2d').drawImage(outImg, 0, 0);
        setBar('#bg-bar', 90);
      }
      improveEdges(cut);
      S.cut = cut;
      S.bgMode = 'none';
      $$('#bg-bgopts .chip').forEach((x) => x.classList.toggle('active', x.dataset.bg === 'none'));
      $('#bg-color-wrap').style.display = 'none';
      $('#bg-img-wrap').style.display = 'none';
      compose();
      $('#bg-after').style.display = 'block';
      setBar('#bg-bar', 100);
      setStatus('#bg-status', serverMs ? t('bg.done.server', { ms: (serverMs / 1000).toFixed(1) }) : t('bg.done'), 'ok');
    } catch (e) {
      setStatus('#bg-status', t('bg.fail', { msg: errText(e) }), 'err');
    } finally {
      btn.disabled = false;
    }
  }

  function cover(ctx, img, w, h) {
    const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * s;
    const dh = img.naturalHeight * s;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }

  function compose() {
    if (!S.cut) return;
    const cv = $('#bg-canvas');
    const maxW = Math.min(760, cv.parentElement.clientWidth || 700);
    const sc = Math.min(1, maxW / S.cut.width);
    cv.width = Math.round(S.cut.width * sc);
    cv.height = Math.round(S.cut.height * sc);
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (S.bgMode === 'color') {
      ctx.fillStyle = $('#bg-color').value;
      ctx.fillRect(0, 0, cv.width, cv.height);
    } else if (S.bgMode === 'image' && S.bgImg) {
      cover(ctx, S.bgImg, cv.width, cv.height);
    }
    ctx.drawImage(S.cut, 0, 0, cv.width, cv.height);
  }

  async function downloadOut() {
    if (!S.cut) return;
    const cv = document.createElement('canvas');
    cv.width = S.cut.width;
    cv.height = S.cut.height;
    const ctx = cv.getContext('2d');
    if (S.bgMode === 'color') {
      ctx.fillStyle = $('#bg-color').value;
      ctx.fillRect(0, 0, cv.width, cv.height);
    } else if (S.bgMode === 'image' && S.bgImg) {
      cover(ctx, S.bgImg, cv.width, cv.height);
    }
    ctx.drawImage(S.cut, 0, 0);
    const fmt = S.bgMode === 'none' ? 'image/png' : 'image/jpeg';
    const blob = await canvasToBlob(cv, fmt, 0.92);
    const ext = fmt === 'image/png' ? 'png' : 'jpg';
    const name = baseName(S.file.name) + '-no-bg.' + ext;
    addResult('#bg-results', { name, detail: fmtBytes(blob.size), blob, filename: name, preview: URL.createObjectURL(blob) });
    setStatus('#bg-status', t('bg.saved'), 'ok');
  }
})();
