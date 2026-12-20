'use strict';
/* Background remover: AI (imgly) or plain-colour flood fill */

(function () {
  let current = null; // {blob, name}

  document.addEventListener('DOMContentLoaded', () => {
    const mode = $('#bg-mode');
    if (mode)
      mode.addEventListener('change', () => {
        $('#bg-tol-wrap').style.display = mode.value === 'plain' ? 'block' : 'none';
      });
    const tol = $('#bg-tol');
    if (tol) tol.addEventListener('input', () => ($('#bg-tol-val').textContent = tol.value));
    const run = $('#bg-run');
    if (run) run.addEventListener('click', runRemove);
  });

  function showCanvas(source) {
    const cv = $('#bg-canvas');
    const ctx = cv.getContext('2d');
    const w = source.naturalWidth || source.width;
    const h = source.naturalHeight || source.height;
    cv.width = w;
    cv.height = h;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(source, 0, 0, w, h);
  }

  function plainRemove(img, tol) {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, c.width, c.height);
    const d = data.data;
    const w = c.width;
    const h = c.height;

    // average border colour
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
      if (dr * dr + dg * dg + db * db <= limit) {
        seen[idx] = 1;
        queue[qt++] = idx;
      }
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

  async function runRemove() {
    const file = $('#bg-file').files[0];
    if (!file) return setStatus('#bg-status', 'Pehle image chuno.', 'warn');
    const btn = $('#bg-run');
    btn.disabled = true;
    clearResults('#bg-results');
    setBar('#bg-bar', 5);
    const mode = $('#bg-mode').value;
    try {
      const url = URL.createObjectURL(file);
      const img = await loadImage(url);
      let outBlob = null;
      let outCanvas = null;

      if (mode === 'plain') {
        setStatus('#bg-status', 'Background hata raha hoon...');
        outCanvas = plainRemove(img, parseInt($('#bg-tol').value, 10));
        showCanvas(outCanvas);
        outBlob = await canvasToBlob(outCanvas, 'image/png');
        setBar('#bg-bar', 100);
      } else {
        if (!window.imglyRemoveBackground) {
          setStatus('#bg-status', 'AI model load ho raha hai... ek minute.', 'warn');
          for (let i = 0; i < 60 && !window.imglyRemoveBackground; i++) await new Promise((r) => setTimeout(r, 500));
        }
        if (!window.imglyRemoveBackground) throw new Error('AI model load nahi hua. "Plain background" tarika try karo.');
        setStatus('#bg-status', 'AI background hata raha hai... pehli baar model download hota hai (thoda time).');
        outBlob = await window.imglyRemoveBackground(file, {
          model: 'isnet_fp16',
          output: { format: 'image/png' },
          progress: (key, cur, total) => {
            if (total) {
              const pct = Math.round((cur / total) * 100);
              setBar('#bg-bar', Math.min(95, pct));
              setStatus('#bg-status', 'Model/file aa rahi hai... ' + pct + '%');
            }
          },
        });
        setBar('#bg-bar', 95);
        const outUrl = URL.createObjectURL(outBlob);
        const outImg = await loadImage(outUrl);
        showCanvas(outImg);
        setBar('#bg-bar', 100);
      }
      const name = baseName(file.name) + '-no-bg.png';
      setStatus('#bg-status', 'Ho gaya - transparent PNG ready.', 'ok');
      addResult('#bg-results', { name, detail: 'PNG (transparent)', blob: outBlob, filename: name, preview: URL.createObjectURL(outBlob) });
    } catch (e) {
      setStatus('#bg-status', 'Fail: ' + errText(e), 'err');
    } finally {
      btn.disabled = false;
    }
  }
})();
