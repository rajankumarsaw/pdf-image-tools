'use strict';
/* OCR with tesseract.js (eng / hin), image or PDF input */

(function () {
  let lastText = '';

  document.addEventListener('DOMContentLoaded', () => {
    const run = $('#ocr-run');
    if (run) run.addEventListener('click', ocrRun);
    const copy = $('#ocr-copy');
    if (copy)
      copy.addEventListener('click', async () => {
        const t = $('#ocr-out').value;
        if (!t) return setStatus('#ocr-status', t('ocr.err.notext'), 'warn');
        try {
          await navigator.clipboard.writeText(t);
          setStatus('#ocr-status', t('ocr.copied'), 'ok');
        } catch (e) {
          $('#ocr-out').select();
          setStatus('#ocr-status', t('ocr.copyfail'), 'warn');
        }
      });
    const dl = $('#ocr-dl');
    if (dl)
      dl.addEventListener('click', () => {
        const t = $('#ocr-out').value;
        if (!t) return setStatus('#ocr-status', t('ocr.err.notext'), 'warn');
        download(new Blob([t], { type: 'text/plain;charset=utf-8' }), 'ocr-text.txt');
      });
  });

  async function imagesFromFile(file) {
    if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
      const bytes = await readAsArrayBuffer(file);
      const doc = await pdfjsDoc(bytes);
      const list = parsePages($('#ocr-pages').value, doc.numPages);
      if (!list) throw new Error(t('err.pages', { n: doc.numPages }));
      const out = [];
      for (const n of list) {
        const page = await doc.getPage(n);
        const vp = page.getViewport({ scale: 2 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(vp.width);
        canvas.height = Math.floor(vp.height);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
        out.push({ blob: await canvasToBlob(canvas, 'image/png'), label: t('cv.page') + ' ' + n });
      }
      return out;
    }
    return [{ blob: file, label: file.name }];
  }

  async function ocrRun() {
    const file = $('#ocr-file').files[0];
    if (!file) return setStatus('#ocr-status', t('ocr.err.nofile'), 'warn');
    const lang = $('#ocr-lang').value;
    const btn = $('#ocr-run');
    btn.disabled = true;
    setBar('#ocr-bar', 3);
    setStatus('#ocr-status', t('ocr.start'));
    let pageIdx = 0;
    try {
      const imgs = await imagesFromFile(file);
      const worker = await Tesseract.createWorker(lang, 1, {
        workerPath: 'vendor/tesseract-worker.min.js',
        corePath: 'vendor',
        langPath: 'vendor',
        logger: (m) => {
          if (m.status === 'recognizing text') {
            const part = (pageIdx + (m.progress || 0)) / Math.max(1, imgs.length);
            setBar('#ocr-bar', 10 + Math.round(part * 85));
            setStatus('#ocr-status', t('ocr.reading', { pct: Math.round((m.progress || 0) * 100) }));
          } else if (m.status) {
            setStatus('#ocr-status', m.status + '...');
          }
        },
      });
      let all = '';
      for (let i = 0; i < imgs.length; i++) {
        pageIdx = i;
        const { data } = await worker.recognize(imgs[i].blob);
        all += (imgs.length > 1 ? '--- ' + imgs[i].label + ' ---\n' : '') + (data.text || '').trim() + '\n\n';
        setBar('#ocr-bar', 10 + Math.round(((i + 1) / imgs.length) * 85));
      }
      await worker.terminate();
      lastText = all.trim();
      $('#ocr-out').value = lastText;
      setBar('#ocr-bar', 100);
      if (!lastText) {
        setStatus('#ocr-status', t('ocr.none'), 'warn');
      } else {
        setStatus('#ocr-status', t('ocr.done', { n: lastText.split(/\s+/).filter(Boolean).length }), 'ok');
      }
    } catch (e) {
      setStatus('#ocr-status', t('ocr.fail', { msg: errText(e) }), 'err');
    } finally {
      btn.disabled = false;
    }
  }
})();
