'use strict';
/* PDF compress */

(function () {
  const modeRadios = () => $$('input[name="cmp-mode"]');
  const strongOpts = () => $('#cmp-strong-opts');

  document.addEventListener('DOMContentLoaded', () => {
    modeRadios().forEach((r) =>
      r.addEventListener('change', () => {
        strongOpts().style.display = currentMode() === 'raster' ? 'flex' : 'none';
      })
    );
    const q = $('#cmp-quality');
    if (q) q.addEventListener('input', () => ($('#cmp-q-val').textContent = q.value));
    const run = $('#cmp-run');
    if (run) run.addEventListener('click', compressRun);
  });

  function currentMode() {
    const r = modeRadios().find((x) => x.checked);
    return r ? r.value : 'lossless';
  }

  async function rasterizeToPdf(bytes, dpi, quality, onProgress) {
    const doc = await pdfjsDoc(bytes);
    const out = await PDFLib.PDFDocument.create();
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const scale = dpi / 72;
      const vp = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(vp.width));
      canvas.height = Math.max(1, Math.floor(vp.height));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      const blob = await canvasToBlob(canvas, 'image/jpeg', quality);
      const jpg = await out.embedJpg(new Uint8Array(await blob.arrayBuffer()));
      const wPt = vp.width / scale;
      const hPt = vp.height / scale;
      const p = out.addPage([wPt, hPt]);
      p.drawImage(jpg, { x: 0, y: 0, width: wPt, height: hPt });
      onProgress(Math.round((i / doc.numPages) * 90));
      canvas.width = canvas.height = 0;
    }
    return out.save({ useObjectStreams: true });
  }

  async function compressRun() {
    const file = $('#cmp-file').files[0];
    if (!file) return setStatus('#cmp-status', 'Pehle PDF chuno.', 'warn');
    clearResults('#cmp-results');
    setBar('#cmp-bar', 5);
    setStatus('#cmp-status', 'Kaam chal raha hai...');
    $('#cmp-run').disabled = true;
    try {
      const bytes = await readAsArrayBuffer(file);
      const original = bytes.byteLength;
      let outBytes;
      let mode = currentMode();
      if (mode === 'raster') {
        const dpi = parseInt($('#cmp-dpi').value, 10);
        const q = parseFloat($('#cmp-quality').value);
        outBytes = await rasterizeToPdf(bytes, dpi, q, (p) => setBar('#cmp-bar', p));
      } else {
        const doc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
        doc.setTitle('');
        doc.setSubject('');
        doc.setKeywords([]);
        doc.setProducer('pdf-tools');
        doc.setCreator('pdf-tools');
        outBytes = await doc.save({ useObjectStreams: true, addDefaultPage: false });
        setBar('#cmp-bar', 90);
      }
      setBar('#cmp-bar', 100);
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      const saved = original - blob.size;
      const pct = Math.round((saved / original) * 1000) / 10;
      if (saved > 0) {
        setStatus('#cmp-status', 'Ho gaya: ' + fmtBytes(original) + ' se ' + fmtBytes(blob.size) + ' (' + pct + '% kam).', 'ok');
      } else if (mode === 'raster') {
        setStatus(
          '#cmp-status',
          'Is file me size bada ho gaya (' + fmtBytes(original) + ' se ' + fmtBytes(blob.size) + '). Ye PDF pehle se hi chhota hai. Quality kam karo (100 DPI) ya "Balanced" try karo.',
          'warn'
        );
      } else {
        setStatus(
          '#cmp-status',
          'Is file me is tarike se fayda nahi hua (' + fmtBytes(original) + ' se ' + fmtBytes(blob.size) + '). "Strong" tarika try karo - usme pages image ban jaate hain.',
          'warn'
        );
      }
      addResult('#cmp-results', {
        name: baseName(file.name) + '-compressed.pdf',
        detail: fmtBytes(original) + ' → ' + fmtBytes(blob.size),
        blob,
        filename: baseName(file.name) + '-compressed.pdf',
      });
    } catch (e) {
      setStatus('#cmp-status', errText(e), 'err');
    } finally {
      $('#cmp-run').disabled = false;
    }
  }
})();
