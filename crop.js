'use strict';
/* Crop: drag a box on the image, keep the selection */

(function () {
  const S = { img: null, file: null, rect: null, ratio: 0, drag: null, scale: 1, dispW: 0, dispH: 0 };

  document.addEventListener('DOMContentLoaded', () => {
    const inp = $('#cr-file');
    if (inp) inp.addEventListener('change', load);
    $$('#cr-ratios .chip').forEach((b) =>
      b.addEventListener('click', () => {
        $$('#cr-ratios .chip').forEach((x) => x.classList.toggle('active', x === b));
        S.ratio = b.dataset.ratio === 'free' ? 0 : parseFloat(b.dataset.ratio);
        if (S.ratio && S.rect) applyRatio();
        draw();
      })
    );
    const cv = $('#cr-canvas');
    if (cv) {
      cv.addEventListener('pointerdown', down);
      cv.addEventListener('pointermove', move);
      cv.addEventListener('pointerup', up);
      cv.addEventListener('pointercancel', up);
    }
    const ap = $('#cr-apply');
    if (ap) ap.addEventListener('click', apply);
  });

  async function load() {
    S.file = $('#cr-file').files[0];
    if (!S.file) return;
    clearResults('#cr-results');
    try {
      S.img = await loadImage(URL.createObjectURL(S.file));
      S.ratio = 0;
      $$('#cr-ratios .chip').forEach((x) => x.classList.toggle('active', x.dataset.ratio === 'free'));
      const cv = $('#cr-canvas');
      const maxW = Math.min(760, cv.parentElement.clientWidth || 700);
      const maxH = Math.max(240, Math.min(520, Math.round(window.innerHeight * 0.55)));
      S.scale = Math.min(maxW / S.img.naturalWidth, maxH / S.img.naturalHeight, 1);
      S.dispW = Math.round(S.img.naturalWidth * S.scale);
      S.dispH = Math.round(S.img.naturalHeight * S.scale);
      cv.width = S.dispW;
      cv.height = S.dispH;
      cv.style.width = S.dispW + 'px';
      cv.style.height = S.dispH + 'px';
      S.rect = { x: 0, y: 0, w: S.img.naturalWidth, h: S.img.naturalHeight };
      $('#cr-tools').style.display = 'flex';
      $('#cr-stage').style.display = 'block';
      $('#cr-out-row').style.display = 'flex';
      $('#cr-apply').style.display = 'inline-block';
      setStatus('#cr-status', '');
      draw();
    } catch (e) {
      setStatus('#cr-status', errText(e), 'err');
    }
  }

  function applyRatio() {
    const r = S.rect;
    const cx = r.x + r.w / 2;
    let w = r.w;
    let h = Math.round(w / S.ratio);
    if (h > S.img.naturalHeight) {
      h = S.img.naturalHeight;
      w = Math.round(h * S.ratio);
    }
    S.rect = { x: Math.round(cx - w / 2), y: r.y, w, h };
    clamp();
  }

  function clamp() {
    const r = S.rect;
    r.w = Math.max(16, Math.min(r.w, S.img.naturalWidth));
    r.h = Math.max(16, Math.min(r.h, S.img.naturalHeight));
    r.x = Math.max(0, Math.min(r.x, S.img.naturalWidth - r.w));
    r.y = Math.max(0, Math.min(r.y, S.img.naturalHeight - r.h));
  }

  function draw() {
    const cv = $('#cr-canvas');
    if (!cv || !S.img) return;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.drawImage(S.img, 0, 0, S.dispW, S.dispH);
    const r = S.rect;
    const x = r.x * S.scale;
    const y = r.y * S.scale;
    const w = r.w * S.scale;
    const h = r.h * S.scale;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.rect(0, 0, cv.width, cv.height);
    ctx.rect(x, y, w, h);
    ctx.fill('evenodd');
    ctx.restore();
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#2563eb';
    const hs = 5;
    [
      [x, y],
      [x + w, y],
      [x, y + h],
      [x + w, y + h],
    ].forEach(([px, py]) => {
      ctx.beginPath();
      ctx.rect(px - hs, py - hs, hs * 2, hs * 2);
      ctx.fill();
      ctx.stroke();
    });
    const hint = $('#cr-size');
    if (hint) hint.textContent = Math.round(r.w) + ' × ' + Math.round(r.h) + ' px';
  }

  function pos(e) {
    const cv = $('#cr-canvas');
    const b = cv.getBoundingClientRect();
    return { x: ((e.clientX - b.left) / b.width) * S.img.naturalWidth, y: ((e.clientY - b.top) / b.height) * S.img.naturalHeight };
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
    if (!S.img) return;
    const p = pos(e);
    const h = hit(p);
    if (!h) return;
    e.preventDefault();
    $('#cr-canvas').setPointerCapture(e.pointerId);
    S.drag = { kind: h, start: p, rect: Object.assign({}, S.rect) };
  }

  function move(e) {
    if (!S.img) return;
    const p = pos(e);
    if (!S.drag) {
      const h = hit(p);
      $('#cr-canvas').style.cursor = h === 'move' ? 'move' : h ? h + '-resize' : 'crosshair';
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
    draw();
  }

  function up(e) {
    S.drag = null;
  }

  async function apply() {
    if (!S.img) return;
    const fmt = $('#cr-format').value;
    const r = S.rect;
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(r.w));
    cv.height = Math.max(1, Math.round(r.h));
    const ctx = cv.getContext('2d');
    if (fmt === 'image/jpeg') {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, cv.width, cv.height);
    }
    ctx.drawImage(S.img, Math.round(r.x), Math.round(r.y), cv.width, cv.height, 0, 0, cv.width, cv.height);
    const blob = await canvasToBlob(cv, fmt, 0.92);
    const ext = fmt === 'image/png' ? 'png' : fmt === 'image/webp' ? 'webp' : 'jpg';
    const name = baseName(S.file.name) + '-cropped.' + ext;
    addResult('#cr-results', {
      name,
      detail: cv.width + ' × ' + cv.height + ' · ' + fmtBytes(blob.size),
      blob,
      filename: name,
      preview: URL.createObjectURL(blob),
    });
    setStatus('#cr-status', t('cr.done'), 'ok');
  }
})();
