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
    mode: 'crop', // 'crop' or 'brush' - which one the pointer drives
    orig: null, // the photo as uploaded, for the compare button
    showOrig: false,
    undo: [], // snapshots, newest last
    brush: { mode: null, size: 48, initial: null, strokes: [], live: null, at: null },
  };

  document.addEventListener('DOMContentLoaded', () => {
    const f = $('#ie-file');
    if (f) f.addEventListener('change', load);
    $$('#ie-ratios .chip').forEach((b) =>
      b.addEventListener('click', () => {
        $$('#ie-ratios .chip').forEach((x) => x.classList.toggle('active', x === b));
        S.ratio = b.dataset.ratio === 'free' ? 0 : parseFloat(b.dataset.ratio);
        setMode('crop');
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
      cv.addEventListener('pointerleave', () => hideRing());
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
    $('#ie-crop-apply').addEventListener('click', () => {
      setMode('crop');
      applyCrop();
    });
    $('#ie-crop-reset').addEventListener('click', () => {
      if (!S.base) return;
      setMode('crop');
      S.rect = { x: 0, y: 0, w: S.base.width, h: S.base.height };
      render();
    });
    $('#ie-bg-run').addEventListener('click', removeBg);
    $$('#ie-brush-modes .chip').forEach((b) =>
      b.addEventListener('click', () => {
        setBrushMode(b.dataset.brush);
        setMode('brush');
        if (S.brush.at) showRing(S.brush.at);
      })
    );
    $$('#ie-modes .chip[data-mode]').forEach((b) =>
      b.addEventListener('click', () => {
        setMode(b.dataset.mode);
        if (S.mode === 'brush' && !S.brush.mode) setBrushMode('erase');
      })
    );
    const undoBtn = $('#ie-undo');
    if (undoBtn) undoBtn.addEventListener('click', undo);
    const bs = $('#ie-brush-size');
    if (bs)
      bs.addEventListener('input', () => {
        S.brush.size = parseInt(bs.value, 10) || 48;
        if (S.brush.at) showRing(S.brush.at);
      });
    const brushUndo = $('#ie-brush-undo');
    if (brushUndo) brushUndo.addEventListener('click', undoStroke);
    $('#ie-brush-reset').addEventListener('click', () => {
      if (!S.brush.initial) return;
      pushUndo();
      S.brush.strokes = [];
      S.cut = copyCanvas(S.brush.initial);
      render();
      setStatus('#ie-status', t('ie.brush.cleared'), 'ok');
    });
    $$('#ie-bgopts .chip').forEach((b) =>
      b.addEventListener('click', () => {
        $$('#ie-bgopts .chip').forEach((x) => x.classList.toggle('active', x === b));
        pushUndo();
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
    const autoBtn = $('#ie-auto');
    if (autoBtn) autoBtn.addEventListener('click', autoFix);
    const upBtn = $('#ie-upscale');
    if (upBtn) upBtn.addEventListener('click', upscale);
    const cmp = $('#ie-compare');
    if (cmp) {
      const on = () => { if (!S.orig) return; S.showOrig = true; render(); };
      const off = () => { if (!S.showOrig) return; S.showOrig = false; render(); };
      cmp.addEventListener('pointerdown', on);
      cmp.addEventListener('pointerup', off);
      cmp.addEventListener('pointerleave', off);
      cmp.addEventListener('pointercancel', off);
    }
    const sharp = $('#ie-sharpen');
    if (sharp) sharp.addEventListener('change', () => sharpenImage(parseInt(sharp.value, 10) || 0));
    const den = $('#ie-denoise');
    if (den) den.addEventListener('change', () => denoiseImage(parseInt(den.value, 10) || 0));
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
      S.undo = [];
      S.mode = 'crop';
      S.brush = { mode: null, size: S.brush.size || 48, initial: null, strokes: [], live: null, at: null };
      $$('#ie-modes .chip[data-mode]').forEach((x) => x.classList.toggle('active', x.dataset.mode === 'crop'));
      const modes = $('#ie-modes');
      if (modes) modes.style.display = 'none';
      hideRing();
      const touch = $('#ie-touch');
      if (touch) touch.style.display = 'none';
      $$('#ie-brush-modes .chip').forEach((x) => x.classList.remove('active'));
      const cv0 = $('#ie-canvas');
      if (cv0) cv0.style.cursor = 'default';
      S.orig = copyCanvas(S.base);
      S.showOrig = false;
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
    if (S.showOrig && S.orig) {
      cover(ctx, S.orig, cv.width, cv.height);
      const d0 = $('#ie-dims');
      if (d0) d0.textContent = t('ie.enh.orig');
      return;
    }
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
    if (S.mode === 'brush' && S.cut) return;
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

  function painting() {
    return S.mode === 'brush' && S.brush.mode && S.cut;
  }

  function capture(e) {
    const cv = $('#ie-canvas');
    if (cv && e.pointerId != null && cv.setPointerCapture) {
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    }
  }

  function down(e) {
    if (!S.base) return;
    const p = pos(e);
    if (painting()) {
      e.preventDefault();
      capture(e);
      startStroke(p);
      return;
    }
    const h = hit(p);
    if (!h) return;
    e.preventDefault();
    capture(e);
    S.drag = { kind: h, start: p, rect: Object.assign({}, S.rect) };
  }

  function move(e) {
    if (!S.base) return;
    const p = pos(e);
    if (painting()) {
      S.brush.at = { x: e.clientX, y: e.clientY };
      showRing(S.brush.at);
      $('#ie-canvas').style.cursor = 'none';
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

  /* ---- screen feedback: a ring the size of the brush ---- */

  function showRing(at) {
    const ring = $('#ie-ring');
    const cv = $('#ie-canvas');
    if (!ring || !cv) return;
    if (!painting()) return hideRing();
    const b = cv.getBoundingClientRect();
    const wrap = cv.parentElement.getBoundingClientRect();
    const d = Math.max(8, S.brush.size * S.scale);
    ring.hidden = false;
    ring.style.width = d + 'px';
    ring.style.height = d + 'px';
    ring.style.left = b.left - wrap.left + (at.x - b.left) + 'px';
    ring.style.top = b.top - wrap.top + (at.y - b.top) + 'px';
  }

  function hideRing() {
    const ring = $('#ie-ring');
    if (ring) ring.hidden = true;
  }

  function setMode(mode) {
    S.mode = mode === 'brush' && S.cut ? 'brush' : 'crop';
    $$('#ie-modes .chip[data-mode]').forEach((x) => x.classList.toggle('active', x.dataset.mode === S.mode));
    const cv = $('#ie-canvas');
    if (cv) cv.style.cursor = S.mode === 'brush' ? 'none' : 'default';
    if (S.mode !== 'brush') hideRing();
    render();
  }

  /* ---- undo: whole-editor snapshots ---- */

  function snapshot() {
    return {
      base: copyCanvas(S.base),
      cut: S.cut ? copyCanvas(S.cut) : null,
      initial: S.brush.initial ? copyCanvas(S.brush.initial) : null,
      strokes: S.brush.strokes.slice(),
      rect: Object.assign({}, S.rect),
      bgMode: S.bg.mode,
      adjust: Object.assign({}, S.adjust),
    };
  }

  function pushUndo() {
    if (!S.base) return;
    S.undo.push(snapshot());
    if (S.undo.length > 8) S.undo.shift();
  }

  function undo() {
    if (!S.undo.length) {
      setStatus('#ie-status', t('ie.undo.none'), 'warn');
      return;
    }
    const u = S.undo.pop();
    S.base = u.base;
    S.cut = u.cut;
    S.brush.initial = u.initial;
    S.brush.strokes = u.strokes;
    S.rect = u.rect;
    S.bg.mode = u.bgMode;
    S.adjust = u.adjust;
    $('#ie-brightness').value = S.adjust.b;
    $('#ie-contrast').value = S.adjust.c;
    $('#ie-saturation').value = S.adjust.s;
    $$('#ie-bgopts .chip').forEach((x) => x.classList.toggle('active', x.dataset.bg === S.bg.mode));
    if (!S.cut) {
      setBrushMode(null);
      S.mode = 'crop';
    }
    hideRing();
    render();
    setStatus('#ie-status', t('ie.undo.done'), 'ok');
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
    pushUndo();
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
    pushUndo();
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
    setMode('crop');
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
    sq = squareJpeg(canvas, 1024, 0.92);
    out = await postMask('/api/remove-bg-isnet', sq.jpeg, 45000);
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
      pushUndo();
      S.cut = cut;
      S.brush.initial = copyCanvas(cut);
      S.brush.strokes = [];
      S.brush.live = null;
      const touch = $('#ie-touch');
      if (touch) touch.style.display = 'block';
      const modes = $('#ie-modes');
      if (modes) modes.style.display = 'flex';
      if (!S.brush.mode) setBrushMode('erase');
      setMode('brush');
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

  /* ---- enhance: all local, no model, faces untouched ---- */

  function workingCanvas() {
    return S.cut || S.base;
  }

  function applyToBoth(fn) {
    S.base = fn(S.base);
    if (S.cut) S.cut = fn(S.cut);
  }

  function blurredCopy(src, px) {
    const c = document.createElement('canvas');
    c.width = src.width;
    c.height = src.height;
    const ctx = c.getContext('2d');
    ctx.filter = 'blur(' + px + 'px)';
    ctx.drawImage(src, 0, 0);
    return c;
  }

  function sharpenImage(amount) {
    if (!S.base) return;
    const a = Math.max(0, Math.min(100, amount)) / 100;
    if (a === 0) return;
    pushUndo();
    applyToBoth((src) => {
      const out = copyCanvas(src);
      const ctx = out.getContext('2d');
      const base = src.getContext('2d').getImageData(0, 0, src.width, src.height);
      const blur = blurredCopy(src, 1).getContext('2d').getImageData(0, 0, src.width, src.height);
      const d = base.data;
      const b = blur.data;
      for (let i = 0; i < d.length; i += 4) {
        d[i] = Math.max(0, Math.min(255, d[i] + (d[i] - b[i]) * a * 1.3));
        d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + (d[i + 1] - b[i + 1]) * a * 1.3));
        d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + (d[i + 2] - b[i + 2]) * a * 1.3));
      }
      ctx.putImageData(base, 0, 0);
      return out;
    });
    render();
    setStatus('#ie-status', t('ie.enh.sharp.done'), 'ok');
  }

  function denoiseImage(amount) {
    if (!S.base) return;
    const a = Math.max(0, Math.min(100, amount)) / 100;
    if (a === 0) return;
    pushUndo();
    applyToBoth((src) => {
      const out = copyCanvas(src);
      const ctx = out.getContext('2d');
      const sharp = src.getContext('2d').getImageData(0, 0, src.width, src.height);
      const soft = blurredCopy(src, 1.4).getContext('2d').getImageData(0, 0, src.width, src.height);
      const d = sharp.data;
      const sft = soft.data;
      for (let i = 0; i < d.length; i += 4) {
        d[i] = d[i] * (1 - a) + sft[i] * a;
        d[i + 1] = d[i + 1] * (1 - a) + sft[i + 1] * a;
        d[i + 2] = d[i + 2] * (1 - a) + sft[i + 2] * a;
      }
      ctx.putImageData(sharp, 0, 0);
      return out;
    });
    render();
    setStatus('#ie-status', t('ie.enh.denoise.done'), 'ok');
  }

  function autoFix() {
    if (!S.base) return;
    pushUndo();
    // histogram of a small copy: cheap and good enough for a light correction
    const w = 160;
    const h = Math.max(1, Math.round((S.base.height / S.base.width) * w));
    const small = document.createElement('canvas');
    small.width = w;
    small.height = h;
    const sctx = small.getContext('2d');
    sctx.drawImage(workingCanvas(), 0, 0, w, h);
    const px = sctx.getImageData(0, 0, w, h).data;
    const hist = new Array(256).fill(0);
    let sum = 0;
    let n = 0;
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] < 40) continue;
      const l = Math.round(0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]);
      hist[l] += 1;
      sum += l;
      n += 1;
    }
    if (!n) return;
    const cut = Math.round(n * 0.02);
    let lo = 0;
    let hi = 255;
    let acc = 0;
    for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc > cut) { lo = i; break; } }
    acc = 0;
    for (let i = 255; i >= 0; i--) { acc += hist[i]; if (acc > cut) { hi = i; break; } }
    const mean = sum / n;
    const span = Math.max(16, hi - lo);
    // gentle: aim the mid-tone near 128 and open the range a little
    let contrast = Math.round((230 / span) * 100);
    contrast = Math.max(100, Math.min(135, contrast));
    let brightness = Math.round((128 / Math.max(40, mean)) * 100);
    brightness = Math.max(96, Math.min(118, brightness));
    S.adjust = { b: brightness, c: contrast, s: 100 };
    $('#ie-brightness').value = brightness;
    $('#ie-contrast').value = contrast;
    $('#ie-saturation').value = 100;
    render();
    setStatus('#ie-status', t('ie.enh.auto.done'), 'ok');
  }

  function upscale() {
    if (!S.base) return;
    if (S.base.width > 4000) {
      setStatus('#ie-status', t('ie.enh.up.limit'), 'warn');
      return;
    }
    pushUndo();
    applyToBoth((src) => {
      const c = document.createElement('canvas');
      c.width = src.width * 2;
      c.height = src.height * 2;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(src, 0, 0, c.width, c.height);
      return c;
    });
    if (S.brush.initial) {
      const ini = copyCanvas(S.brush.initial);
      const c = document.createElement('canvas');
      c.width = ini.width * 2;
      c.height = ini.height * 2;
      const ictx = c.getContext('2d');
      ictx.imageSmoothingEnabled = true;
      ictx.imageSmoothingQuality = 'high';
      ictx.drawImage(ini, 0, 0, c.width, c.height);
      S.brush.initial = c;
    }
    S.rect = { x: 0, y: 0, w: S.base.width, h: S.base.height };
    render();
    setStatus('#ie-status', t('ie.enh.up.done', { w: S.base.width, h: S.base.height }), 'ok');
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
