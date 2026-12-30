'use strict';
/* Converters: PDF -> images, images -> PDF, PDF -> Word (text), PDF -> text */

(function () {
  function escXml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  }

  /* -------- text extraction -------- */
  async function pdfTextPages(bytes) {
    const doc = await pdfjsDoc(bytes);
    const pages = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const tc = await page.getTextContent();
      const lines = [];
      tc.items.forEach((it) => {
        if (!it.str) return;
        const y = Math.round(it.transform[5]);
        let line = lines.find((l) => Math.abs(l.y - y) <= 2);
        if (!line) {
          line = { y, parts: [] };
          lines.push(line);
        }
        line.parts.push({ x: it.transform[4], s: it.str });
      });
      lines.sort((a, b) => b.y - a.y);
      const text = lines
        .map((l) =>
          l.parts
            .sort((a, b) => a.x - b.x)
            .map((p) => p.s)
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim()
        )
        .filter(Boolean)
        .join('\n');
      pages.push(text);
    }
    return pages;
  }

  async function buildDocx(pages) {
    await ensureJsZip();
    const paras = [];
    pages.forEach((pageText, pi) => {
      if (pi > 0) paras.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
      pageText.split('\n').forEach((line) => {
        paras.push('<w:p><w:r><w:t xml:space="preserve">' + escXml(line) + '</w:t></w:r></w:p>');
      });
    });
    const docXml =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
      paras.join('') +
      '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr>' +
      '</w:body></w:document>';
    const types =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '</Types>';
    const rels =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
      '</Relationships>';
    const docRels =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>';
    const zip = new JSZip();
    zip.file('[Content_Types].xml', types);
    zip.folder('_rels').file('.rels', rels);
    zip.folder('word').file('document.xml', docXml);
    zip.folder('word').folder('_rels').file('document.xml.rels', docRels);
    return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  /* -------- PDF -> images -------- */
  async function p2iRun() {
    const file = $('#p2i-file').files[0];
    if (!file) return setStatus('#p2i-status', t('cv.err.nofile'), 'warn');
    const btn = $('#p2i-run');
    btn.disabled = true;
    clearResults('#p2i-results');
    setBar('#p2i-bar', 5);
    setStatus('#p2i-status', t('cv.working.images'));
    try {
      const bytes = await readAsArrayBuffer(file);
      const doc = await pdfjsDoc(bytes);
      const list = parsePages($('#p2i-pages').value, doc.numPages);
      if (!list) throw new Error(t('err.pages', { n: doc.numPages }));
      const fmt = $('#p2i-format').value;
      const dpi = parseInt($('#p2i-dpi').value, 10);
      const ext = fmt === 'image/png' ? 'png' : 'jpg';
      const files = [];
      for (let i = 0; i < list.length; i++) {
        const page = await doc.getPage(list[i]);
        const vp = page.getViewport({ scale: dpi / 72 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(vp.width);
        canvas.height = Math.floor(vp.height);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
        const blob = await canvasToBlob(canvas, fmt, 0.92);
        files.push({ name: baseName(file.name) + '-page-' + list[i] + '.' + ext, blob });
        setBar('#p2i-bar', 5 + Math.round(((i + 1) / list.length) * 90));
      }
      if (files.length === 1) {
        setStatus('#p2i-status', t('cv.done.one'), 'ok');
        addResult('#p2i-results', { name: files[0].name, detail: 'Image', blob: files[0].blob, filename: files[0].name, preview: URL.createObjectURL(files[0].blob) });
      } else {
        await ensureJsZip();
        const zip = new JSZip();
        files.forEach((f) => zip.file(f.name, f.blob));
        const zblob = await zip.generateAsync({ type: 'blob' });
        setStatus('#p2i-status', t('cv.done.zip', { n: files.length }), 'ok');
        addResult('#p2i-results', { name: baseName(file.name) + '-images.zip', detail: files.length + ' images', blob: zblob, filename: baseName(file.name) + '-images.zip' });
        files.slice(0, 4).forEach((f) => addResult('#p2i-results', { name: f.name, detail: 'single image', blob: f.blob, filename: f.name, preview: URL.createObjectURL(f.blob) }));
      }
      setBar('#p2i-bar', 100);
    } catch (e) {
      setStatus('#p2i-status', t('cv.fail', { msg: errText(e) }), 'err');
    } finally {
      btn.disabled = false;
    }
  }

  /* -------- images -> PDF -------- */
  /* The picker cannot reorder what was chosen, so the chosen images are kept
     here and shown as a list with up / down / remove. The PDF follows this
     list, not the order the picker happens to hand back. */
  let i2pFiles = [];
  const i2pUrls = new Map();

  function thumbFor(file) {
    if (!i2pUrls.has(file)) i2pUrls.set(file, URL.createObjectURL(file));
    return i2pUrls.get(file);
  }

  function renderPickList() {
    const box = $('#i2p-list');
    if (!box) return;
    box.innerHTML = '';
    if (!i2pFiles.length) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    const count = document.createElement('p');
    count.className = 'pick-count';
    count.textContent = t('cv.pick.count', { n: i2pFiles.length });
    box.appendChild(count);
    i2pFiles.forEach((file, i) => {
      const row = document.createElement('div');
      row.className = 'pick-row';
      const img = document.createElement('img');
      img.src = thumbFor(file);
      img.alt = '';
      row.appendChild(img);
      const name = document.createElement('div');
      name.className = 'pick-name';
      name.textContent = file.name;
      const size = document.createElement('small');
      size.textContent = fmtBytes(file.size);
      name.appendChild(size);
      row.appendChild(name);
      const move = document.createElement('div');
      move.className = 'pick-move';
      const mk = (label, aria, disabled, fn) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.setAttribute('aria-label', aria);
        b.disabled = disabled;
        b.addEventListener('click', fn);
        return b;
      };
      move.appendChild(
        mk('↑', t('cv.pick.up') + ': ' + file.name, i === 0, () => {
          const [m] = i2pFiles.splice(i, 1);
          i2pFiles.splice(i - 1, 0, m);
          renderPickList();
        })
      );
      move.appendChild(
        mk('↓', t('cv.pick.down') + ': ' + file.name, i === i2pFiles.length - 1, () => {
          const [m] = i2pFiles.splice(i, 1);
          i2pFiles.splice(i + 1, 0, m);
          renderPickList();
        })
      );
      move.appendChild(
        mk('✕', t('cv.pick.remove') + ': ' + file.name, false, () => {
          const [gone] = i2pFiles.splice(i, 1);
          const url = i2pUrls.get(gone);
          if (url) {
            URL.revokeObjectURL(url);
            i2pUrls.delete(gone);
          }
          renderPickList();
        })
      );
      row.appendChild(move);
      box.appendChild(row);
    });
  }

  async function i2pRun() {
    const files = i2pFiles.length ? i2pFiles.slice() : Array.from($('#i2p-file').files || []);
    if (!files.length) return setStatus('#i2p-status', t('cv.err.noimages'), 'warn');
    const btn = $('#i2p-run');
    btn.disabled = true;
    clearResults('#i2p-results');
    setBar('#i2p-bar', 5);
    setStatus('#i2p-status', t('cv.working.pdf'));
    try {
      await ensurePdfLib();
      const doc = await PDFLib.PDFDocument.create();
      const mode = $('#i2p-size').value;
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const bytes = new Uint8Array(await f.arrayBuffer());
        let img;
        if (/png$/i.test(f.type)) img = await doc.embedPng(bytes);
        else if (/jpe?g$/i.test(f.type)) img = await doc.embedJpg(bytes);
        else {
          // convert other formats (webp, heic-ish) via canvas
          const url = URL.createObjectURL(f);
          const im = await loadImage(url);
          const c = document.createElement('canvas');
          c.width = im.naturalWidth;
          c.height = im.naturalHeight;
          c.getContext('2d').drawImage(im, 0, 0);
          const png = await canvasToBlob(c, 'image/png');
          img = await doc.embedPng(new Uint8Array(await png.arrayBuffer()));
        }
        if (mode === 'fit') {
          const page = doc.addPage([img.width, img.height]);
          page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
        } else {
          const page = doc.addPage([595.28, 841.89]);
          const m = 24;
          const availW = 595.28 - m * 2;
          const availH = 841.89 - m * 2;
          const s = Math.min(availW / img.width, availH / img.height);
          const w = img.width * s;
          const h = img.height * s;
          page.drawImage(img, { x: (595.28 - w) / 2, y: (841.89 - h) / 2, width: w, height: h });
        }
        setBar('#i2p-bar', 5 + Math.round(((i + 1) / files.length) * 90));
      }
      const out = await doc.save();
      const blob = new Blob([out], { type: 'application/pdf' });
      setBar('#i2p-bar', 100);
      setStatus('#i2p-status', t('cv.done.pdf', { n: files.length }), 'ok');
      addResult('#i2p-results', { name: 'images.pdf', detail: files.length + ' page', blob, filename: 'images.pdf' });
    } catch (e) {
      setStatus('#i2p-status', t('cv.fail', { msg: errText(e) }), 'err');
    } finally {
      btn.disabled = false;
    }
  }

  /* -------- PDF -> Word -------- */
  async function p2wRun() {
    const file = $('#p2w-file').files[0];
    if (!file) return setStatus('#p2w-status', t('cv.err.nofile'), 'warn');
    const btn = $('#p2w-run');
    btn.disabled = true;
    clearResults('#p2w-results');
    setBar('#p2w-bar', 10);
    setStatus('#p2w-status', t('cv.working.text'));
    try {
      const bytes = await readAsArrayBuffer(file);
      const pages = await pdfTextPages(bytes);
      setBar('#p2w-bar', 70);
      const total = pages.join('').trim().length;
      if (!total) {
        setStatus('#p2w-status', t('cv.notext'), 'warn');
        setBar('#p2w-bar', 0);
        return;
      }
      const blob = await buildDocx(pages);
      setBar('#p2w-bar', 100);
      setStatus('#p2w-status', t('cv.worddone'), 'ok');
      addResult('#p2w-results', { name: baseName(file.name) + '.docx', detail: pages.length + ' page text', blob, filename: baseName(file.name) + '.docx' });
    } catch (e) {
      setStatus('#p2w-status', t('cv.fail', { msg: errText(e) }), 'err');
    } finally {
      btn.disabled = false;
    }
  }

  /* -------- PDF -> text -------- */
  async function p2tRun() {
    const file = $('#p2t-file').files[0];
    if (!file) return setStatus('#p2t-status', t('cv.err.nofile'), 'warn');
    const btn = $('#p2t-run');
    btn.disabled = true;
    clearResults('#p2t-results');
    setBar('#p2t-bar', 15);
    setStatus('#p2t-status', t('cv.working.text'));
    try {
      const bytes = await readAsArrayBuffer(file);
      const pages = await pdfTextPages(bytes);
      const text = pages.map((p, i) => '--- ' + t('cv.page') + ' ' + (i + 1) + ' ---\n' + p).join('\n\n');
      $('#p2t-out').value = text;
      setBar('#p2t-bar', 100);
      if (!text.replace(/--- .* ---/g, '').trim()) {
        setStatus('#p2t-status', t('cv.usocr'), 'warn');
      } else {
        setStatus('#p2t-status', t('cv.textdone'), 'ok');
        addResult('#p2t-results', { name: baseName(file.name) + '.txt', detail: 'Text file', blob: new Blob([text], { type: 'text/plain;charset=utf-8' }), filename: baseName(file.name) + '.txt' });
      }
    } catch (e) {
      setStatus('#p2t-status', t('cv.fail', { msg: errText(e) }), 'err');
    } finally {
      btn.disabled = false;
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const picker = $('#i2p-file');
    if (picker)
      picker.addEventListener('change', () => {
        i2pUrls.forEach((url) => URL.revokeObjectURL(url));
        i2pUrls.clear();
        i2pFiles = Array.from(picker.files || []);
        renderPickList();
      });
    document.addEventListener('langchange', renderPickList);
    const map = [
      ['#p2i-run', p2iRun],
      ['#i2p-run', i2pRun],
      ['#p2w-run', p2wRun],
      ['#p2t-run', p2tRun],
    ];
    map.forEach(([sel, fn]) => {
      const b = $(sel);
      if (b) b.addEventListener('click', fn);
    });
  });
})();
