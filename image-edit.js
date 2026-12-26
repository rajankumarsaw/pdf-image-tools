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
    pp: { mm: '', w: 0, h: 0 }, // passport size in mm and the exact pixel target
    ppIntent: false, // arrived from the Passport photo card
    undo: [], // snapshots, newest last
    brush: { mode: null, size: 48, initial: null, strokes: [], live: null, at: null },
    step: 1, // which wizard step is open (1..5)
    guide: true, // face guide overlay in step 1
    page: '4x6x4', // print sheet preset
    qty: 4, // copies on the sheet
    feather: 0, // px of edge softening after a cutout
    temp: 0, // warmth, -50 (cool) to 50 (warm)
    modesShown: false, // the Crop / Touch up switch appears after background removal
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
    const rotL = $('#ie-rot-left');
    if (rotL) rotL.addEventListener('click', () => rotateBase(-1));
    const rotR = $('#ie-rot-right');
    if (rotR) rotR.addEventListener('click', () => rotateBase(1));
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
    const ppSize = $('#ie-pp-size');
    if (ppSize) ppSize.addEventListener('change', () => applyPassportSize(ppSize.value));
    $$('#ie-swatches .chip[data-colour]').forEach((b) =>
      b.addEventListener('click', () => {
        $$('#ie-swatches .chip[data-colour]').forEach((x) => x.classList.toggle('active', x === b));
        setBackground(b.dataset.colour);
      })
    );
    const fe = $('#ie-feather');
    if (fe) fe.addEventListener('input', () => { S.feather = parseInt(fe.value, 10) || 0; render(); });
    const tp = $('#ie-temp');
    if (tp) tp.addEventListener('input', () => { S.temp = parseInt(tp.value, 10) || 0; render(); });
    const ff = $('#ie-face-find');
    if (ff) ff.addEventListener('click', autoFrame);
    const guide = $('#ie-pp-guide');
    if (guide) guide.addEventListener('change', () => { S.guide = guide.checked; render(); });
    $$('#ie-pp-page .chip').forEach((b) =>
      b.addEventListener('click', () => {
        $$('#ie-pp-page .chip').forEach((x) => x.classList.toggle('active', x === b));
        S.page = b.dataset.page;
        const q = $('#ie-pp-qty');
        if (q) q.value = S.page === 'a4' ? 24 : S.page === '4x6x8' ? 8 : 4;
        S.qty = parseInt(q ? q.value : '4', 10) || 4;
      })
    );
    const qty = $('#ie-pp-qty');
    if (qty) qty.addEventListener('input', () => { S.qty = Math.max(1, Math.min(24, parseInt(qty.value, 10) || 1)); });
    const make = $('#ie-pp-make');
    if (make) make.addEventListener('click', () => printSheet(S.page, S.qty));
    // step navigation
    $$('#ie-steps .ie-step').forEach((b) => b.addEventListener('click', () => goStep(parseInt(b.dataset.step, 10))));
    const prev = $('#ie-prev');
    if (prev) prev.addEventListener('click', () => goStep(S.step - 1));
    const next = $('#ie-next');
    if (next) next.addEventListener('click', () => goStep(S.step + 1));
    const sharp = $('#ie-sharpen');
    if (sharp) sharp.addEventListener('change', () => sharpenImage(parseInt(sharp.value, 10) || 0));
    const den = $('#ie-denoise');
    if (den) den.addEventListener('change', () => denoiseImage(parseInt(den.value, 10) || 0));
    $('#ie-download').addEventListener('click', download);
  });

  function filter() {
    const base =
      'brightness(' + S.adjust.b + '%) contrast(' + S.adjust.c + '%) saturate(' + S.adjust.s + '%)';
    return S.cut && S.feather ? base + ' blur(' + S.feather + 'px)' : base;
  }

  /* warmth: a thin colour wash that only touches pixels that are already there */
  function applyTemp(ctx, w, h) {
    if (!S.temp) return;
    const v = S.temp;
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle =
      v > 0
        ? 'rgba(255,150,40,' + (v / 50) * 0.16 + ')'
        : 'rgba(60,130,255,' + (-v / 50) * 0.16 + ')';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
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
      S.pp = { mm: '', w: 0, h: 0 };
      const ppSel = $('#ie-pp-size');
      if (ppSel) ppSel.value = '';
      if (S.ppIntent) {
        if (ppSel) ppSel.value = '35x45';
        applyPassportSize('35x45');
      }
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
      S.step = 1;
      S.page = '4x6x4';
      S.qty = 4;
      const qEl = $('#ie-pp-qty');
      if (qEl) qEl.value = 4;
      syncSteps();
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
    /* the chosen background fills the whole canvas, not just the photo's own
       rectangle, so no transparent strip can survive inside the crop frame */
    if (S.bg.mode === 'color') {
      ctx.fillStyle = S.bg.color;
      ctx.fillRect(0, 0, cv.width, cv.height);
    } else if (S.bg.mode === 'image' && S.bg.img) {
      cover(ctx, S.bg.img, cv.width, cv.height);
    }
    ctx.filter = filter();
    ctx.drawImage(S.cut || S.base, 0, 0, cv.width, cv.height);
    ctx.filter = 'none';
    applyTemp(ctx, cv.width, cv.height);
    const stage = cv.closest('.ie-stage');
    if (stage) stage.classList.toggle('is-checker', S.bg.mode === 'none' && !!S.cut);
    const d = $('#ie-dims');
    if (d) d.textContent = S.base.width + ' × ' + S.base.height + ' px';
    drawCropOverlay(ctx, cv);
    if (S.pp.w && S.guide && S.step === 1) drawFaceGuide(ctx, cv);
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
    if (S.step !== 1) {
      /* later steps: only show which part will be exported, no handles */
      if (full) return;
      ctx.save();
      ctx.strokeStyle = 'rgba(37,99,235,.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.strokeRect(x, y, w, h);
      ctx.restore();
      return;
    }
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

  /* ---- steps: 1 crop, 2 background, 3 improve, 4 sheet, 5 download ---- */

  function syncSteps() {
    $$('#ie-steps .ie-step').forEach((b) => {
      const n = parseInt(b.dataset.step, 10);
      b.classList.toggle('active', n === S.step);
      b.classList.toggle('done', n < S.step);
      b.setAttribute('aria-current', n === S.step ? 'step' : 'false');
    });
    $$('.ie-panel').forEach((p) => {
      p.hidden = parseInt(p.dataset.step, 10) !== S.step;
    });
    const modes = $('#ie-modes');
    if (modes) modes.style.display = S.modesShown && (S.step === 1 || S.step === 2) ? 'flex' : 'none';
    const prev = $('#ie-prev');
    const next = $('#ie-next');
    if (prev) prev.disabled = S.step <= 1;
    if (next) {
      next.textContent = S.step >= 4 ? t('ie.done') : t('ie.next');
      next.disabled = S.step >= 4;
    }
  }

  function goStep(n) {
    if (!S.base) {
      /* no photo yet: say why nothing happened instead of a silent no-op */
      setStatus('#ie-status', t('ad.err.nofile'), 'warn');
      return;
    }
    S.step = Math.max(1, Math.min(4, n));
    if (S.step === 1) setMode('crop');
    syncSteps();
    render();
    if (window.innerWidth < 760) {
      const work = $('#ie-work');
      if (work && work.scrollIntoView) work.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
  }

  /* ---- undo: whole-editor snapshots ---- */

  function snapshot() {
    return {
      base: copyCanvas(S.base),
      orig: S.orig ? copyCanvas(S.orig) : null,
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
    if (u.orig) S.orig = u.orig;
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

  /* Turn the whole photo a quarter turn: the working image, the cutout, the
     brush baseline and the copy kept for Hold to compare all go together, so
     nothing ends up sideways against the others. */
  function turned(src, dir) {
    const c = document.createElement('canvas');
    c.width = src.height;
    c.height = src.width;
    const x = c.getContext('2d');
    x.translate(c.width / 2, c.height / 2);
    x.rotate((dir * Math.PI) / 2);
    x.drawImage(src, -src.width / 2, -src.height / 2);
    return c;
  }

  function rotateBase(dir) {
    if (!S.base) return;
    pushUndo();
    S.base = turned(S.base, dir);
    if (S.cut) S.cut = turned(S.cut, dir);
    if (S.brush.initial) S.brush.initial = turned(S.brush.initial, dir);
    if (S.orig) S.orig = turned(S.orig, dir);
    S.brush.strokes = [];
    S.brush.live = null;
    S.rect = { x: 0, y: 0, w: S.base.width, h: S.base.height };
    hideRing();
    const size = $('#ie-pp-size');
    /* a passport size that is picked again gets a frame that fits the new
       orientation instead of a rectangle left over from the old one */
    if (size && size.value) {
      applyPassportSize(size.value);
    } else {
      render();
    }
    setStatus('#ie-status', t('ie.rot.done'), 'ok');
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

  if (location.search.indexOf('qa=1') >= 0) {
    // QA only: read the current crop rect, size preset and step
    window.__ieState = () => ({ rect: S.rect && { ...S.rect }, pp: { ...S.pp }, step: S.step, base: S.base && { w: S.base.width, h: S.base.height } });
  }

  /* ---- passport photo: exact sizes, face guide, print sheet ---- */

  const PP_DPI = 300;
  const MM = [
    ['35x45', 35, 45],
    ['2x2in', 50.8, 50.8], // 2 x 2 inch = 600 x 600 px at 300 DPI
    ['25x35', 25, 35],
  ];

  function mmToPx(mm) {
    return Math.round((mm / 25.4) * PP_DPI);
  }

  function applyPassportSize(value) {
    if (!S.base) return;
    const fullRect = () => ({ x: 0, y: 0, w: S.base.width, h: S.base.height });
    if (!value) {
      S.pp = { mm: '', w: 0, h: 0 };
      S.rect = fullRect();
      setMode('crop');
      render();
      return;
    }
    const row = MM.find((r) => r[0] === value);
    if (!row) {
      setStatus('#ie-status', t('ie.pp.size.unknown'), 'warn');
      return;
    }
    const tw = mmToPx(row[1]);
    const th = mmToPx(row[2]);
    S.pp = { mm: row[1] + ' x ' + row[2] + ' mm', w: tw, h: th };
    /* the frame keeps the exact aspect and covers as much of the photo as it
       can; nothing is cut yet, so another size can be picked at any time */
    const aspect = tw / th;
    const bw = S.base.width;
    const bh = S.base.height;
    let w = bw;
    let h = Math.round(w / aspect);
    if (h > bh) {
      h = bh;
      w = Math.round(h * aspect);
    }
    const x = Math.round((bw - w) / 2);
    const y = Math.round(Math.max(0, Math.min(bh - h, bh * 0.04)));
    S.rect = { x, y, w, h };
    setMode('crop');
    render();
    setStatus('#ie-status', t('ie.pp.done', { w: tw, h: th, mm: S.pp.mm }), 'ok');
  }

  /* ---- auto frame: MediaPipe face landmarks decide where the head sits ---- */

  let faceLib = null;
  const FACE_MOD = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
  const FACE_MODEL = 'vendor/face_landmarker.task';

  async function loadFaceLib() {
    if (faceLib) return faceLib;
    const mod = await import(FACE_MOD);
    const files = await mod.FilesetResolver.forVisionTasks(FACE_MOD + '/wasm');
    faceLib = await mod.FaceLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: new URL(FACE_MODEL, location.href).href, delegate: 'CPU' },
      runningMode: 'IMAGE',
      numFaces: 1,
    });
    return faceLib;
  }

  async function autoFrame() {
    if (!S.base) return setStatus('#ie-status', t('ad.err.nofile'), 'warn');
    const btn = $('#ie-face-find');
    if (btn) btn.disabled = true;
    setStatus('#ie-status', t('ie.face.working'));
    try {
      const lib = await loadFaceLib();
      const out = lib.detect(S.base);
      const lm = out && out.faceLandmarks && out.faceLandmarks[0];
      if (!lm) {
        setStatus('#ie-status', t('ie.face.none'), 'warn');
        return;
      }
      const W = S.base.width;
      const H = S.base.height;
      const yBrow = lm[10].y * H; // forehead, just under the hairline
      const yChin = lm[152].y * H;
      const eyeY = ((lm[33].y + lm[263].y) / 2) * H;
      const faceX = ((lm[33].x + lm[263].x) / 2) * W;
      const faceH = Math.max(10, yChin - yBrow);
      /* hair sits above the landmark brow point; a small allowance cut the top
         of the head off on people with more hair, so allow for the hair and
         keep a margin above the crown */
      const crown = yBrow - 0.30 * faceH;
      const headH = yChin - crown;
      const aspect = S.pp.w && S.pp.h ? S.pp.w / S.pp.h : W / H;
      let fh = headH / 0.72; // head 72% of the frame height (passport range is 70-80%)
      let fw = fh * aspect;
      if (fw > W) {
        fw = W;
        fh = fw / aspect;
      }
      if (fh > H) {
        fh = H;
        fw = fh * aspect;
      }
      let x = faceX - fw / 2;
      let y = crown - 0.08 * fh; // 8% empty above the crown, chin sits near 80%
      x = Math.max(0, Math.min(W - fw, x));
      y = Math.max(0, Math.min(H - fh, y));
      S.rect = { x: Math.round(x), y: Math.round(y), w: Math.round(fw), h: Math.round(fh) };
      setMode('crop');
      render();
      setStatus('#ie-status', t('ie.face.done'), 'ok');
    } catch (e) {
      setStatus('#ie-status', t('ie.face.fail'), 'warn');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function drawFaceGuide(ctx, cv) {
    const r = S.rect || { x: 0, y: 0, w: S.base.width, h: S.base.height };
    const x = r.x * S.scale;
    const y = r.y * S.scale;
    const w = r.w * S.scale;
    const h = r.h * S.scale;
    ctx.save();
    ctx.strokeStyle = 'rgba(37,99,235,.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    // head oval: about 62% of the frame height, starting just below the top edge
    const headH = h * 0.75;
    const headW = headH * 0.62;
    const cx = x + w / 2;
    const top = y + h * 0.03;
    ctx.beginPath();
    ctx.ellipse(cx, top + headH / 2, headW / 2, headH / 2, 0, 0, Math.PI * 2);
    ctx.stroke();
    // eye line at 45% of the head oval
    const eyeY = y + h * 0.4; // eye line about 60% up from the bottom edge
    ctx.beginPath();
    ctx.moveTo(x + w * 0.12, eyeY);
    ctx.lineTo(x + w * 0.88, eyeY);
    ctx.stroke();
    // centre line
    ctx.setLineDash([3, 6]);
    ctx.beginPath();
    ctx.moveTo(cx, y);
    ctx.lineTo(cx, y + h);
    ctx.stroke();
    ctx.restore();
  }

  function setBackground(color) {
    if (!S.base) return;
    pushUndo();
    S.bg.mode = 'color';
    S.bg.color = color;
    const col = $('#ie-color');
    if (col) col.value = color;
    $$('#ie-swatches .chip[data-colour]').forEach((x) =>
      x.classList.toggle('active', (x.dataset.colour || '').toLowerCase() === String(color).toLowerCase())
    );
    $$('#ie-bgopts .chip').forEach((x) => x.classList.toggle('active', x.dataset.bg === 'color'));
    const wrap = $('#ie-color-wrap');
    if (wrap) wrap.style.display = 'block';
    render();
    setStatus('#ie-status', t(S.cut ? 'ie.pp.bg.set' : 'ie.pp.bg.done'), 'ok');
  }

  /* the finished image at the exact passport pixel size */
  function finishedCanvas(opaque) {
    const r = S.rect || { x: 0, y: 0, w: S.base.width, h: S.base.height };
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(r.w));
    cv.height = Math.max(1, Math.round(r.h));
    const ctx = cv.getContext('2d');
    if (S.bg.mode === 'color') {
      ctx.fillStyle = S.bg.color;
      ctx.fillRect(0, 0, cv.width, cv.height);
    } else if (S.bg.mode === 'image' && S.bg.img) {
      cover(ctx, S.bg.img, cv.width, cv.height);
    } else if (opaque) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, cv.width, cv.height);
    }
    ctx.filter = filter();
    ctx.drawImage(S.cut || S.base, r.x, r.y, r.w, r.h, 0, 0, cv.width, cv.height);
    ctx.filter = 'none';
    applyTemp(ctx, cv.width, cv.height);
    if (!S.pp.w) return cv;
    const out = document.createElement('canvas');
    out.width = S.pp.w;
    out.height = S.pp.h;
    const octx = out.getContext('2d');
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = 'high';
    octx.drawImage(cv, 0, 0, out.width, out.height);
    return out;
  }

  async function printSheet(kind, qty) {
    if (!S.base) return setStatus('#ie-status', t('ad.err.nofile'), 'warn');
    if (!S.pp.w) {
      /* no size picked yet: use the passport default instead of sending the
         user back to step 1 - the sheet button should always make a sheet */
      const sel = $('#ie-pp-size');
      if (sel) sel.value = '35x45';
      applyPassportSize('35x45');
      if (!S.pp.w) {
        setStatus('#ie-status', t('ie.pp.sheet.small'), 'warn');
        return;
      }
      setStatus('#ie-status', t('ie.pp.sheet.auto'), 'ok');
    }
    const full = finishedCanvas(true);
    const isA4 = kind === 'a4';
    const sheetW = isA4 ? 2480 : Math.round(4 * PP_DPI);
    const sheetH = isA4 ? 3508 : Math.round(6 * PP_DPI);
    const four = kind === '4x6x4';
    const rotated = four || kind === '4x6x8';
    const mmPx = (mm) => Math.round((mm / 25.4) * PP_DPI);
    const hardCap = isA4 ? 24 : four ? 4 : 8;
    const want = Math.max(1, Math.min(hardCap, parseInt(qty, 10) || hardCap));

    let copyW = full.width;
    let copyH = full.height;
    let source = full;
    if (rotated) {
      /* 45 x 35 mm per copy, turned 90 degrees: two fit across a 4x6 sheet */
      copyW = mmPx(45);
      copyH = mmPx(35);
      const rot = document.createElement('canvas');
      rot.width = copyW;
      rot.height = copyH;
      const rctx = rot.getContext('2d');
      rctx.imageSmoothingEnabled = true;
      rctx.imageSmoothingQuality = 'high';
      rctx.translate(copyW, 0);
      rctx.rotate(Math.PI / 2);
      rctx.drawImage(full, 0, 0, copyH, copyW);
      source = rot;
    }

    /* the grid that holds `want` copies. A gap is needed for cutting, so a
       layout with a real gap always wins over a tighter one with none. */
    const MIN_GAP_MM = 2;
    const cands = [];
    [6, 5, 4, 3, 2, 1, 0].forEach((gapMm) => {
      const g = mmPx(gapMm);
      for (let cols = 1; cols <= 12; cols++) {
        const rows = Math.ceil(want / cols);
        const needW = cols * copyW + (cols - 1) * g;
        const needH = rows * copyH + (rows - 1) * g;
        if (needW > sheetW || needH > sheetH) continue;
        cands.push({ cols, rows, gap: g, waste: cols * rows - want, gapMm });
      }
    });
    cands.sort((a, b) => {
      const ga = a.gapMm >= MIN_GAP_MM ? 0 : 1;
      const gb = b.gapMm >= MIN_GAP_MM ? 0 : 1;
      return ga - gb || a.waste - b.waste || b.gap - a.gap;
    });
    const best = cands[0] || null;
    if (!best) return setStatus('#ie-status', t('ie.pp.sheet.small'), 'warn');

    const sheet = document.createElement('canvas');
    sheet.width = sheetW;
    sheet.height = sheetH;
    const ctx = sheet.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, sheetW, sheetH);
    const totalW = best.cols * copyW + (best.cols - 1) * best.gap;
    const totalH = best.rows * copyH + (best.rows - 1) * best.gap;
    const x0 = Math.round((sheetW - totalW) / 2);
    const y0 = four ? Math.round((sheetH / 2 - totalH) / 2) : Math.round((sheetH - totalH) / 2);
    let n = 0;
    for (let r = 0; r < best.rows && n < want; r++) {
      for (let c = 0; c < best.cols && n < want; c++) {
        const x = x0 + c * (copyW + best.gap);
        const y = y0 + r * (copyH + best.gap);
        ctx.drawImage(source, x, y);
        /* 4 px black frame inside the photo: it stays on the print after cutting */
        const b = 4;
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = b;
        ctx.strokeRect(x + b / 2, y + b / 2, copyW - b, copyH - b);
        n++;
      }
    }

    const blob = await canvasToBlob(sheet, 'image/jpeg', 0.95);
    const sizeLabel = isA4 ? 'A4' : four ? '4x6 in, top half' : '4x6 in';
    const copyMm = Math.round((copyW / PP_DPI) * 25.4) + 'x' + Math.round((copyH / PP_DPI) * 25.4) + ' mm';
    const base = 'passport-sheet-' + (isA4 ? 'a4' : four ? '4x6-4' : '4x6-8') + '-' + n;
    addResult('#ie-results', {
      name: base + '.jpg',
      detail: n + ' copies · ' + copyMm + ' each · ' + sizeLabel + ' · 300 DPI' + (rotated ? ' · ' + t('ie.pp.sheet.rot') : '') + ' · ' + fmtBytes(blob.size),
      blob,
      filename: base + '.jpg',
      preview: URL.createObjectURL(blob),
    });
    try {
      await ensurePdfLib();
      if (window.PDFLib) {
        const doc = await window.PDFLib.PDFDocument.create();
        const pageW = isA4 ? 595.28 : 288;
        const pageH = isA4 ? 841.89 : 432;
        const page = doc.addPage([pageW, pageH]);
        const bytes = new Uint8Array(await blob.arrayBuffer());
        const img = await doc.embedJpg(bytes);
        page.drawImage(img, { x: 0, y: 0, width: pageW, height: pageH });
        const pdfBytes = await doc.save();
        const pdfBlob = new Blob([pdfBytes], { type: 'application/pdf' });
        addResult('#ie-results', {
          name: base + '.pdf',
          detail: 'print-ready · ' + sizeLabel + ' · 300 DPI · ' + fmtBytes(pdfBlob.size),
          blob: pdfBlob,
          filename: base + '.pdf',
        });
      }
    } catch (e) {
      /* the JPG is already there; the PDF is a bonus */
    }
    setStatus('#ie-status', t('ie.pp.sheet.done2', { n, size: sizeLabel }) + ' ' + n + ' x ' + copyMm, 'ok');
    const box = $('#ie-results');
    if (box && box.scrollIntoView) box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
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
    const s = Math.min(n / canvas.width, n / canvas.height);
    const w = Math.max(1, Math.round(canvas.width * s));
    const h = Math.max(1, Math.round(canvas.height * s));
    const x = Math.round((n - w) / 2);
    const y = Math.round((n - h) / 2);
    const fit = document.createElement('canvas');
    fit.width = w;
    fit.height = h;
    const fctx = fit.getContext('2d');
    fctx.imageSmoothingEnabled = true;
    fctx.imageSmoothingQuality = 'high';
    fctx.drawImage(canvas, 0, 0, w, h);
    const cv = document.createElement('canvas');
    cv.width = n;
    cv.height = n;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#7f7f7f';
    ctx.fillRect(0, 0, n, n);
    /* Mirror padding, not a stretched border row: stretching one row/column
       across the whole padding paints a flat colour band next to the subject,
       which the model reads as "the photo ends here" and cuts that part off.
       Mirrored tiles continue the photo's own texture, so a subject touching
       the frame keeps its body. */
    const blit = (dx, dy, fx, fy) => {
      if (dx + w <= 0 || dx >= n || dy + h <= 0 || dy >= n) return;
      ctx.save();
      ctx.translate(fx ? dx + w : dx, fy ? dy + h : dy);
      ctx.scale(fx ? -1 : 1, fy ? -1 : 1);
      ctx.drawImage(fit, 0, 0, w, h);
      ctx.restore();
    };
    blit(x, y, false, false);
    for (let dx = x - w; dx > -w; dx -= w) blit(dx, y, true, false);
    for (let dx = x + w; dx < n; dx += w) blit(dx, y, true, false);
    for (let dy = y - h; dy > -h; dy -= h) blit(x, dy, false, true);
    for (let dy = y + h; dy < n; dy += h) blit(x, dy, false, true);
    for (let dx = x - w; dx > -w; dx -= w) {
      for (let dy = y - h; dy > -h; dy -= h) blit(dx, dy, true, true);
      for (let dy = y + h; dy < n; dy += h) blit(dx, dy, true, true);
    }
    for (let dx = x + w; dx < n; dx += w) {
      for (let dy = y - h; dy > -h; dy -= h) blit(dx, dy, true, true);
      for (let dy = y + h; dy < n; dy += h) blit(dx, dy, true, true);
    }
    return { jpeg: cv.toDataURL('image/jpeg', q).split(',')[1], box: { x: x, y: y, w: w, h: h }, n: n };
  }

  /* largest connected piece of the mask, grown by a few px, so stray blobs of
     background (a chair, a hand rail, the second person out of focus) do not
     survive. Runs on a 256 grid: the keep-mask does not need pixel precision. */
  function largestPiece(mask, w, h) {
    const G = 256;
    const gw = Math.max(8, Math.min(G, w));
    const gh = Math.max(8, Math.round(gw * h / w));
    const sm = document.createElement('canvas');
    sm.width = gw;
    sm.height = gh;
    const sctx = sm.getContext('2d');
    const sid = sctx.createImageData(gw, gh);
    for (let gy = 0; gy < gh; gy++) {
      const sy = Math.min(h - 1, Math.floor(gy * h / gh));
      for (let gx = 0; gx < gw; gx++) {
        const sx = Math.min(w - 1, Math.floor(gx * w / gw));
        const v = mask[(sy * w + sx) * 4 + 3];
        const o = (gy * gw + gx) * 4;
        sid.data[o] = v;
        sid.data[o + 1] = v;
        sid.data[o + 2] = v;
        sid.data[o + 3] = 255;
      }
    }
    sctx.putImageData(sid, 0, 0);
    const b = new Uint8Array(gw * gh);
    for (let i = 0; i < gw * gh; i++) b[i] = sid.data[i * 4] > 38 ? 1 : 0;
    const lab = new Int32Array(gw * gh);
    let cur = 0;
    let best = 0;
    let bestLab = 0;
    const stack = new Int32Array(gw * gh);
    for (let i0 = 0; i0 < gw * gh; i0++) {
      if (!b[i0] || lab[i0]) continue;
      cur++;
      let sp = 0;
      stack[sp++] = i0;
      lab[i0] = cur;
      let cnt = 0;
      while (sp) {
        const p = stack[--sp];
        cnt++;
        const py = (p / gw) | 0;
        const px = p - py * gw;
        if (px > 0 && b[p - 1] && !lab[p - 1]) { lab[p - 1] = cur; stack[sp++] = p - 1; }
        if (px < gw - 1 && b[p + 1] && !lab[p + 1]) { lab[p + 1] = cur; stack[sp++] = p + 1; }
        if (py > 0 && b[p - gw] && !lab[p - gw]) { lab[p - gw] = cur; stack[sp++] = p - gw; }
        if (py < gh - 1 && b[p + gw] && !lab[p + gw]) { lab[p + gw] = cur; stack[sp++] = p + gw; }
      }
      if (cnt > best) { best = cnt; bestLab = cur; }
    }
    if (!bestLab) return;
    /* Clear the full-resolution pixels that belong to a grid cell we dropped.
       The grid is only gw x gh, so its cell index must never be used as an
       index into the full mask - doing that wiped the wrong pixels and left
       whole rows blank, which showed up as horizontal stripes in the hair. */
    for (let gy = 0; gy < gh; gy++) {
      const y0 = Math.floor((gy * h) / gh);
      const y1 = Math.min(h, Math.max(y0 + 1, Math.floor(((gy + 1) * h) / gh)));
      for (let gx = 0; gx < gw; gx++) {
        let keep = 0;
        for (let dy = -2; dy <= 2 && !keep; dy++) {
          const yy = gy + dy;
          if (yy < 0 || yy >= gh) continue;
          for (let dx = -2; dx <= 2; dx++) {
            const xx = gx + dx;
            if (xx < 0 || xx >= gw) continue;
            if (lab[yy * gw + xx] === bestLab) { keep = 1; break; }
          }
        }
        if (keep) continue;
        const x0 = Math.floor((gx * w) / gw);
        const x1 = Math.min(w, Math.max(x0 + 1, Math.floor(((gx + 1) * w) / gw)));
        for (let y = y0; y < y1; y++) {
          const row = y * w;
          for (let x = x0; x < x1; x++) mask[(row + x) * 4 + 3] = 0;
        }
      }
    }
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

  async function serverMask(canvas, onNote) {
    const W = canvas.width;
    const H = canvas.height;
    const MAX_CALLS = 3;
    let calls = 0;
    let alpha = null;      // current mask, full canvas, as a canvas
    let cov = 0;

    const maskFromAlpha = (al, m) => {
      const c = document.createElement('canvas');
      c.width = m;
      c.height = m;
      const x = c.getContext('2d');
      const id = x.createImageData(m, m);
      for (let i = 0; i < m * m; i++) {
        const v = al.charCodeAt(i);
        id.data[i * 4] = v;
        id.data[i * 4 + 1] = v;
        id.data[i * 4 + 2] = v;
        id.data[i * 4 + 3] = 255;
      }
      x.putImageData(id, 0, 0);
      return c;
    };
    const coverageOf = (al) => {
      let hits = 0;
      for (let i = 0; i < al.length; i += 7) if (al.charCodeAt(i) > 127) hits++;
      return hits / (al.length / 7);
    };
    const bboxOf = (cv) => {
      const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
      let x0 = cv.width, y0 = cv.height, x1 = -1, y1 = -1;
      for (let y = 0; y < cv.height; y++) {
        for (let x = 0; x < cv.width; x++) {
          if (d[(y * cv.width + x) * 4] > 127) {
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
          }
        }
      }
      return x1 < 0 ? null : { x0: x0, y0: y0, x1: x1, y1: y1 };
    };
    /* run the model on one rectangle of the photo, return a full-frame mask */
    const runRect = async (rx, ry, rw, rh) => {
      const crop = document.createElement('canvas');
      crop.width = rw;
      crop.height = rh;
      crop.getContext('2d').drawImage(canvas, rx, ry, rw, rh, 0, 0, rw, rh);
      const sq = squareJpeg(crop, 1024, 0.92);
      const out = await postMask('/api/remove-bg-isnet', sq.jpeg, 45000);
      calls++;
      if (!out.m || out.alpha.length !== out.m * out.m) return null;
      const mc = maskFromAlpha(out.alpha, out.m);
      const k = out.m / sq.n;
      const full = document.createElement('canvas');
      full.width = W;
      full.height = H;
      const fctx = full.getContext('2d');
      fctx.imageSmoothingEnabled = true;
      fctx.imageSmoothingQuality = 'high';
      fctx.drawImage(mc, sq.box.x * k, sq.box.y * k, sq.box.w * k, sq.box.h * k, rx, ry, rw, rh);
      return full;
    };

    let full = await runRect(0, 0, W, H);
    if (!full) throw new Error('bad mask');
    alpha = full;
    cov = coverageOf(alpha);

    /* Crop chain: a full-body photo fitted into the 1024 square leaves the
       person ~120 px tall and the mask comes back thin or broken. While the
       subject still covers under a quarter of the frame, crop to it (with a
       small margin) and run again, up to three server calls in total. A new
       pass is only kept when it is not worse than the one before. */
    for (let step = 0; step < MAX_CALLS - 1; step++) {
      const bb = bboxOf(alpha);
      if (!bb) break;
      const bw = bb.x1 - bb.x0 + 1;
      const bh = bb.y1 - bb.y0 + 1;
      if ((bw * bh) / (W * H) >= 0.25) break;
      if (onNote) onNote();
      const mx = bw * 0.08 + 6;
      const my = bh * 0.08 + 6;
      const rx = Math.max(0, Math.floor(bb.x0 - mx));
      const ry = Math.max(0, Math.floor(bb.y0 - my));
      const rw = Math.min(W - rx, Math.ceil(bw + 2 * mx));
      const rh = Math.min(H - ry, Math.ceil(bh + 2 * my));
      if (rw < 24 || rh < 24) break;
      let next = null;
      try {
        next = await runRect(rx, ry, rw, rh);
      } catch (e) {
        break;
      }
      if (!next) break;
      const nc = coverageOf(next);
      if (nc < Math.max(0.02, cov * 0.85)) break;
      alpha = next;
      cov = nc;
    }

    const outCv = document.createElement('canvas');
    outCv.width = W;
    outCv.height = H;
    const octx = outCv.getContext('2d');
    octx.drawImage(canvas, 0, 0);
    const id = octx.getImageData(0, 0, W, H);
    const ad = alpha.getContext('2d').getImageData(0, 0, W, H).data;
    for (let i = 0; i < W * H; i++) id.data[i * 4 + 3] = ad[i * 4];

    /* Dark and black-and-white photos: the model returns a weak mask. One more
       pass on a brightened copy, only when no crop pass ran, and the union of
       both masks is kept. */
    try {
      let L = 0;
      let cnt = 0;
      for (let i = 0; i < id.data.length; i += 256) {
        L += id.data[i] * 0.299 + id.data[i + 1] * 0.587 + id.data[i + 2] * 0.114;
        cnt++;
      }
      if (cnt && L / cnt < 60 && calls < MAX_CALLS) {
        if (onNote) onNote();
        const eq = document.createElement('canvas');
        eq.width = W;
        eq.height = H;
        const ectx = eq.getContext('2d');
        if (typeof ectx.filter === 'string') {
          ectx.filter = 'brightness(1.55) contrast(1.35)';
          ectx.drawImage(canvas, 0, 0);
          ectx.filter = 'none';
          const sq3 = squareJpeg(eq, 1024, 0.92);
          const out3 = await postMask('/api/remove-bg-isnet', sq3.jpeg, 45000);
          calls++;
          if (out3.m && out3.alpha.length === out3.m * out3.m) {
            const hits3 = coverageOf(out3.alpha);
            if (hits3 > 0.02) {
              const mc3 = maskFromAlpha(out3.alpha, out3.m);
              const k3 = out3.m / sq3.n;
              const b3 = document.createElement('canvas');
              b3.width = W;
              b3.height = H;
              const b3ctx = b3.getContext('2d');
              b3ctx.imageSmoothingEnabled = true;
              b3ctx.imageSmoothingQuality = 'high';
              b3ctx.drawImage(mc3, sq3.box.x * k3, sq3.box.y * k3, sq3.box.w * k3, sq3.box.h * k3, 0, 0, W, H);
              const d3 = b3ctx.getImageData(0, 0, W, H).data;
              for (let i = 0; i < W * H; i++) {
                const v = d3[i * 4];
                if (v > id.data[i * 4 + 3]) id.data[i * 4 + 3] = v;
              }
            }
          }
        }
      }
    } catch (e) { /* keep the mask we have */ }

    try {
      largestPiece(id.data, W, H);
    } catch (e) { /* keep the raw mask */ }
    octx.putImageData(id, 0, 0);
    return outCv;
  }

  /* Native-resolution edge refine. The model answers at 1024 and that mask is
     upscaled to the photo, which leaves a soft, slightly stepped silhouette and
     a grey fringe where the upscaled alpha crosses the hair. Here the alpha is
     pulled onto the photo's own pixel edges with a guided filter (guide = the
     photo's luminance) and then feathered by 1 px, so the outline follows the
     strands instead of a blob. Skipped on huge photos to keep memory sane. */
  function refineNative(canvas) {
    const t0 = performance.now();
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const n = w * h;
    if (n > 4.2e6) return;
    const id = ctx.getImageData(0, 0, w, h);
    const d = id.data;
    const I = new Float32Array(n);
    const P = new Float32Array(n);
    for (let i = 0, j = 0; i < n; i++, j += 4) {
      I[i] = (d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114) / 255;
      P[i] = d[j + 3] / 255;
    }
    const r = Math.max(2, Math.round(Math.min(w, h) / 240));
    const eps = 3e-4;
    const box = (src, dst) => {
      const k = 2 * r + 1;
      const tmp = new Float32Array(n);
      for (let y = 0; y < h; y++) {
        const row = y * w;
        let sum = 0;
        for (let x = -r; x <= r; x++) sum += src[row + Math.min(w - 1, Math.max(0, x))];
        for (let x = 0; x < w; x++) {
          tmp[row + x] = sum / k;
          sum += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)];
        }
      }
      for (let x = 0; x < w; x++) {
        let sum = 0;
        for (let y = -r; y <= r; y++) sum += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
        for (let y = 0; y < h; y++) {
          dst[y * w + x] = sum / k;
          sum += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
        }
      }
      return dst;
    };
    const meanI = box(I, new Float32Array(n));
    const meanP = box(P, new Float32Array(n));
    const T = new Float32Array(n);
    for (let i = 0; i < n; i++) T[i] = I[i] * I[i];
    const corrI = box(T, new Float32Array(n));
    for (let i = 0; i < n; i++) T[i] = I[i] * P[i];
    const corrIP = box(T, new Float32Array(n));
    const A = new Float32Array(n);
    const B = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const varI = corrI[i] - meanI[i] * meanI[i];
      const covIP = corrIP[i] - meanI[i] * meanP[i];
      A[i] = covIP / (varI + eps);
      B[i] = meanP[i] - A[i] * meanI[i];
    }
    const meanA = box(A, new Float32Array(n));
    const meanB = box(B, new Float32Array(n));
    const alpha = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const q = meanA[i] * I[i] + meanB[i];
      const v = P[i];
      const wgt = Math.min(1, 4 * v * (1 - v)); // only inside the soft band
      let a = v * (1 - wgt) + q * wgt;
      alpha[i] = a < 0 ? 0 : a > 1 ? 1 : a;
    }
    // 1 px 1-2-1 feather so no single-pixel steps survive on the outline
    const feather = new Float32Array(n);
    for (let y = 0; y < h; y++) {
      const row = y * w;
      for (let x = 0; x < w; x++) {
        const l = alpha[row + (x > 0 ? x - 1 : 0)];
        const c = alpha[row + x];
        const rr = alpha[row + (x < w - 1 ? x + 1 : w - 1)];
        feather[row + x] = (l + 2 * c + rr) / 4;
      }
    }
    for (let x = 0; x < w; x++) {
      for (let y = 0; y < h; y++) {
        const u = alpha[(y > 0 ? y - 1 : 0) * w + x];
        const c = feather[y * w + x];
        const dn = feather[(y < h - 1 ? y + 1 : h - 1) * w + x];
        const v = (u + 2 * c + dn) / 4;
        alpha[y * w + x] = v;
      }
    }
    for (let i = 0, j = 0; i < n; i++, j += 4) d[j + 3] = Math.round(alpha[i] * 255);
    ctx.putImageData(id, 0, 0);
    window.__refineMs = Math.round(performance.now() - t0);
  }

  function improveEdges(canvas) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const id = ctx.getImageData(0, 0, w, h);
    const d = id.data;
    /* a gentle smoothstep, not a hard contrast stretch: a hard stretch is what
       turned a soft mask into a stepped outline */
    const lo = 26;
    const hi = 232;
    for (let i = 3; i < d.length; i += 4) {
      let a = (d[i] - lo) / (hi - lo);
      a = a < 0 ? 0 : a > 1 ? 1 : a;
      a = a * a * (3 - 2 * a);
      d[i] = Math.round(a * 255);
    }
    const a0 = new Uint8Array(w * h);
    for (let i = 0, p = 0; i < d.length; i += 4, p++) a0[p] = d[i + 3];
    const a1 = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        /* 1-2-1 gaussian: a box blur leaves the edge looking square */
        const xm = x > 0 ? x - 1 : 0;
        const xp = x < w - 1 ? x + 1 : w - 1;
        const ym = y > 0 ? y - 1 : 0;
        const yp = y < h - 1 ? y + 1 : h - 1;
        const s = a0[y * w + xm] + 2 * a0[y * w + x] + a0[y * w + xp]
          + 2 * (a0[ym * w + xm] + 2 * a0[ym * w + x] + a0[ym * w + xp])
          + a0[yp * w + xm] + 2 * a0[yp * w + x] + a0[yp * w + xp];
        a1[y * w + x] = s / 16;
      }
    }
    for (let i = 0, p = 0; i < d.length; i += 4, p++) d[i + 3] = a1[p];
    ctx.putImageData(id, 0, 0);
  }

  /* Passport photos are printed on a solid background, so a soft or striped
     matte in the hair is worse than useless: over a transparent canvas the
     checkerboard shows through and the head looks broken. For a passport size
     the matte is cleaned up - keep the main subject, close small gaps, fill the
     holes inside it - and then made solid with one 1-2-1 pass so the edge does
     not look cut with scissors. */
  function solidifyCutout(canvas) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const n = w * h;
    const id = ctx.getImageData(0, 0, w, h);
    const d = id.data;
    let hard = new Uint8Array(n);
    for (let i = 0, p = 0; i < n; i++, p += 4) hard[i] = d[p + 3] >= 110 ? 1 : 0;

    /* 1. close the thin gaps first: the mask comes back with rows and specks
       missing in hair, and those are exactly what showed as lines. Closing
       comes before any other clean-up so the hair stays joined to the head -
       dropping pieces first is what cut the top of the head flat. */
    const morph = (src, r, vertical, wantMax) => {
      const out = new Uint8Array(n);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          let v = wantMax ? 0 : 1;
          if (vertical) {
            const y0 = Math.max(0, y - r);
            const y1 = Math.min(h - 1, y + r);
            for (let yy = y0; yy <= y1; yy++) {
              const s = src[yy * w + x];
              if (wantMax ? s > v : s < v) v = s;
            }
          } else {
            const x0 = Math.max(0, x - r);
            const x1 = Math.min(w - 1, x + r);
            for (let xx = x0; xx <= x1; xx++) {
              const s = src[y * w + xx];
              if (wantMax ? s > v : s < v) v = s;
            }
          }
          out[y * w + x] = v;
        }
      }
      return out;
    };
    hard = morph(morph(hard, 5, true, true), 5, true, false);
    hard = morph(morph(hard, 3, false, true), 3, false, false);

    /* 2. drop only tiny specks (mask noise). Anything of real size - hair,
       a beard, a shoulder - stays, so nothing of the person is cut off. */
    {
      const seen2 = new Uint8Array(n);
      const st2 = new Int32Array(n);
      const comps = [];
      for (let i = 0; i < n; i++) {
        if (!hard[i] || seen2[i]) continue;
        let t2 = 0;
        let size = 0;
        st2[t2++] = i;
        seen2[i] = 1;
        while (t2) {
          const k = st2[--t2];
          size++;
          const kx = k % w;
          if (kx > 0 && hard[k - 1] && !seen2[k - 1]) { seen2[k - 1] = 1; st2[t2++] = k - 1; }
          if (kx < w - 1 && hard[k + 1] && !seen2[k + 1]) { seen2[k + 1] = 1; st2[t2++] = k + 1; }
          if (k >= w && hard[k - w] && !seen2[k - w]) { seen2[k - w] = 1; st2[t2++] = k - w; }
          if (k + w < n && hard[k + w] && !seen2[k + w]) { seen2[k + w] = 1; st2[t2++] = k + w; }
        }
        comps.push({ start: i, size });
      }
      const minKeep = Math.max(120, Math.round(n * 0.0005));
      for (const c of comps) {
        if (c.size >= minKeep) continue;
        let t3 = 0;
        st2[t3++] = c.start;
        hard[c.start] = 0;
        while (t3) {
          const k = st2[--t3];
          const kx = k % w;
          if (kx > 0 && hard[k - 1]) { hard[k - 1] = 0; st2[t3++] = k - 1; }
          if (kx < w - 1 && hard[k + 1]) { hard[k + 1] = 0; st2[t3++] = k + 1; }
          if (k >= w && hard[k - w]) { hard[k - w] = 0; st2[t3++] = k - w; }
          if (k + w < n && hard[k + w]) { hard[k + w] = 0; st2[t3++] = k + w; }
        }
      }
    }
    /* 2b. repair the missing mask rows. The upscaled mask comes back with whole
       rows blank in the hair and across the face, and those are the horizontal
       stripes. A row counts as missing when its solid share is far below the
       rows just above and below it; it is refilled from those rows, so only
       places the subject already covers get filled and the background outside
       the silhouette is left alone. */
    for (let pass = 0; pass < 3; pass++) {
      const rowCov = new Float64Array(h);
      for (let y = 0; y < h; y++) {
        let c = 0;
        for (let x = 0; x < w; x++) if (hard[y * w + x]) c++;
        rowCov[y] = c / w;
      }
      let changed = 0;
      for (let y = 0; y < h; y++) {
        const up = Math.max(y > 0 ? rowCov[y - 1] : 0, y > 1 ? rowCov[y - 2] : 0);
        const dn = Math.max(y < h - 1 ? rowCov[y + 1] : 0, y < h - 2 ? rowCov[y + 2] : 0);
        const near = Math.min(up, dn);
        if (near < 0.05 || rowCov[y] >= near * 0.6) continue;
        for (let x = 0; x < w; x++) {
          if (hard[y * w + x]) continue;
          if ((y > 0 && hard[(y - 1) * w + x]) || (y < h - 1 && hard[(y + 1) * w + x])) {
            hard[y * w + x] = 1;
            changed++;
          }
        }
      }
      if (!changed) break;
    }
    const stack = new Int32Array(n);

    /* 3. fill the holes that are inside the subject: a gap in the hair is a
       mask miss, not a real hole, so anything the background cannot reach from
       the border becomes solid */
    const outside = new Uint8Array(n);
    let top = 0;
    for (let x = 0; x < w; x++) {
      for (const k of [x, (h - 1) * w + x]) {
        if (!hard[k] && !outside[k]) { outside[k] = 1; stack[top++] = k; }
      }
    }
    for (let y = 0; y < h; y++) {
      for (const k of [y * w, y * w + w - 1]) {
        if (!hard[k] && !outside[k]) { outside[k] = 1; stack[top++] = k; }
      }
    }
    while (top) {
      const k = stack[--top];
      const kx = k % w;
      if (kx > 0 && !hard[k - 1] && !outside[k - 1]) { outside[k - 1] = 1; stack[top++] = k - 1; }
      if (kx < w - 1 && !hard[k + 1] && !outside[k + 1]) { outside[k + 1] = 1; stack[top++] = k + 1; }
      if (k >= w && !hard[k - w] && !outside[k - w]) { outside[k - w] = 1; stack[top++] = k - w; }
      if (k + w < n && !hard[k + w] && !outside[k + w]) { outside[k + w] = 1; stack[top++] = k + w; }
    }
    const solid = new Uint8Array(n);
    for (let i = 0; i < n; i++) solid[i] = hard[i] || !outside[i] ? 255 : 0;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const xm = x > 0 ? x - 1 : 0;
        const xp = x < w - 1 ? x + 1 : w - 1;
        const ym = y > 0 ? y - 1 : 0;
        const yp = y < h - 1 ? y + 1 : h - 1;
        const v = solid[y * w + xm] + 2 * solid[y * w + x] + solid[y * w + xp]
          + 2 * (solid[ym * w + xm] + 2 * solid[ym * w + x] + solid[ym * w + xp])
          + solid[yp * w + xm] + 2 * solid[yp * w + x] + solid[yp * w + xp];
        d[(y * w + x) * 4 + 3] = Math.round(v / 16);
      }
    }
    ctx.putImageData(id, 0, 0);
  }

  /* Remove the grey/background ring around a cutout.
     Old version just copied the colour of the nearest solid pixel, which fails
     on thin hair: there is no solid pixel nearby, so the background colour stays
     stuck to the strand and shows as a grey/white halo on a new background.
     Now the edge is unmixed properly: for every half-transparent pixel the
     photo colour C = a*F + (1-a)*B is solved for the foreground colour F, using
     local estimates of the foreground (B) and background colour around it. */
  function cleanHalo(canvas) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const n = w * h;
    const id = ctx.getImageData(0, 0, w, h);
    const d = id.data;

    const fgW = new Float32Array(n);
    const bgW = new Float32Array(n);
    for (let i = 0, j = 3; i < n; i++, j += 4) {
      const a = d[j];
      fgW[i] = a >= 250 ? 1 : 0;
      bgW[i] = a <= 5 ? 1 : 0;
    }

    const r = Math.max(3, Math.round(Math.min(w, h) / 300));
    const blur = (buf) => {
      const k = 2 * r + 1;
      const tmp = new Float32Array(n);
      for (let y = 0; y < h; y++) {
        const row = y * w;
        let sum = 0;
        for (let x = -r; x <= r; x++) sum += buf[row + Math.min(w - 1, Math.max(0, x))];
        for (let x = 0; x < w; x++) {
          tmp[row + x] = sum / k;
          sum += buf[row + Math.min(w - 1, x + r + 1)] - buf[row + Math.max(0, x - r)];
        }
      }
      for (let x = 0; x < w; x++) {
        let sum = 0;
        for (let y = -r; y <= r; y++) sum += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
        for (let y = 0; y < h; y++) {
          buf[y * w + x] = sum / k;
          sum += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
        }
      }
      return buf;
    };
    const numF = new Float32Array(n);
    const denF = new Float32Array(n);
    const numB = new Float32Array(n);
    const denB = new Float32Array(n);
    for (let c = 0; c < 3; c++) {
      for (let i = 0, j = c; i < n; i++, j += 4) {
        const v = d[j];
        numF[i] = v * fgW[i];
        denF[i] = fgW[i];
        numB[i] = v * bgW[i];
        denB[i] = bgW[i];
      }
      blur(numF); blur(denF); blur(numB); blur(denB);
      for (let i = 0, j = c; i < n; i++, j += 4) {
        const a = d[j - c + 3] / 255;
        if (a <= 0.02 || a >= 0.98) continue;
        const F = numF[i] / Math.max(denF[i], 1e-3);
        const B = numB[i] / Math.max(denB[i], 1e-3);
        const aa = a < 0.05 ? 0.05 : a;
        const v = (d[j] - (1 - aa) * B) / aa;
        const ref = F * 0.5 + v * 0.5; // stay near the local foreground colour
        d[j] = ref < 0 ? 0 : ref > 255 ? 255 : ref;
      }
    }
    /* smooth choke: same job as the old -16 px shift, but without the
       integer step that made the outline look cut with scissors */
    for (let i = 3; i < d.length; i += 4) {
      let a = d[i] / 255;
      a = a < 0.10 ? 0 : (a - 0.10) / 0.90;
      a = a > 1 ? 1 : a;
      a = a * a * (3 - 2 * a);
      d[i] = Math.round(a * 255);
    }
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
        cut = await serverMask(S.base, () => setStatus('#ie-status', t('bg.small.subject')));
      } catch (e) {
        where = 'device';
        setStatus('#ie-status', t('bg.fallback'));
        /* the on-device library is only downloaded now, when the server
           answer did not come */
        if (!window.imglyRemoveBackground && window.loadBgLib) {
          try { await window.loadBgLib(); } catch (e2) { /* message below */ }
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
      refineNative(cut);
      improveEdges(cut);
      cleanHalo(cut);
      if (S.pp.w) solidifyCutout(cut);
      if (location.search.indexOf('qa=1') >= 0) window.__ieCut = cut; // QA only: pull the full-resolution cutout
      /* if the mask kept almost nothing, the model missed the person -
         say so instead of handing back an empty photo */
      let solid = 0;
      let total = 0;
      {
        const cctx = cut.getContext('2d');
        const cd = cctx.getImageData(0, 0, cut.width, cut.height).data;
        for (let i = 3; i < cd.length; i += 16) {
          total++;
          if (cd[i] >= 128) solid++;
        }
      }
      if (total && solid / total < 0.03) {
        setStatus('#ie-status', t('bg.noperson'), 'warn');
        return;
      }
      const tooSmall = total && solid / total < 0.12;
      /* a black & white photo, or a mask that fell apart into pieces, gives a
         broken cutout - say so instead of handing one back quietly */
      let broken = false;
      {
        const bctx = S.base.getContext('2d');
        const bd = bctx.getImageData(0, 0, S.base.width, S.base.height).data;
        let gray = 0;
        let samp = 0;
        for (let i = 0; i < bd.length; i += 4 * 37) {
          const r = bd[i];
          const g = bd[i + 1];
          const b = bd[i + 2];
          samp++;
          if (Math.max(r, g, b) - Math.min(r, g, b) <= 10) gray++;
        }
        const isGray = samp > 0 && gray / samp > 0.9;
        if (isGray && total && solid / total < 0.35) broken = true;
        else if (total && solid / total >= 0.03) {
          const step = Math.max(4, Math.round(cut.width / 64));
          const gw = Math.floor(cut.width / step);
          const gh = Math.floor(cut.height / step);
          const cctx = cut.getContext('2d');
          const cd = cctx.getImageData(0, 0, cut.width, cut.height).data;
          const grid = new Uint8Array(gw * gh);
          let on = 0;
          for (let y = 0; y < gh; y++) {
            for (let x = 0; x < gw; x++) {
              if (cd[((y * step) * cut.width + x * step) * 4 + 3] >= 128) {
                grid[y * gw + x] = 1;
                on++;
              }
            }
          }
          if (on) {
            const seen = new Uint8Array(gw * gh);
            let best = 0;
            const stack = [];
            for (let i = 0; i < grid.length; i++) {
              if (!grid[i] || seen[i]) continue;
              let n = 0;
              stack.push(i);
              seen[i] = 1;
              while (stack.length) {
                const k = stack.pop();
                n++;
                const kx = k % gw;
                const ky = (k - kx) / gw;
                if (kx > 0 && grid[k - 1] && !seen[k - 1]) { seen[k - 1] = 1; stack.push(k - 1); }
                if (kx < gw - 1 && grid[k + 1] && !seen[k + 1]) { seen[k + 1] = 1; stack.push(k + 1); }
                if (ky > 0 && grid[k - gw] && !seen[k - gw]) { seen[k - gw] = 1; stack.push(k - gw); }
                if (ky < gh - 1 && grid[k + gw] && !seen[k + gw]) { seen[k + gw] = 1; stack.push(k + gw); }
              }
              if (n > best) best = n;
            }
            if (best / on < 0.8) broken = true;
          }
        }
      }
      /* the crop can only use what the photo has: if the subject reaches the
         very top of the crop, the top of the head was already cut off in the
         photo itself, so say that instead of handing back a flat head */
      let headCut = false;
      {
        const cctx = cut.getContext('2d');
        const band = Math.max(2, Math.round(cut.height * 0.02));
        const bd = cctx.getImageData(0, 0, cut.width, band).data;
        let opaque = 0;
        for (let i = 3; i < bd.length; i += 4) if (bd[i] >= 128) opaque++;
        headCut = opaque > cut.width * band * 0.03;
      }
      pushUndo();
      S.cut = cut;
      S.brush.initial = copyCanvas(cut);
      S.brush.strokes = [];
      S.brush.live = null;
      const touch = $('#ie-touch');
      if (touch) touch.style.display = 'block';
      S.modesShown = true;
      const modes = $('#ie-modes');
      if (modes) modes.style.display = 'flex';
      if (!S.brush.mode) setBrushMode('erase');
      setMode('brush');
      if (S.bg.mode === 'none') S.bg.mode = 'none';
      render();
      const ms = ((performance.now() - t0) / 1000).toFixed(1);
      /* a crop smaller than the print size will be upscaled and look soft */
      const lowRes = S.pp.w && (S.base.width < S.pp.w || S.base.height < S.pp.h);
      const msg = tooSmall
        ? t('bg.toosmall')
        : broken
          ? t('bg.broken')
          : lowRes
          ? t('bg.lowres', { w: S.base.width, h: S.base.height })
          : headCut
            ? t('bg.headcut')
            : where === 'server'
              ? t('bg.done.server', { ms })
              : t('bg.done');
      setStatus('#ie-status', msg, tooSmall || headCut || lowRes || broken ? 'warn' : 'ok');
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
    const cv = finishedCanvas(fmt === 'image/jpeg');
    const outFmt = fmt;
    let sizeNote = '';
    const blob = await canvasToBlob(cv, outFmt, 0.92);
    const ext = outFmt === 'image/png' ? 'png' : outFmt === 'image/webp' ? 'webp' : 'jpg';
    const name = baseName(S.file.name) + '-edited.' + ext;
    addResult('#ie-results', {
      name,
      detail: cv.width + ' × ' + cv.height + ' · ' + fmtBytes(blob.size),
      blob,
      filename: name,
      preview: URL.createObjectURL(blob),
    });
    setStatus('#ie-status', t('ie.saved') + (sizeNote ? ' ' + sizeNote : ''), 'ok');
  }
})();
