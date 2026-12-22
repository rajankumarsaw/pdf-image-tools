'use strict';
/* Shared helpers + tab switching. Loaded first. */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
window.__results = [];
window.__blobs = [];

function fmtBytes(n) {
  if (n === null || n === undefined) return '-';
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
  return (n / 1024 / 1024).toFixed(2) + ' MB';
}

function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

function setStatus(sel, msg, kind) {
  const el = typeof sel === 'string' ? $(sel) : sel;
  if (!el) return;
  el.textContent = msg || '';
  el.className = 'status' + (kind ? ' ' + kind : '');
}

function setBar(sel, pct) {
  const el = typeof sel === 'string' ? $(sel) : sel;
  if (!el) return;
  el.style.width = Math.max(0, Math.min(100, pct)) + '%';
}

function addResult(containerSel, opts) {
  const container = typeof containerSel === 'string' ? $(containerSel) : containerSel;
  const { name, detail, blob, filename, preview } = opts;
  window.__results.push({ name: name || filename, size: blob.size, type: blob.type, filename });
  window.__blobs.push(blob);
  const row = document.createElement('div');
  row.className = 'result';
  if (preview) {
    const img = document.createElement('img');
    img.className = 'thumb';
    img.src = preview;
    img.alt = '';
    row.appendChild(img);
  }
  const meta = document.createElement('div');
  meta.className = 'meta';
  const n = document.createElement('div');
  n.className = 'name';
  n.textContent = name || filename;
  const s = document.createElement('div');
  s.className = 'sub';
  s.textContent = detail && detail.indexOf('→') !== -1 ? detail : (detail ? detail + ' · ' : '') + fmtBytes(blob.size);
  meta.appendChild(n);
  meta.appendChild(s);
  row.appendChild(meta);
  const btn = document.createElement('button');
  btn.className = 'btn';
  btn.textContent = t('common.download');
  btn.addEventListener('click', () => download(blob, filename));
  row.appendChild(btn);
  container.appendChild(row);
  return row;
}

function clearResults(containerSel) {
  const c = typeof containerSel === 'string' ? $(containerSel) : containerSel;
  if (c) c.innerHTML = '';
}

function baseName(name) {
  return (name || 'file').replace(/\.[^.]+$/, '') || 'file';
}

function readAsArrayBuffer(file) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(new Uint8Array(fr.result));
    fr.onerror = () => rej(fr.error);
    fr.readAsArrayBuffer(file);
  });
}

function readAsDataURL(file) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(fr.result);
    fr.onerror = () => rej(fr.error);
    fr.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error(t('err.image')));
    img.src = src;
  });
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((res) => canvas.toBlob(res, type, quality));
}

/* Parse "1-3,5" into [1,2,3,5]; empty -> all pages; text with no page in range -> null */
function parsePages(text, total) {
  const all = Array.from({ length: total }, (_, i) => i + 1);
  if (!text || !text.trim()) return all;
  const out = new Set();
  text.split(',').forEach((part) => {
    const p = part.trim();
    if (!p) return;
    const m = p.match(/^(\d+)\s*-\s*(\d+)$/);
    if (m) {
      const a = parseInt(m[1], 10);
      const b = parseInt(m[2], 10);
      for (let i = Math.min(a, b); i <= Math.max(a, b); i++) if (i >= 1 && i <= total) out.add(i);
    } else if (/^\d+$/.test(p)) {
      const n = parseInt(p, 10);
      if (n >= 1 && n <= total) out.add(n);
    }
  });
  return out.size ? Array.from(out).sort((a, b) => a - b) : null;
}

/* pdf.js is 313 KB and only the PDF tools need it, so it is loaded the first
   time a PDF is opened instead of on every page load. */
const _libPromises = {};
function loadScriptOnce(src) {
  if (!_libPromises[src]) {
    _libPromises[src] = new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = src;
      el.onload = () => resolve();
      el.onerror = () => {
        delete _libPromises[src];
        reject(new Error('Could not load ' + src));
      };
      document.head.appendChild(el);
    });
  }
  return _libPromises[src];
}

async function ensurePdfJs() {
  if (!window.pdfjsLib) {
    await loadScriptOnce('vendor/pdf.min.js');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
  }
  return window.pdfjsLib;
}

async function pdfjsDoc(bytes) {
  await ensurePdfJs();
  return window.pdfjsLib.getDocument({ data: bytes.slice(0) }).promise;
}

/* pdf-lib is the biggest library on the site and only the PDF and photo views
   use it, so it loads when one of those views opens (and again, safely, right
   before a tool needs it). */
async function ensurePdfLib() {
  if (!window.PDFLib) await loadScriptOnce('vendor/pdf-lib.min.js');
  return window.PDFLib;
}

function errText(e) {
  const m = (e && (e.message || e.toString())) || t('err.generic');
  if (/password/i.test(m)) return t('err.password');
  if (/Invalid PDF|not a PDF/i.test(m)) return t('err.invalid');
  return m;
}

/* Tabs */
function showView(name) {
  $$('.view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + name));
  if (name === 'pdf' || name === 'image') ensurePdfLib().catch(() => {});
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.addEventListener('DOMContentLoaded', () => {
  $$('.home-card').forEach((c) => c.addEventListener('click', () => showView(c.dataset.view)));
  $$('[data-home]').forEach((b) => b.addEventListener('click', () => showView('home')));
  $$('.tabs').forEach((nav) => {
    nav.addEventListener('click', (e) => {
      const btn = e.target.closest('.tab');
      if (!btn) return;
      $$('.tab', nav).forEach((b) => b.classList.toggle('active', b === btn));
      const view = nav.closest('.view');
      $$('.tool', view).forEach((s) => s.classList.toggle('active', s.id === 'tool-' + btn.dataset.tool));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
  $$('.subtabs .stab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const parent = btn.closest('#tool-convert');
      $$('.subtabs .stab', parent).forEach((b) => b.classList.toggle('active', b === btn));
      $$('.card.sub', parent).forEach((c) => c.classList.toggle('active', c.id === 'sub-' + btn.dataset.sub));
    });
  });
});
