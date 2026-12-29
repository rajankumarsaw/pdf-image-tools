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
  /* when the message came straight from t(key, vars), keep the key so a
     language switch can translate the line again instead of leaving the old
     language on screen */
  const last = window.__lastT;
  if (last && msg && msg === last.out && last.key) {
    el.setAttribute('data-st-key', last.key);
    el.setAttribute('data-st-kind', kind || '');
    if (last.vars) el.setAttribute('data-st-vars', JSON.stringify(last.vars));
    else el.removeAttribute('data-st-vars');
  } else {
    el.removeAttribute('data-st-key');
    el.removeAttribute('data-st-kind');
    el.removeAttribute('data-st-vars');
  }
  el.textContent = msg || '';
  el.className = 'status' + (kind ? ' ' + kind : '');
}

/* re-translate any status line that was set from a translation key */
document.addEventListener('langchange', function () {
  document.querySelectorAll('[data-st-key]').forEach(function (el) {
    const key = el.getAttribute('data-st-key');
    let vars;
    try { vars = el.getAttribute('data-st-vars') ? JSON.parse(el.getAttribute('data-st-vars')) : undefined; } catch (e) { vars = undefined; }
    const kind = el.getAttribute('data-st-kind') || '';
    el.textContent = t(key, vars) || '';
    el.className = 'status' + (kind ? ' ' + kind : '');
  });
});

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

/* JSZip is only needed when a ZIP or a Word file is made, so it is fetched at
   that moment instead of on every page load. */
async function ensureJsZip() {
  if (!window.JSZip) await loadScriptOnce('vendor/jszip.min.js');
  return window.JSZip;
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

/* A tab strip and the chips only show their state with a class, so a screen
   reader hears the same thing for every item. These helpers mirror the picked
   item into ARIA and let the two tab strips take arrow keys. */
function setupTabs(container, itemSel, panelFor) {
  const items = $$(itemSel, container);
  if (!items.length) return null;
  container.setAttribute('role', 'tablist');
  items.forEach((b) => {
    const key = b.dataset.tool || b.dataset.sub;
    if (!b.id) b.id = 'tab-' + key;
    b.setAttribute('role', 'tab');
    const panel = panelFor(key);
    if (panel) {
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', b.id);
      b.setAttribute('aria-controls', panel.id);
    }
  });
  const sync = () =>
    items.forEach((b) => {
      const on = b.classList.contains('active');
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.setAttribute('tabindex', on ? '0' : '-1');
    });
  sync();
  container.addEventListener('keydown', (e) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    const at = items.indexOf(document.activeElement);
    if (at < 0) return;
    e.preventDefault();
    const next = items[(at + step + items.length) % items.length];
    next.focus();
    next.click();
  });
  return sync;
}

function setupPressed() {
  $$('.chips').forEach((group) => {
    const chips = $$('button', group);
    if (!chips.length) return;
    const sync = () =>
      chips.forEach((c) => c.setAttribute('aria-pressed', c.classList.contains('active') ? 'true' : 'false'));
    sync();
    new MutationObserver(sync).observe(group, { subtree: true, attributes: true, attributeFilter: ['class'] });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  $$('.home-card').forEach((c) => c.addEventListener('click', () => showView(c.dataset.view)));
  $$('[data-home]').forEach((b) => b.addEventListener('click', () => showView('home')));
  $$('.tabs').forEach((nav) => {
    const sync = setupTabs(nav, '.tab', (tool) => {
      const view = nav.closest('.view');
      return view ? view.querySelector('#tool-' + tool) : null;
    });
    nav.addEventListener('click', (e) => {
      const btn = e.target.closest('.tab');
      if (!btn) return;
      $$('.tab', nav).forEach((b) => b.classList.toggle('active', b === btn));
      const view = nav.closest('.view');
      $$('.tool', view).forEach((s) => s.classList.toggle('active', s.id === 'tool-' + btn.dataset.tool));
      if (sync) sync();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
  $$('.subtabs').forEach((nav) => {
    const sync = setupTabs(nav, '.stab', (sub) => nav.closest('#tool-convert').querySelector('#sub-' + sub));
    $$('.stab', nav).forEach((btn) => {
      btn.addEventListener('click', () => {
        const parent = btn.closest('#tool-convert');
        $$('.subtabs .stab', parent).forEach((b) => b.classList.toggle('active', b === btn));
        $$('.card.sub', parent).forEach((c) => c.classList.toggle('active', c.id === 'sub-' + btn.dataset.sub));
        if (sync) sync();
      });
    });
  });
  setupPressed();
});

/* Drag and drop. Every tool can take a file dropped on it; the file goes into
   the tool's visible file picker, so the normal change handler runs. */
function hasDroppedFiles(e) {
  const dt = e.dataTransfer;
  if (!dt) return false;
  const types = dt.types ? Array.from(dt.types) : [];
  return types.indexOf('Files') !== -1;
}

function fileMatchesAccept(file, accept) {
  if (!accept) return true;
  const name = (file.name || '').toLowerCase();
  const type = (file.type || '').toLowerCase();
  return accept
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .some((rule) => {
      if (rule === '*/*' || rule === '*') return true;
      if (rule.charAt(0) === '.') return name.slice(-rule.length) === rule;
      if (rule.slice(-2) === '/*') return type.indexOf(rule.slice(0, -1)) === 0;
      return type === rule;
    });
}

function visibleFileInput(zone) {
  return $$('input[type=file]', zone).find((i) => i.offsetParent !== null) || null;
}

function dropHintFor(input) {
  const label = input.closest('label');
  return label ? label.querySelector('.drop-hint') : null;
}

function flashDropHint(input, key, isErr) {
  const hint = dropHintFor(input);
  if (!hint) return;
  hint.textContent = t(key);
  hint.classList.toggle('err', !!isErr);
  if (hint._timer) clearTimeout(hint._timer);
  hint._timer = setTimeout(() => {
    hint.textContent = t('drop.hint');
    hint.classList.remove('err');
  }, 3000);
}

function putFilesInInput(input, files) {
  const all = Array.from(files || []);
  const matching = all.filter((f) => fileMatchesAccept(f, input.accept));
  if (!matching.length) return false;
  try {
    const dt = new DataTransfer();
    (input.hasAttribute('multiple') ? matching : matching.slice(0, 1)).forEach((f) => dt.items.add(f));
    input.files = dt.files;
  } catch (e) {
    return false; /* a browser that cannot take a dropped file into the picker */
  }
  input.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

function wireDropZone(zone, pick) {
  let depth = 0;
  let lit = null;
  const light = (el) => {
    if (lit === el) return;
    if (lit) lit.classList.remove('drop-on');
    lit = el;
    if (lit) lit.classList.add('drop-on');
  };
  const target = () => {
    const input = pick();
    return (input && input.closest('label')) || zone;
  };
  const clear = () => {
    depth = 0;
    light(null);
  };
  zone.addEventListener('dragenter', (e) => {
    if (!hasDroppedFiles(e)) return;
    e.preventDefault();
    depth += 1;
    light(target());
  });
  zone.addEventListener('dragover', (e) => {
    if (!hasDroppedFiles(e)) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
  });
  zone.addEventListener('dragleave', () => {
    depth = Math.max(0, depth - 1);
    if (!depth) light(null);
  });
  zone.addEventListener('drop', (e) => {
    if (!hasDroppedFiles(e)) return;
    e.preventDefault();
    e.stopPropagation();
    clear();
    const input = pick();
    if (!input) return;
    if (!putFilesInInput(input, e.dataTransfer.files)) flashDropHint(input, 'drop.err', true);
  });
}

function setupFileDrop() {
  /* A file dropped anywhere else must not navigate away from the page. */
  ['dragover', 'drop'].forEach((name) =>
    document.addEventListener(name, (e) => {
      if (hasDroppedFiles(e)) e.preventDefault();
    })
  );

  $$('input[type=file]').forEach((input) => {
    const label = input.closest('label');
    if (label) {
      const hint = document.createElement('small');
      hint.className = 'drop-hint';
      hint.setAttribute('data-i18n', 'drop.hint');
      hint.textContent = t('drop.hint');
      label.appendChild(hint);
      /* Dropping right on a picker fills that picker, even in a tool that has more than one. */
      wireDropZone(label, () => input);
    }
  });

  $$('.tool').forEach((tool) => wireDropZone(tool, () => visibleFileInput(tool)));
}

document.addEventListener('DOMContentLoaded', setupFileDrop);
