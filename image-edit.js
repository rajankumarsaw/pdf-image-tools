'use strict';
/* One image editor: crop -> background -> light, one canvas, one download */

(function () {
  const S = {
    file: null,
    base: null, // canvas of the current (cropped) image
    cut: null, // canvas with alpha, same size as base
    bg: { mode: 'none', color: '#ffffff', img: null },
    adjust: { b: 100, c: 100, s: 100 },
    rect: null,
    ratio: 0,
    drag: null,
    scale: 1,
    brush: { mode: null, size: 48, initial: null, strokes: [], live: null },
  };

  document.addEventListener('DOMContentLoaded', () => {
    const f = $('#ie-file');
    if (f) f.addEventListener('change', load);
    $$('#ie-ratios .chip').forEach((b) =>
      b.addEventListener('click', () => {
        $$('#ie-ratios .chip').forEach((x) => x.classList.toggle('active', x === b));
        S.ratio = b.dataset.ratio === 'free' ? 0 : parseFloat(b.dataset.ratio);
        if (S.ratio && S.rect) applyRatio();
        render();
      })
    );
    const cv = $('#ie-canvas');
    if (cv) {
      let lastPointer = 0;
      cv.addEventListener('pointerdown', (e) => {
        lastPointer = Date.now();
        down(e);
      });
      cv.addEventListener('pointermove', (e) => {
        if (e.buttons || S.drag) lastPointer = Date.now();
        move(e);
      });
      cv.addEventListener('pointerup', up);
      cv.addEventListener('pointercancel', up);
      cv.addEventListener('mousedown', (e) => {
        if (Date.now() - lastPointer < 800) return;
        down(e);
      });
      cv.addEventListener('mousemove', (e) => {
        if (Date.now() - lastPointer < 800) return;
        move(e);
      });
      cv.addEventListener('mouseup', (e) => {
        if (Date.now() - lastPointer < 800) return;
        up(e);
      });
    }
    $('#ie-crop-apply').addEventListener('click', applyCrop);
    $('#ie-crop-reset').addEventListener('click', () => {
      if (!S.base) return;
      S.rect = { x: 0, y: 0, w: S.base.width, h: S.base.height };
      render();
    });
    $('#ie-bg-run').addEventListener('click', removeBg);
    $$('#ie-brush-modes .chip').forEach((b) =>
      b.addEventListener('click', () => {
        const on = S.brush.mode === b.dataset.brush;
        setBrushMode(on ? null : b.dataset.brush);
      })
    );
    const bs = $('#ie-brush-size');
    if (bs) bs.addEventListener('input', () => (S.brush.size = parseInt(bs.value, 10) || 48));
    $('#ie-brush-undo').addEventListener('click', undoStroke);
    $('#ie-brush-reset').addEventListener('click', () => {
      if (!S.brush.initial) return;
      S.brush.strokes = [];
      S.cut = copyCanvas(S.brush.initial);
      render();
      setStatus('#ie-status', t('ie.brush.cleared'), 'ok');
    });
    $$('#ie-bgopts .chip').forEach((b) =>
      b.addEventListener('click', () => {
        $$('#ie-bgopts .chip').forEach((x) => x.classList.toggle('active', x === b));
        S.bg.mode = b.dataset.bg;
        $('#ie-color-wrap').style.display = S.bg.mode === 'color' ? 'block' : 'none';
        $('#ie-bgfile-wrap').style.display = S.bg.mode === 'image' ? 'block' : 'none';
        render();
      })
    );
    const col = $('#ie-color');
    if (col)
      col.addEventListener('input', () => {
        S.bg.color = col.value;
        render();
      });
    const bf = $('#ie-bgfile');
    if (bf)
      bf.addEventListener('change', async () => {
        const file = bf.files[0];
        if (!file) return;
        S.bg.img = await loadImage(URL.createObjectURL(file));
        render();
      });
    ['#ie-brightness', '#ie-contrast', '#ie-saturation'].forEach((sel) => {
      const el = $(sel);
      if (el) el.addEventListener('input', () => {
        S.adjust.b = parseInt($('#ie-brightness').value, 10);
        S.adjust.c = parseInt($('#ie-contrast').value, 10);
        S.adjust.s = parseInt($('#ie-saturation').value, 10);
        render();
      });
    });
    $('#ie-adjust-reset').addEventListener('click', () => {
      $('#ie-brightness').value = 100;
      $('#ie-contrast').value = 100;
      $('#ie-saturation').value = 100;
      S.adjust = { b: 100, c: 100, s: 100 };
      render();
    });
    $('#ie-download').addEventListener('click', download);
  });

  function filter() {
    return (
      'brightness(' + S.adjust.b + '%) contrast(' + S.adjust.c + '%) saturate(' + S.adjust.s + '%)'
    );
  }

  async function load() {
    S.file = $('#ie-file').files[0];
    if (!S.file) return;
    clearResults('#ie-results');
    try {
      const img = await loadImage(URL.createObjectURL(S.file));
      S.base = document.createElement('canvas');
      S.base.width = img.naturalWidth;
      S.base.height = img.naturalHeight;
      S.base.getContext('2d').drawImage(img, 0, 0);
      S.cut = null;
      S.brush = { mode: null, size: S.brush.size || 48, initial: null, strokes: [], live: null };
      const touch = $('#ie-touch');
      if (touch) touch.style.display = 'none';
      $$('#ie-brush-modes .chip').forEach((x) => x.classList.remove('active'));
      const cv0 = $('#ie-canvas');
      if (cv0) cv0.style.cursor = 'default';
      S.rect = { x: 0, y: 0, w: S.base.width, h: S.base.height };
      S.bg = { mode: 'none', color: '#ffffff', img: null };
      S.adjust = { b: 100, c: 100, s: 100 };
      $('#ie-brightness').value = 100;
      $('#ie-contrast').value = 100;
      $('#ie-saturation').value = 100;
      $$('#ie-bgopts .chip').forEach((x) => x.classList.toggle('active', x.dataset.bg === 'none'));
      $('#ie-color-wrap').style.display = 'none';
      $('#ie-bgfile-wrap').style.display = 'none';
      $('#ie-work').style.display = 'block';
      setStatus('#ie-status', '');
      render();
    } catch (e) {
      setStatus('#ie-status', errText(e), 'err');
    }
  }

  function render() {
    if (!S.base) return;
    const cv = $('#ie-canvas');
    const maxW = Math.min(760, cv.parentElement.clientWidth || 700);
    const maxH = Math.max(240, Math.min(520, Math.round(window.innerHeight * 0.5)));
    S.scale = Math.min(maxW / S.base.width, maxH / S.base.height, 1);
    cv.width = Math.max(1, Math.round(S.base.width * S.scale));
    cv.height = Math.max(1, Math.round(S.base.height * S.scale));
    cv.style.width = cv.width + 'px';
    cv.style.height = cv.height + 'px';
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (S.cut) {
      if (S.bg.mode === 'color') {
        ctx.fillStyle = S.bg.color;
        ctx.fillRect(0, 0, cv.width, cv.height);
      } else if (S.bg.mode === 'image' && S.bg.img) {
        cover(ctx, S.bg.img, cv.width, cv.height);
      }
    }
    ctx.filter = filter();
    ctx.drawImage(S.cut || S.base, 0, 0, cv.width, cv.height);
    ctx.filter = 'none';
    const d = $('#ie-dims');
    if (d) d.textContent = S.base.width + ' × ' + S.base.height + ' px';
    drawCropOverlay(ctx, cv);
  }

  function drawCropOverlay(ctx, cv) {
    if (!S.rect) return;
    if (S.brush.mode && S.cut) return;
    const r = S.rect;
    const x = r.x * S.scale;
    const y = r.y * S.scale;
    const w = r.w * S.scale;
    const h = r.h * S.scale;
    const full = Math.abs(r.w - S.base.width) < 1 && Math.abs(r.h - S.base.height) < 1 && r.x === 0 && r.y === 0;
    if (!full) {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.rect(0, 0, cv.width, cv.height);
      ctx.rect(x, y, w, h);
      ctx.fill('evenodd');
      ctx.restore();
    }
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#fff';
    const hs = 5;
    [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].forEach(([px, py]) => {
      ctx.beginPath();
      ctx.rect(px - hs, py - hs, hs * 2, hs * 2);
      ctx.fill();
      ctx.stroke();
    });
  }

  function applyRatio() {
    const r = S.rect;
    const cx = r.x + r.w / 2;
    let w = r.w;
    let h = Math.round(w / S.ratio);
    if (h > S.base.height) {
      h = S.base.height;
      w = Math.round(h * S.ratio);
    }
    S.rect = { x: Math.round(cx - w / 2), y: r.y, w, h };
    clamp();
  }

  function clamp() {
    const r = S.rect;
    r.w = Math.max(16, Math.min(r.w, S.base.width));
    r.h = Math.max(16, Math.min(r.h, S.base.height));
    r.x = Math.max(0, Math.min(r.x, S.base.width - r.w));
    r.y = Math.max(0, Math.min(r.y, S.base.height - r.h));
  }

  function pos(e) {
    const cv = $('#ie-canvas');
    const b = cv.getBoundingClientRect();
    return {
      x: ((e.clientX - b.left) / b.width) * S.base.width,
      y: ((e.clientY - b.top) / b.height) * S.base.height,
    };
  }

  function hit(p) {
    const r = S.rect;
    const t = 16 / S.scale;
    const near = (a, b) => Math.abs(a - b) < t;
    if (near(p.x, r.x) && near(p.y, r.y)) return 'nw';
    if (near(p.x, r.x + r.w) && near(p.y, r.y)) return 'ne';
    if (near(p.x, r.x) && near(p.y, r.y + r.h)) return 'sw';
    if (near(p.x, r.x + r.w) && near(p.y, r.y + r.h)) return 'se';
    if (p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h) return 'move';
    return null;
  }

  function down(e) {
    if (!S.base) return;
    const p = pos(e);
    if (S.brush.mode && S.cut) {
      e.preventDefault();
      $('#ie-canvas').setPointerCapture(e.pointerId);
      startStroke(p);
      return;
    }
    const h = hit(p);
    if (!h) return;
    e.preventDefault();
    $('#ie-canvas').setPointerCapture(e.pointerId);
    S.drag = { kind: h, start: p, rect: Object.assign({}, S.rect) };
  }

  function move(e) {
    if (!S.base) return;
    const p = pos(e);
    if (S.brush.mode && S.cut) {
      $('#ie-canvas').style.cursor = 'crosshair';
      if (S.brush.live) {
        e.preventDefault();
        extendStroke(p);
      }
      return;
    }
    if (!S.drag) {
      const h = hit(p);
      $('#ie-canvas').style.cursor = h === 'move' ? 'move' : h ? h + '-resize' : 'default';
      return;
    }
    e.preventDefault();
    const d = S.drag;
    const r = Object.assign({}, d.rect);
    const dx = p.x - d.start.x;
    const dy = p.y - d.start.y;
    if (d.kind === 'move') {
      r.x = d.rect.x + dx;
      r.y = d.rect.y + dy;
    } else {
      if (d.kind.indexOf('w') >= 0) {
        r.x = d.rect.x + dx;
        r.w = d.rect.w - dx;
      }
      if (d.kind.indexOf('e') >= 0) r.w = d.rect.w + dx;
      if (d.kind.indexOf('n') >= 0) {
        r.y = d.rect.y + dy;
        r.h = d.rect.h - dy;
      }
      if (d.kind.indexOf('s') >= 0) r.h = d.rect.h + dy;
      if (S.ratio) {
        r.h = Math.round(r.w / S.ratio);
        if (d.kind.indexOf('n') >= 0) r.y = d.rect.y + d.rect.h - r.h;
      }
    }
    S.rect = r;
    clamp();
    render();
  }

  function up() {
    S.drag = null;
    if (S.brush.live) endStroke();
  }

  /* ---- touch-up brush: erase / restore painted straight into S.cut ---- */

  function copyCanvas(src) {
    const c = document.createElement('canvas');
    c.width = src.width;
    c.height = src.height;
    c.getContext('2d').drawImage(src, 0, 0);
    return c;
  }

  function setBrushMode(mode) {
    S.brush.mode = mode;
    $$('#ie-brush-modes .chip').forEach((x) => x.classList.toggle('active', x.dataset.brush === mode));
    const cv = $('#ie-canvas');
    if (cv) cv.style.cursor = mode ? 'crosshair' : 'default';
    if (mode) setStatus('#ie-status', t('ie.brush.on'), 'ok');
  }

  function startStroke(p) {
    S.brush.live = { mode: S.brush.mode, size: S.brush.size, points: [p] };
    paintSegment(S.cut, S.brush.live, p, p);
    render();
  }

  function extendStroke(p) {
    const st = S.brush.live;
    const last = st.points[st.points.length - 1];
    if (Math.abs(p.x - last.x) + Math.abs(p.y - last.y) < 1.5) return;
    st.points.push(p);
    paintSegment(S.cut, st, last, p);
    render();
  }

  function endStroke() {
    const st = S.brush.live;
    S.brush.live = null;
    if (!st) return;
    S.brush.strokes.push(st);
    if (S.brush.strokes.length > 60) S.brush.strokes.shift();
  }

  function undoStroke() {
    if (!S.brush.initial || !S.brush.strokes.length) return;
    S.brush.strokes.pop();
    S.cut = copyCanvas(S.brush.initial);
    const ctx = S.cut.getContext('2d');
    S.brush.strokes.forEach((st) => {
      for (let i = 1; i < st.points.length; i++) paintSegment(S.cut, st, st.points[i - 1], st.points[i]);
      if (st.points.length === 1) paintSegment(S.cut, st, st.points[0], st.points[0]);
    });
    void ctx;
    render();
  }

  /* one segment of a stroke, in image pixels */
  function paintSegment(cv, st, a, b) {
    const ctx = cv.getContext('2d');
    const r = Math.max(2, st.size / 2);
    if (st.mode === 'erase') {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#000';
      ctx.fillStyle = '#000';
      // soft edge: three passes, widest first
      const passes = [
        [r, 0.45],
        [r * 0.72, 0.7],
        [r * 0.45, 1],
      ];
      for (const [rr, alpha] of passes) {
        ctx.globalAlpha = alpha;
        ctx.lineWidth = rr * 2;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(b.x, b.y, rr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }
    // restore: put the original photo back inside the brush circle
    const minX = Math.max(0, Math.floor(Math.min(a.x, b.x) - r - 2));
    const minY = Math.max(0, Math.floor(Math.min(a.y, b.y) - r - 2));
    const maxX = Math.min(cv.width, Math.ceil(Math.max(a.x, b.x) + r + 2));
    const maxY = Math.min(cv.height, Math.ceil(Math.max(a.y, b.y) + r + 2));
    if (maxX <= minX || maxY <= minY) return;
    ctx.save();
    ctx.beginPath();
    ctx.arc(a.x, a.y, r, 0, Math.PI * 2);
    ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    const nx = Math.cos(ang + Math.PI / 2) * r;
    const ny = Math.sin(ang + Math.PI / 2) * r;
    ctx.moveTo(a.x + nx, a.y + ny);
    ctx.lineTo(b.x + nx, b.y + ny);
    ctx.lineTo(b.x - nx, b.y - ny);
    ctx.lineTo(a.x - nx, a.y - ny);
    ctx.closePath();
    ctx.clip();
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(S.base, minX, minY, maxX - minX, maxY - minY, minX, minY, maxX - minX, maxY - minY);
    ctx.restore();
  }

  function applyCrop() {
    if (!S.base || !S.rect) return;
    const r = S.rect;
    const full = r.x === 0 && r.y === 0 && r.w === S.base.width && r.h === S.base.height;
    if (full) {
      setStatus('#ie-status', t('ie.crop.same'), 'warn');
      return;
    }
    const cut = (src) => {
      const c = document.createElement('canvas');
      c.width = Math.round(r.w);
      c.height = Math.round(r.h);
      c.getContext('2d').drawImage(src, Math.round(r.x), Math.round(r.y), c.width, c.height, 0, 0, c.width, c.height);
      return c;
    };
    S.base = cut(S.base);
    if (S.cut) S.cut = cut(S.cut);
    if (S.brush.initial) {
      S.brush.initial = cut(S.brush.initial);
      S.brush.strokes = [];
    }
    S.rect = { x: 0, y: 0, w: S.base.width, h: S.base.height };
    render();
    setStatus('#ie-status', t('ie.crop.done'), 'ok');
  }

  /* background removal runs on the server: ISNet at 1024 first (best edges),
     U2-Net at 320 if that call fails. The photo is fitted into a grey square
     instead of being stretched, and the returned mask is cropped back. */
  const API_BASE = 'https://vercel-two-mu.vercel.app';

  function squareJpeg(canvas, n, q) {
    const cv = document.createElement('canvas');
    cv.width = n;
    cv.height = n;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#7f7f7f';
    ctx.fillRect(0, 0, n, n);
    const s = Math.min(n / canvas.width, n / canvas.height);
    const w = Math.round(canvas.width * s);
    const h = Math.round(canvas.height * s);
    const x = Math.round((n - w) / 2);
    const y = Math.round((n - h) / 2);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(canvas, x, y, w, h);
    return { jpeg: cv.toDataURL('image/jpeg', q).split(',')[1], box: { x: x, y: y, w: w, h: h }, n: n };
  }

  async function postMask(path, jpegB64, timeoutMs) {
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    try {
      const res = await fetch(API_BASE + path, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jpeg: jpegB64 }),
        signal: ctrl ? ctrl.signal : undefined,
      });
      if (!res.ok) throw new Error('server ' + res.status);
      const json = await res.json();
      const alpha = atob(json.alpha || '');
      const m = json.size || 0;
      if (!m || alpha.length !== m * m) throw new Error('bad mask');
      return { alpha: alpha, m: m };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function serverMask(canvas) {
    let out;
    let sq;
    try {
      sq = squareJpeg(canvas, 1024, 0.92);
      out = await postMask('/api/remove-bg-isnet', sq.jpeg, 25000);
    } catch (e) {
      sq = squareJpeg(canvas, 512, 0.9);
      out = await postMask('/api/remove-bg', sq.jpeg, 20000);
    }
    const M = out.m;
    const alpha = out.alpha;

    const maskCv = document.createElement('canvas');
    maskCv.width = M;
    maskCv.height = M;
    const mctx = maskCv.getContext('2d');
    const mid = mctx.createImageData(M, M);
    for (let i = 0; i < M * M; i++) {
      const a = alpha.charCodeAt(i);
      mid.data[i * 4] = a;
      mid.data[i * 4 + 1] = a;
      mid.data[i * 4 + 2] = a;
      mid.data[i * 4 + 3] = 255;
    }
    mctx.putImageData(mid, 0, 0);

    const w = canvas.width;
    const h = canvas.height;
    const k = M / sq.n;
    const big = document.createElement('canvas');
    big.width = w;
    big.height = h;
    const bctx = big.getContext('2d');
    bctx.imageSmoothingEnabled = true;
    bctx.imageSmoothingQuality = 'high';
    bctx.drawImage(maskCv, sq.box.x * k, sq.box.y * k, sq.box.w * k, sq.box.h * k, 0, 0, w, h);
    const mask = bctx.getImageData(0, 0, w, h).data;

    const outCv = document.createElement('canvas');
    outCv.width = w;
    outCv.height = h;
    const octx = outCv.getContext('2d');
    octx.drawImage(canvas, 0, 0);
    const id = octx.getImageData(0, 0, w, h);
    for (let i = 0; i < w * h; i++) id.data[i * 4 + 3] = mask[i * 4];
    octx.putImageData(id, 0, 0);
    return outCv;
  }

  function improveEdges(canvas) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const id = ctx.getImageData(0, 0, w, h);
    const d = id.data;
    const lo = 16;
    const hi = 240;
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
        let s = 0;
        let n = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const yy = y + dy;
            const xx = x + dx;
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

  async function removeBg() {
    if (!S.base) return setStatus('#ie-status', t('bg.err.nofile'), 'warn');
    const btn = $('#ie-bg-run');
    btn.disabled = true;
    setStatus('#ie-status', t('bg.server'));
    const t0 = performance.now();
    try {
      let cut = null;
      let where = 'server';
      try {
        cut = await serverMask(S.base);
      } catch (e) {
        where = 'device';
        setStatus('#ie-status', t('bg.fallback'));
        if (!window.imglyRemoveBackground) {
          for (let i = 0; i < 120 && !window.imglyRemoveBackground; i++) await new Promise((r) => setTimeout(r, 500));
        }
        if (!window.imglyRemoveBackground) throw new Error(t('bg.nomodel'));
        const blob = await canvasToBlob(S.base, 'image/png');
        const outBlob = await window.imglyRemoveBackground(blob, { model: 'isnet_fp16', output: { format: 'image/png' } });
        const outImg = await loadImage(URL.createObjectURL(outBlob));
        cut = document.createElement('canvas');
        cut.width = S.base.width;
        cut.height = S.base.height;
        cut.getContext('2d').drawImage(outImg, 0, 0, cut.width, cut.height);
      }
      improveEdges(cut);
      S.cut = cut;
      S.brush.initial = copyCanvas(cut);
      S.brush.strokes = [];
      S.brush.live = null;
      const touch = $('#ie-touch');
      if (touch) touch.style.display = 'block';
      if (!S.brush.mode) setBrushMode('erase');
      if (S.bg.mode === 'none') S.bg.mode = 'none';
      render();
      const ms = ((performance.now() - t0) / 1000).toFixed(1);
      setStatus('#ie-status', where === 'server' ? t('bg.done.server', { ms }) : t('bg.done'), 'ok');
    } catch (e) {
      setStatus('#ie-status', t('bg.fail', { msg: errText(e) }), 'err');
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

  async function download() {
    if (!S.base) return setStatus('#ie-status', t('ad.err.nofile'), 'warn');
    const fmt = $('#ie-format').value;
    const cv = document.createElement('canvas');
    cv.width = S.base.width;
    cv.height = S.base.height;
    const ctx = cv.getContext('2d');
    if (fmt === 'image/jpeg' || S.cut) {
      if (S.bg.mode === 'color') {
        ctx.fillStyle = S.bg.color;
        ctx.fillRect(0, 0, cv.width, cv.height);
      } else if (S.bg.mode === 'image' && S.bg.img) {
        cover(ctx, S.bg.img, cv.width, cv.height);
      } else if (fmt === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, cv.width, cv.height);
      }
    }
    ctx.filter = filter();
    ctx.drawImage(S.cut || S.base, 0, 0);
    const blob = await canvasToBlob(cv, fmt, 0.92);
    const ext = fmt === 'image/png' ? 'png' : fmt === 'image/webp' ? 'webp' : 'jpg';
    const name = baseName(S.file.name) + '-edited.' + ext;
    addResult('#ie-results', {
      name,
      detail: cv.width + ' × ' + cv.height + ' · ' + fmtBytes(blob.size),
      blob,
      filename: name,
      preview: URL.createObjectURL(blob),
    });
    setStatus('#ie-status', t('ie.saved'), 'ok');
  }
})();
