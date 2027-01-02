'use strict';
/* PDF compression engine.
   Stages:
   1. lossless   - rebuild the file, drop unused objects and metadata
   2. images     - re-encode embedded JPEG images at a smaller pixel size
   3. raster     - render each page to JPEG (loses selectable text, smallest)
   Every stage result is compared with the input; the smallest wins and the
   output is never larger than the file the user gave us. */

(function (global) {
  const num = (o) => (o && typeof o.asNumber === 'function' ? o.asNumber() : null);

  async function openPdf(bytes) {
    await ensurePdfJs();
    return pdfjsLib.getDocument({ data: bytes.slice(0), isEvalSupported: false, useSystemFonts: true }).promise;
  }

  function toBlob(canvas, type, quality) {
    return new Promise((res) => canvas.toBlob(res, type, quality));
  }

  /* ---------- analysis ---------- */
  async function analyze(bytes) {
    const doc = await openPdf(bytes);
    const pages = doc.numPages;
    const sample = Math.min(pages, 3);
    let textItems = 0;
    let images = 0;
    for (let i = 1; i <= sample; i++) {
      const page = await doc.getPage(i);
      try {
        const tc = await page.getTextContent();
        textItems += tc.items.filter((it) => it.str && it.str.trim()).length;
      } catch (e) {}
      try {
        const ops = await page.getOperatorList();
        for (let k = 0; k < ops.fnArray.length; k++) {
          const f = ops.fnArray[k];
          if (f === pdfjsLib.OPS.paintImageXObject || f === pdfjsLib.OPS.paintJpegXObject) images++;
        }
      } catch (e) {}
    }
    doc.destroy();
    return { pages, textPerPage: textItems / sample, imagesPerPage: images / sample, scanned: textItems / sample < 1 };
  }

  /* ---------- stage 1: lossless rebuild ---------- */
  async function lossless(bytes) {
    await ensurePdfLib();
    const doc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
    try {
      doc.setTitle('');
      doc.setSubject('');
      doc.setKeywords([]);
      doc.setAuthor('');
      doc.setProducer('pdf-tools');
      doc.setCreator('pdf-tools');
    } catch (e) {}
    return await doc.save({ useObjectStreams: true, addDefaultPage: false });
  }

  /* PDF filter chains: [/ASCII85Decode /DCTDecode] etc. */
  function filterList(d) {
    const f = d.get(window.PDFLib.PDFName.of('Filter'));
    if (!f) return [];
    const one = (v) => String(v.toString()).replace('/', '');
    if (typeof f.asArray === 'function') return f.asArray().map(one);
    return [one(f)];
  }

  function ascii85(u8) {
    const out = [];
    let group = [];
    for (let i = 0; i < u8.length; i++) {
      const c = u8[i];
      if (c === 126) break; /* ~> */
      if (c === 32 || c === 10 || c === 13 || c === 9 || c === 0) continue;
      if (c === 122 && group.length === 0) {
        out.push(0, 0, 0, 0);
        continue;
      }
      if (c < 33 || c > 117) continue;
      group.push(c - 33);
      if (group.length === 5) {
        let v = 0;
        for (let k = 0; k < 5; k++) v = v * 85 + group[k];
        out.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255);
        group = [];
      }
    }
    if (group.length) {
      const n = group.length;
      while (group.length < 5) group.push(84);
      let v = 0;
      for (let k = 0; k < 5; k++) v = v * 85 + group[k];
      const bytes = [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255];
      for (let k = 0; k < n - 1; k++) out.push(bytes[k]);
    }
    return new Uint8Array(out);
  }

  async function inflate(u8) {
    const ds = new DecompressionStream('deflate');
    const stream = new Blob([u8]).stream().pipeThrough(ds);
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  /* turn a raw (flate) image stream into a canvas we can re-encode */
  async function rawToCanvas(src, w, h, comps) {
    const raw = await inflate(src);
    if (raw.length < w * h * comps) return null;
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(w, h);
    const d = img.data;
    for (let p = 0, s = 0; p < w * h; p++, s += comps) {
      const o = p * 4;
      d[o] = raw[s];
      d[o + 1] = comps === 1 ? raw[s] : raw[s + 1];
      d[o + 2] = comps === 1 ? raw[s] : raw[s + 2];
      d[o + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  }

  /* ---------- stage 2: re-encode embedded images ---------- */
  async function shrinkImages(bytes, maxDim, quality) {
    const lib = await ensurePdfLib();
    const PN = lib.PDFName;
    const doc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
    let changed = 0;
    let before = 0;
    let after = 0;
    const objs = doc.context.enumerateIndirectObjects();
    for (let i = 0; i < objs.length; i++) {
      const obj = objs[i][1];
      const d = obj && obj.dict;
      if (!d || typeof d.get !== 'function') continue;
      const sub = d.get(PN.of('Subtype'));
      if (!sub || sub.toString() !== '/Image') continue;
      const filters = filterList(d);
      if (!filters.length) continue;
      const last = filters[filters.length - 1];
      const ascii = filters.slice(0, -1).every((f) => f === 'ASCII85Decode' || f === 'ASCIIHexDecode');
      if (!ascii) continue;
      if (last !== 'DCTDecode' && last !== 'FlateDecode') continue;
      const fstr = '/' + last;
      if (d.get(PN.of('SMask')) || d.get(PN.of('Mask')) || d.get(PN.of('Decode'))) continue;
      if (d.get(PN.of('ImageMask'))) continue;
      const cs = d.get(PN.of('ColorSpace'));
      const csStr = cs ? String(cs.toString()) : '';
      if (csStr.indexOf('CMYK') >= 0 || csStr.indexOf('Indexed') >= 0) continue;
      const bpc = num(d.get(PN.of('BitsPerComponent')));
      if (fstr === '/FlateDecode') {
        if (bpc !== 8 || d.get(PN.of('DecodeParms'))) continue;
        if (csStr.indexOf('DeviceRGB') < 0 && csStr.indexOf('DeviceGray') < 0) continue;
      }
      const w = num(d.get(PN.of('Width')));
      const h = num(d.get(PN.of('Height')));
      if (!w || !h) continue;
      const longest = Math.max(w, h);
      if (longest <= maxDim) continue;
      const raw = obj.contents;
      if (!raw || !raw.length) continue;
      const src = filters[0] === 'ASCII85Decode' ? ascii85(raw) : raw;
      let source = null;
      try {
        if (fstr === '/DCTDecode') {
          source = await createImageBitmap(new Blob([src], { type: 'image/jpeg' }));
        } else {
          const comps = csStr.indexOf('DeviceGray') >= 0 ? 1 : 3;
          source = await rawToCanvas(src, w, h, comps);
        }
      } catch (e) {
        continue;
      }
      if (!source) continue;
      const scale = maxDim / longest;
      const nw = Math.max(1, Math.round(w * scale));
      const nh = Math.max(1, Math.round(h * scale));
      const cv = document.createElement('canvas');
      cv.width = nw;
      cv.height = nh;
      const ctx = cv.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(source, 0, 0, nw, nh);
      if (source.close) source.close();
      let out = null;
      try {
        out = new Uint8Array(await (await toBlob(cv, 'image/jpeg', quality)).arrayBuffer());
      } catch (e) {}
      cv.width = cv.height = 0;
      if (!out || out.length >= src.length) continue;
      obj.contents = out;
      d.set(PN.of('Width'), PDFLib.PDFNumber.of(nw));
      d.set(PN.of('Height'), PDFLib.PDFNumber.of(nh));
      d.set(PN.of('BitsPerComponent'), PDFLib.PDFNumber.of(8));
      d.set(PN.of('ColorSpace'), PN.of('DeviceRGB'));
      d.set(PN.of('Filter'), PN.of('DCTDecode'));
      d.delete(PN.of('DecodeParms'));
      changed++;
      before += src.length;
      after += out.length;
    }
    if (!changed) return null;
    const outBytes = await doc.save({ useObjectStreams: true, addDefaultPage: false });
    return { bytes: outBytes, images: changed, before, after };
  }

  /* ---------- grayscale detection (sample of page 1) ---------- */
  async function isGray(doc) {
    try {
      const page = await doc.getPage(1);
      const vp = page.getViewport({ scale: 0.5 });
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.floor(vp.width));
      cv.height = Math.max(1, Math.floor(vp.height));
      const ctx = cv.getContext('2d');
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      const data = ctx.getImageData(0, 0, cv.width, cv.height).data;
      let coloured = 0;
      let total = 0;
      for (let i = 0; i < data.length; i += 4 * 7) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        total++;
        if (Math.max(r, g, b) - Math.min(r, g, b) > 22) coloured++;
      }
      cv.width = cv.height = 0;
      return total > 0 && coloured / total < 0.02;
    } catch (e) {
      return false;
    }
  }

  /* ---------- stage 3: rasterise every page ---------- */
  async function raster(bytes, opts, onProgress) {
    await ensurePdfLib();
    const doc = await openPdf(bytes);
    const out = await PDFLib.PDFDocument.create();
    const gray = opts.grayscale === undefined ? false : opts.grayscale;
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const vp = page.getViewport({ scale: opts.dpi / 72 });
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.floor(vp.width));
      cv.height = Math.max(1, Math.floor(vp.height));
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, cv.width, cv.height);
      if (gray) ctx.filter = 'grayscale(1)';
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      const blob = await toBlob(cv, 'image/jpeg', opts.quality);
      const jpg = await out.embedJpg(new Uint8Array(await blob.arrayBuffer()));
      const wPt = cv.width / (opts.dpi / 72);
      const hPt = cv.height / (opts.dpi / 72);
      const p = out.addPage([wPt, hPt]);
      p.drawImage(jpg, { x: 0, y: 0, width: wPt, height: hPt });
      cv.width = cv.height = 0;
      if (onProgress) onProgress(i / doc.numPages);
    }
    doc.destroy();
    return await out.save({ useObjectStreams: true });
  }

  /* estimate the raster size from the first page, so long files are not
     rendered twice at a setting that turns out to be bigger than the input */
  async function estimateRaster(bytes, opts) {
    const doc = await openPdf(bytes);
    const page = await doc.getPage(1);
    const vp = page.getViewport({ scale: opts.dpi / 72 });
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.floor(vp.width));
    cv.height = Math.max(1, Math.floor(vp.height));
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cv.width, cv.height);
    if (opts.grayscale) ctx.filter = 'grayscale(1)';
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    const blob = await toBlob(cv, 'image/jpeg', opts.quality);
    const size = blob.size;
    cv.width = cv.height = 0;
    const pages = doc.numPages;
    doc.destroy();
    return Math.round(size * pages * 1.06);
  }

  /* ---------- public API ---------- */
  async function compress(bytes, opts, onProgress) {
    opts = opts || {};
    const original = bytes.length;
    const mode = opts.mode || 'auto';
    const progress = onProgress || function () {};
    const notes = [];
    let best = { bytes: bytes, label: 'original' };

    const info = await analyze(bytes);
    progress({ stage: 'analyse', pct: 5, pages: info.pages });

    /* lossless */
    let cur = bytes;
    try {
      const l = await lossless(bytes);
      if (l.length < cur.length) {
        cur = l;
        best = { bytes: l, label: 'lossless' };
      }
    } catch (e) {
      notes.push('lossless: ' + e.message);
    }
    progress({ stage: 'lossless', pct: 15 });

    if (mode !== 'lossless') {
      /* image re-encode, keeps text and vectors */
      try {
        const maxDim = opts.maxDim || (info.scanned ? 1500 : 1800);
        const img = await shrinkImages(cur, maxDim, opts.imageQuality || 0.72);
        if (img && img.bytes.length < best.bytes.length) best = { bytes: img.bytes, label: 'images' };
        if (img) notes.push('images re-encoded: ' + img.images);
      } catch (e) {
        notes.push('images: ' + e.message);
      }
      progress({ stage: 'images', pct: 30 });

      /* raster: always for strong, only for scan-like files in auto */
      const wantRaster = mode === 'raster' || (mode === 'auto' && (info.scanned || (opts.targetBytes && best.bytes.length > opts.targetBytes)));
      if (wantRaster) {
        const gray = opts.grayscale === undefined ? await isGray(await openPdf(cur)) : opts.grayscale;
        let chosen = null;
        let preRastered = false;
        if (opts.targetBytes) {
          /* sharpest first, smallest last - the ladder has to reach above 200
             DPI, otherwise a generous target comes back as a soft little file
             when a sharp one would have fitted */
          const cands = [];
          [300, 260, 220, 200, 170, 150, 130, 110, 96, 80, 66, 56, 48, 40].forEach((dpi) =>
            [0.9, 0.8, 0.72, 0.65, 0.55, 0.45, 0.35].forEach((q) => cands.push({ dpi, quality: q, grayscale: gray }))
          );
          /* size falls as the list goes on, so binary search for the sharpest
             setting that still estimates under the target: a handful of trial
             renders instead of walking the whole list */
          let lo = 0;
          let hi = cands.length - 1;
          let start = -1;
          while (lo <= hi) {
            const mid = (lo + hi) >> 1;
            const est = await estimateRaster(cur, cands[mid]);
            if (est <= opts.targetBytes) {
              start = mid;
              hi = mid - 1;
            } else {
              lo = mid + 1;
            }
          }
          /* every setting estimates above the target: start part-way down and
             let the real sizes decide */
          if (start < 0) start = Math.floor(cands.length * 0.6);
          /* the estimate is page 1 times the page count, which can be low for a
             PDF whose first page is lighter than the rest - so check the real
             size and step down until it actually fits (3 tries at most) */
          const triedIdx = new Set();
          let met = false;
          const tryCand = async (i) => {
            triedIdx.add(i);
            const c = cands[i];
            progress({ stage: 'raster', pct: 40, dpi: c.dpi, quality: c.quality });
            const r = await raster(cur, c, (f) => progress({ stage: 'raster', pct: 40 + Math.round(f * 55), dpi: c.dpi }));
            /* when a target size is asked for, the sharpest setting that still
               fits is the answer - handing back a much smaller, softer file
               than the one the user allowed is not what they asked for */
            const fits = r.length <= opts.targetBytes && r.length < original;
            if (fits || r.length < best.bytes.length) {
              best = { bytes: r, label: 'raster', dpi: c.dpi, quality: c.quality, grayscale: c.grayscale };
            }
            preRastered = true;
            chosen = c;
            return r;
          };
          for (let i = start; i < cands.length && triedIdx.size < 4; i++) {
            const r = await tryCand(i);
            if (r.length <= opts.targetBytes) {
              met = true;
              break;
            }
          }
          /* nothing fitted: the line that goes on screen says this is the
             smallest the file gets, so walk the floor of the ladder as well
             instead of stopping wherever the four tries ended */
          if (!met) {
            for (let i = Math.max(0, cands.length - 3); i < cands.length; i++) {
              if (triedIdx.has(i)) continue;
              await tryCand(i);
            }
          }
          if (!chosen) chosen = { dpi: 66, quality: 0.45, grayscale: gray };
        } else if (mode === 'raster') {
          chosen = { dpi: opts.dpi || 130, quality: opts.quality || 0.65, grayscale: gray };
        } else {
          /* auto: take the sharpest setting that still beats the current best
             clearly; fall back to a small one */
          const ladder = [
            { dpi: 180, quality: 0.68 },
            { dpi: 150, quality: 0.65 },
            { dpi: 130, quality: 0.62 },
            { dpi: 110, quality: 0.6 },
          ];
          for (const c of ladder) {
            const est = await estimateRaster(cur, Object.assign({ grayscale: gray }, c));
            if (est < original * 0.45) {
              chosen = Object.assign({ grayscale: gray }, c);
              break;
            }
          }
          if (!chosen) chosen = { dpi: 100, quality: 0.55, grayscale: gray };
        }
        if (!preRastered) {
          progress({ stage: 'raster', pct: 40, dpi: chosen.dpi, quality: chosen.quality });
          const r = await raster(cur, chosen, (f) => progress({ stage: 'raster', pct: 40 + Math.round(f * 55), dpi: chosen.dpi }));
          if (r.length < best.bytes.length) best = { bytes: r, label: 'raster', dpi: chosen.dpi, quality: chosen.quality, grayscale: chosen.grayscale };
          else notes.push('raster was larger, kept ' + best.label);
        }
      }
    }

    progress({ stage: 'done', pct: 100 });
    return {
      bytes: best.bytes,
      original,
      size: best.bytes.length,
      saved: original - best.bytes.length,
      pct: Math.round(((original - best.bytes.length) / original) * 1000) / 10,
      label: best.label,
      dpi: best.dpi,
      grayscale: best.grayscale,
      target: opts.targetBytes || 0,
      targetMet: !opts.targetBytes || best.bytes.length <= opts.targetBytes,
      scanned: info.scanned,
      pages: info.pages,
      notes,
    };
  }

  global.PDFCompressor = { compress, analyze, lossless, shrinkImages, raster, estimateRaster };
})(typeof window !== 'undefined' ? window : globalThis);
