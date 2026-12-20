'use strict';
/* PDF editor: text, highlight, pen, box, whiteout, image stamp, page delete */

const ED = {
  bytes: null,
  doc: null,
  pages: [],
  tool: 'text',
  color: '#e11d48',
  size: 4,
  stamp: null, // {bytes, type}
  history: [],
  selected: 0,
};

function edCurrentPage() {
  return ED.pages[ED.selected] || ED.pages[0];
}

function edScaleOf(page) {
  return page.viewport.scale;
}

/* ---------- load ---------- */
async function edLoad(file) {
  setStatus('#ed-status', 'PDF khul raha hai...');
  ED.bytes = await readAsArrayBuffer(file);
  ED.doc = await pdfjsDoc(ED.bytes);
  ED.pages = [];
  ED.history = [];
  ED.selected = 0;
  const host = $('#ed-pages');
  host.innerHTML = '';
  const hostW = Math.max(280, Math.min(host.clientWidth || 820, 900));
  for (let i = 1; i <= ED.doc.numPages; i++) {
    const page = await ED.doc.getPage(i);
    const base = page.getViewport({ scale: 1 });
    const scale = Math.min(2, hostW / base.width);
    const vp = page.getViewport({ scale });
    const wrap = document.createElement('div');
    wrap.className = 'page';
    const pnum = document.createElement('div');
    pnum.className = 'pnum';
    pnum.textContent = 'Page ' + i;
    const baseCanvas = document.createElement('canvas');
    baseCanvas.width = Math.max(1, Math.floor(vp.width));
    baseCanvas.height = Math.max(1, Math.floor(vp.height));
    const ctx = baseCanvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, baseCanvas.width, baseCanvas.height);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    const overlay = document.createElement('canvas');
    overlay.className = 'overlay';
    overlay.width = baseCanvas.width;
    overlay.height = baseCanvas.height;
    wrap.appendChild(baseCanvas);
    wrap.appendChild(overlay);
    wrap.appendChild(pnum);
    host.appendChild(wrap);
    const rec = { num: i, viewport: vp, annots: [], wrap, overlay, deleted: false };
    ED.pages.push(rec);
    edBindPointer(rec);
    edDrawOverlay(rec);
    setBar('#ed-bar', Math.round((i / ED.doc.numPages) * 100));
  }
  $('#ed-toolbar').style.display = 'flex';
  $('#ed-style').style.display = 'flex';
  $('#ed-export').style.display = 'inline-block';
  setStatus('#ed-status', ED.doc.numPages + ' page khul gaye. Ab tool chuno aur PDF par kaam karo.', 'ok');
  setBar('#ed-bar', 0);
}

/* ---------- overlay drawing ---------- */
function edDrawOverlay(rec) {
  const ctx = rec.overlay.getContext('2d');
  ctx.clearRect(0, 0, rec.overlay.width, rec.overlay.height);
  const vp = rec.viewport;
  rec.annots.forEach((a) => {
    ctx.save();
    if (a.type === 'highlight') {
      const p1 = vp.convertToViewportPoint(a.x, a.y + a.h);
      const p2 = vp.convertToViewportPoint(a.x + a.w, a.y);
      ctx.fillStyle = 'rgba(250,204,21,0.4)';
      ctx.fillRect(Math.min(p1[0], p2[0]), Math.min(p1[1], p2[1]), Math.abs(p2[0] - p1[0]), Math.abs(p2[1] - p1[1]));
    } else if (a.type === 'white') {
      const p1 = vp.convertToViewportPoint(a.x, a.y + a.h);
      const p2 = vp.convertToViewportPoint(a.x + a.w, a.y);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.min(p1[0], p2[0]), Math.min(p1[1], p2[1]), Math.abs(p2[0] - p1[0]), Math.abs(p2[1] - p1[1]));
    } else if (a.type === 'box') {
      const p1 = vp.convertToViewportPoint(a.x, a.y + a.h);
      const p2 = vp.convertToViewportPoint(a.x + a.w, a.y);
      ctx.strokeStyle = a.color;
      ctx.lineWidth = Math.max(1, a.size * vp.scale);
      ctx.strokeRect(Math.min(p1[0], p2[0]), Math.min(p1[1], p2[1]), Math.abs(p2[0] - p1[0]), Math.abs(p2[1] - p1[1]));
    } else if (a.type === 'draw') {
      ctx.strokeStyle = a.color;
      ctx.lineWidth = Math.max(1, a.size * vp.scale);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      a.points.forEach((pt, i) => {
        const p = vp.convertToViewportPoint(pt[0], pt[1]);
        if (i === 0) ctx.moveTo(p[0], p[1]);
        else ctx.lineTo(p[0], p[1]);
      });
      ctx.stroke();
    } else if (a.type === 'text') {
      const p = vp.convertToViewportPoint(a.x, a.y);
      ctx.fillStyle = a.color;
      ctx.textBaseline = 'top';
      ctx.font = (a.size * vp.scale).toFixed(1) + 'px system-ui, "Noto Sans Devanagari", sans-serif';
      a.text.split('\n').forEach((line, i) => {
        ctx.fillText(line, p[0], p[1] + i * a.size * vp.scale * 1.25);
      });
    } else if (a.type === 'image') {
      const p = vp.convertToViewportPoint(a.x, a.y + a.h);
      if (a.img) ctx.drawImage(a.img, p[0], p[1], a.w * vp.scale, a.h * vp.scale);
    }
    ctx.restore();
  });
  if (rec._preview) {
    const pv = rec._preview;
    ctx.save();
    if (pv.kind === 'rect') {
      ctx.strokeStyle = pv.color;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(Math.min(pv.x0, pv.x1), Math.min(pv.y0, pv.y1), Math.abs(pv.x1 - pv.x0), Math.abs(pv.y1 - pv.y0));
    } else if (pv.kind === 'draw') {
      ctx.strokeStyle = pv.color;
      ctx.lineWidth = Math.max(1, ED.size);
      ctx.lineCap = 'round';
      ctx.beginPath();
      pv.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.stroke();
    }
    ctx.restore();
  }
}

/* ---------- pointer handling ---------- */
function edCanvasPoint(rec, ev) {
  const r = rec.overlay.getBoundingClientRect();
  const x = ((ev.clientX - r.left) / r.width) * rec.overlay.width;
  const y = ((ev.clientY - r.top) / r.height) * rec.overlay.height;
  return [x, y];
}

function edBindPointer(rec) {
  const ov = rec.overlay;
  let dragging = false;
  let start = null;

  ov.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    ED.selected = ED.pages.indexOf(rec);
    const [cx, cy] = edCanvasPoint(rec, ev);
    if (ED.tool === 'text') {
      edShowTextInput(rec, cx, cy);
      return;
    }
    if (ED.tool === 'image') {
      if (!ED.stamp) {
        setStatus('#ed-status', 'Pehle toolbar me "Image chuno" se image/signature select karo.', 'warn');
        $('#ed-img').focus();
        return;
      }
      const p = rec.viewport.convertToPdfPoint(cx, cy);
      const wPts = 150 / rec.viewport.scale;
      const ratio = ED.stamp.img.height / ED.stamp.img.width;
      const a = {
        type: 'image',
        x: p[0],
        y: p[1] - wPts * ratio,
        w: wPts,
        h: wPts * ratio,
        img: ED.stamp.img,
        bytes: ED.stamp.bytes,
        mime: ED.stamp.type,
      };
      rec.annots.push(a);
      ED.history.push({ page: ED.pages.indexOf(rec) });
      edDrawOverlay(rec);
      return;
    }
    dragging = true;
    start = [cx, cy];
    ov.setPointerCapture(ev.pointerId);
    if (ED.tool === 'draw') {
      const p = rec.viewport.convertToPdfPoint(cx, cy);
      rec._drawPts = [[p[0], p[1]]];
      rec._preview = { kind: 'draw', color: ED.color, pts: [[cx, cy]] };
    } else {
      rec._preview = { kind: 'rect', color: ED.color, x0: cx, y0: cy, x1: cx, y1: cy };
    }
    edDrawOverlay(rec);
  });

  ov.addEventListener('pointermove', (ev) => {
    if (!dragging) return;
    const [cx, cy] = edCanvasPoint(rec, ev);
    if (ED.tool === 'draw') {
      const p = rec.viewport.convertToPdfPoint(cx, cy);
      rec._drawPts.push([p[0], p[1]]);
      rec._preview.pts.push([cx, cy]);
    } else {
      rec._preview.x1 = cx;
      rec._preview.y1 = cy;
    }
    edDrawOverlay(rec);
  });

  const finish = () => {
    if (!dragging) return;
    dragging = false;
    if (ED.tool === 'draw') {
      const pts = rec._drawPts || [];
      rec._drawPts = null;
      rec._preview = null;
      if (pts.length > 1) {
        rec.annots.push({ type: 'draw', points: pts, color: ED.color, size: ED.size });
        ED.history.push({ page: ED.pages.indexOf(rec) });
      }
      edDrawOverlay(rec);
      return;
    }
    const pv = rec._preview;
    rec._preview = null;
    if (!pv) return edDrawOverlay(rec);
    const x0 = Math.min(pv.x0, pv.x1);
    const x1 = Math.max(pv.x0, pv.x1);
    const y0 = Math.min(pv.y0, pv.y1);
    const y1 = Math.max(pv.y0, pv.y1);
    if (x1 - x0 < 4 || y1 - y0 < 4) return edDrawOverlay(rec);
    const pa = rec.viewport.convertToPdfPoint(x0, y1); // bottom-left
    const pb = rec.viewport.convertToPdfPoint(x1, y0); // top-right
    const rect = {
      type: ED.tool === 'highlight' ? 'highlight' : ED.tool === 'white' ? 'white' : 'box',
      x: Math.min(pa[0], pb[0]),
      y: Math.min(pa[1], pb[1]),
      w: Math.abs(pb[0] - pa[0]),
      h: Math.abs(pb[1] - pa[1]),
      color: ED.color,
      size: ED.size,
    };
    rec.annots.push(rect);
    ED.history.push({ page: ED.pages.indexOf(rec) });
    edDrawOverlay(rec);
  };
  ov.addEventListener('pointerup', finish);
  ov.addEventListener('pointercancel', finish);
  ov.addEventListener('pointerleave', (ev) => {
    if (dragging && ev.buttons === 0) finish();
  });
}

function edShowTextInput(rec, cx, cy) {
  const old = rec.wrap.querySelector('.text-input');
  if (old) old.remove();
  const input = document.createElement('textarea');
  input.className = 'text-input';
  input.rows = 1;
  input.style.left = cx / (rec.overlay.width / rec.wrap.clientWidth) + 'px';
  input.style.top = cy / (rec.overlay.height / rec.wrap.clientHeight) + 'px';
  input.style.width = Math.max(140, rec.wrap.clientWidth * 0.4) + 'px';
  rec.wrap.appendChild(input);
  input.focus();
  let done = false;
  const commit = () => {
    if (done) return;
    done = true;
    const text = input.value;
    if (input.parentNode) input.remove();
    if (!text.trim()) return;
    const p = rec.viewport.convertToPdfPoint(cx, cy);
    rec.annots.push({ type: 'text', x: p[0], y: p[1], size: ED.size * 3.5, color: ED.color, text });
    ED.history.push({ page: ED.pages.indexOf(rec) });
    edDrawOverlay(rec);
    setStatus('#ed-status', 'Text lag gaya. Aur likhne ke liye page par click karo.', 'ok');
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      commit();
    } else if (e.key === 'Escape') {
      input.remove();
    }
  });
  input.addEventListener('blur', commit);
}

/* ---------- export ---------- */
function edIsAscii(s) {
  return /^[\x09\x0A\x0D\x20-\x7E]*$/.test(s);
}

async function edExport() {
  if (!ED.bytes) return setStatus('#ed-status', 'Pehle PDF chuno.', 'warn');
  const btn = $('#ed-export');
  btn.disabled = true;
  setStatus('#ed-status', 'Naya PDF ban raha hai...');
  setBar('#ed-bar', 20);
  try {
    const doc = await PDFLib.PDFDocument.load(ED.bytes, { ignoreEncryption: true });
    const pages = doc.getPages();
    const helv = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
    const hex = (c) => PDFLib.rgb(
      parseInt(c.slice(1, 3), 16) / 255,
      parseInt(c.slice(3, 5), 16) / 255,
      parseInt(c.slice(5, 7), 16) / 255
    );
    let count = 0;
    for (let i = 0; i < ED.pages.length && i < pages.length; i++) {
      const rec = ED.pages[i];
      if (rec.deleted) continue;
      const page = pages[i];
      const pageH = page.getHeight();
      const rot = ((page.getRotation().angle % 360) + 360) % 360;
      for (const a of rec.annots) {
        count++;
        if (a.type === 'highlight' || a.type === 'white' || a.type === 'box') {
          const opts = { x: a.x, y: a.y, width: a.w, height: a.h };
          if (a.type === 'box') {
            page.drawRectangle({ ...opts, borderColor: hex(a.color), borderWidth: Math.max(0.5, a.size * 0.7), opacity: 0 });
          } else {
            page.drawRectangle({ ...opts, color: a.type === 'white' ? PDFLib.rgb(1, 1, 1) : hex('#facc15'), opacity: a.type === 'white' ? 1 : 0.4 });
          }
        } else if (a.type === 'draw') {
          for (let k = 1; k < a.points.length; k++) {
            page.drawLine({
              start: { x: a.points[k - 1][0], y: a.points[k - 1][1] },
              end: { x: a.points[k][0], y: a.points[k][1] },
              thickness: Math.max(0.5, a.size * 0.75),
              color: hex(a.color),
            });
          }
        } else if (a.type === 'text') {
          if (edIsAscii(a.text)) {
            const lines = a.text.split('\n');
            lines.forEach((line, li) => {
              if (!line) return;
              page.drawText(line, {
                x: a.x,
                y: a.y - a.size * 0.82 - li * a.size * 1.25,
                size: a.size,
                font: helv,
                color: hex(a.color),
                rotate: PDFLib.degrees(rot),
              });
            });
          } else {
            const px = 4;
            const fs = Math.max(10, a.size * px);
            const c = document.createElement('canvas');
            const ctx0 = c.getContext('2d');
            ctx0.font = fs + 'px system-ui, "Noto Sans Devanagari", sans-serif';
            const lines = a.text.split('\n');
            const wMax = Math.max.apply(null, lines.map((l) => ctx0.measureText(l).width));
            c.width = Math.ceil(wMax + 8);
            c.height = Math.ceil(lines.length * fs * 1.25 + 6);
            const ctx = c.getContext('2d');
            ctx.font = fs + 'px system-ui, "Noto Sans Devanagari", sans-serif';
            ctx.fillStyle = a.color;
            ctx.textBaseline = 'top';
            lines.forEach((l, i) => ctx.fillText(l, 2, 2 + i * fs * 1.25));
            const png = await canvasToBlob(c, 'image/png');
            const img = await doc.embedPng(new Uint8Array(await png.arrayBuffer()));
            const wPt = c.width / px;
            const hPt = c.height / px;
            page.drawImage(img, { x: a.x, y: a.y - hPt, width: wPt, height: hPt });
          }
        } else if (a.type === 'image') {
          const bytes = new Uint8Array(a.bytes);
          const img = /png/i.test(a.mime) ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
          page.drawImage(img, { x: a.x, y: a.y, width: a.w, height: a.h });
        }
      }
      setBar('#ed-bar', 20 + Math.round(((i + 1) / ED.pages.length) * 60));
    }
    for (let i = ED.pages.length - 1; i >= 0; i--) {
      if (ED.pages[i].deleted && i < pages.length) doc.removePage(i);
    }
    const out = await doc.save();
    setBar('#ed-bar', 100);
    const blob = new Blob([out], { type: 'application/pdf' });
    setStatus('#ed-status', 'Ho gaya. ' + count + ' cheezein PDF me lag gayi.', 'ok');
    addResult('#ed-results', {
      name: 'edited.pdf',
      detail: 'PDF',
      blob,
      filename: 'edited.pdf',
    });
  } catch (e) {
    setStatus('#ed-status', 'Nahi bana: ' + errText(e), 'err');
  } finally {
    btn.disabled = false;
  }
}

/* ---------- wiring ---------- */
document.addEventListener('DOMContentLoaded', () => {
  const file = $('#ed-file');
  if (file)
    file.addEventListener('change', async () => {
      if (!file.files[0]) return;
      clearResults('#ed-results');
      try {
        await edLoad(file.files[0]);
      } catch (e) {
        setStatus('#ed-status', 'PDF khul nahi paya: ' + errText(e), 'err');
      }
    });

  $$('#ed-toolbar .tbtn[data-etool]').forEach((b) =>
    b.addEventListener('click', () => {
      ED.tool = b.dataset.etool;
      $$('#ed-toolbar .tbtn[data-etool]').forEach((x) => x.classList.toggle('active', x === b));
      $('#ed-img-wrap').style.display = ED.tool === 'image' ? 'flex' : 'none';
    })
  );

  const undo = $('#ed-undo');
  if (undo)
    undo.addEventListener('click', () => {
      const last = ED.history.pop();
      if (!last) return setStatus('#ed-status', 'Undo ke liye kuch nahi hai.', 'warn');
      const rec = ED.pages[last.page];
      rec.annots.pop();
      edDrawOverlay(rec);
      setStatus('#ed-status', 'Last cheez hata di.');
    });

  const color = $('#ed-color');
  if (color) color.addEventListener('input', () => (ED.color = color.value));
  const size = $('#ed-size');
  if (size)
    size.addEventListener('input', () => {
      ED.size = parseInt(size.value, 10);
      $('#ed-size-val').textContent = size.value;
    });

  const imgIn = $('#ed-img');
  if (imgIn)
    imgIn.addEventListener('change', async () => {
      const f = imgIn.files[0];
      if (!f) return;
      const bytes = await readAsArrayBuffer(f);
      const url = URL.createObjectURL(f);
      const img = await loadImage(url);
      ED.stamp = { bytes, type: f.type, img };
      setStatus('#ed-status', 'Image ready. Ab page par click karo jahan lagani hai.', 'ok');
    });

  const del = $('#ed-delpage');
  if (del)
    del.addEventListener('click', () => {
      const rec = edCurrentPage();
      if (!rec) return;
      if (ED.pages.filter((p) => !p.deleted).length <= 1) return setStatus('#ed-status', 'Kam se kam ek page rehna chahiye.', 'warn');
      rec.deleted = !rec.deleted;
      rec.wrap.classList.toggle('gone', rec.deleted);
      setStatus('#ed-status', rec.deleted ? 'Page ' + rec.num + ' hata diya (download me nahi aayega).' : 'Page ' + rec.num + ' wapas aa gaya.', 'ok');
    });

  const exp = $('#ed-export');
  if (exp) exp.addEventListener('click', edExport);
});
