'use strict';
/* Shared background-removal core for the Vercel functions.

   cleanMask() is the part that fixes stray background patches:
   1. threshold the soft mask to a binary one,
   2. keep only the large connected components (a leftover wall patch is small),
   3. fill holes that are fully inside the subject,
   4. multiply the original soft mask by that clean region, so hair edges stay soft.
*/

const path = require('path');
const ort = require('onnxruntime-node');
const jpeg = require('jpeg-js');

const sessions = new Map();

/* The model ships next to the function (api/isnet.onnx via vercel.json
   includeFiles), while this file lives in lib/ - so try the likely spots
   instead of trusting one. */
function modelPath(modelFile) {
  const fs = require('fs');
  const tries = [
    path.join(__dirname, modelFile),
    path.join(__dirname, '..', 'api', modelFile),
    path.join(process.cwd(), 'api', modelFile),
    path.join(process.cwd(), modelFile),
    path.join('/var/task', 'api', modelFile),
    path.join('/var/task', modelFile),
  ];
  for (const p of tries) {
    try { if (fs.statSync(p).size > 0) return p; } catch (e) { /* next */ }
  }
  return tries[1];
}

function getSession(modelFile) {
  if (!sessions.has(modelFile)) {
    const p = ort.InferenceSession.create(modelPath(modelFile), {
      executionProviders: ['cpu'],
      graphOptimizationLevel: 'all',
      intraOpNumThreads: 1,
    }).catch((e) => {
      sessions.delete(modelFile);
      throw e;
    });
    sessions.set(modelFile, p);
  }
  return sessions.get(modelFile);
}

function resizeRGBA(src, sw, sh, dw, dh) {
  const out = new Uint8Array(dw * dh * 4);
  const xr = sw / dw;
  const yr = sh / dh;
  for (let y = 0; y < dh; y++) {
    const y0 = Math.floor(y * yr);
    const y1 = Math.min(sh, Math.max(y0 + 1, Math.ceil((y + 1) * yr)));
    for (let x = 0; x < dw; x++) {
      const x0 = Math.floor(x * xr);
      const x1 = Math.min(sw, Math.max(x0 + 1, Math.ceil((x + 1) * xr)));
      let r = 0, g = 0, b = 0, n = 0;
      for (let sy = y0; sy < y1; sy++) {
        for (let sx = x0; sx < x1; sx++) {
          const s = (sy * sw + sx) * 4;
          r += src[s]; g += src[s + 1]; b += src[s + 2]; n++;
        }
      }
      const d = (y * dw + x) * 4;
      out[d] = r / n; out[d + 1] = g / n; out[d + 2] = b / n; out[d + 3] = 255;
    }
  }
  return out;
}

function decodeJpeg(b64, size) {
  const img = jpeg.decode(Buffer.from(String(b64).replace(/^data:image\/\w+;base64,/, ''), 'base64'), {
    useTArray: true,
    formatAsRGBA: true,
  });
  return img.width === size && img.height === size ? img.data : resizeRGBA(img.data, img.width, img.height, size, size);
}

async function infer(modelFile, size, mean, std, rgba) {
  const data = new Float32Array(3 * size * size);
  for (let c = 0; c < 3; c++) {
    for (let i = 0; i < size * size; i++) {
      data[c * size * size + i] = (rgba[i * 4 + c] / 255 - mean[c]) / std[c];
    }
  }
  const sess = await getSession(modelFile);
  const feeds = {};
  feeds[sess.inputNames[0]] = new ort.Tensor('float32', data, [1, 3, size, size]);
  const out = await sess.run(feeds);
  const t = out[sess.outputNames[0]].data;
  let mn = Infinity, mx = -Infinity;
  for (let i = 0; i < t.length; i++) {
    const v = t[i];
    if (v < mn) mn = v;
    if (v > mx) mx = v;
  }
  const span = mx - mn || 1;
  const soft = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) soft[i] = (t[i] - mn) / span;
  return soft;
}

/* binary mask -> keep big components + fill holes -> multiply soft mask */
function cleanMask(soft, size) {
  const n = size * size;
  // faint haze (alpha under LO) becomes fully transparent, solid areas fully opaque;
  // the ramp in between keeps hair and cloth edges soft
  const LO = 0.30;
  const HI = 0.72;
  for (let i = 0; i < n; i++) {
    const v = soft[i];
    if (v <= LO) soft[i] = 0;
    else if (v >= HI) soft[i] = 1;
    else {
      const t = (v - LO) / (HI - LO);
      soft[i] = t * t * (3 - 2 * t);
    }
  }
  const bin = new Uint8Array(n);
  for (let i = 0; i < n; i++) bin[i] = soft[i] >= 0.5 ? 1 : 0;

  // connected components (4-neighbour, iterative flood fill)
  const label = new Int32Array(n).fill(-1);
  const stack = new Int32Array(n);
  const sizes = [];
  let cur = 0;
  for (let i = 0; i < n; i++) {
    if (!bin[i] || label[i] !== -1) continue;
    let top = 0;
    stack[top++] = i;
    label[i] = cur;
    let count = 0;
    while (top) {
      const p = stack[--top];
      count++;
      const x = p % size;
      const y = (p - x) / size;
      if (x > 0 && bin[p - 1] && label[p - 1] === -1) { label[p - 1] = cur; stack[top++] = p - 1; }
      if (x < size - 1 && bin[p + 1] && label[p + 1] === -1) { label[p + 1] = cur; stack[top++] = p + 1; }
      if (y > 0 && bin[p - size] && label[p - size] === -1) { label[p - size] = cur; stack[top++] = p - size; }
      if (y < size - 1 && bin[p + size] && label[p + size] === -1) { label[p + size] = cur; stack[top++] = p + size; }
    }
    sizes.push(count);
    cur++;
  }

  const keep = new Uint8Array(n);
  if (cur === 0) {
    for (let i = 0; i < n; i++) keep[i] = 1; // nothing segmented: leave the mask alone
  } else {
    let biggest = 0;
    for (let k = 0; k < sizes.length; k++) if (sizes[k] > biggest) biggest = sizes[k];
    const minArea = Math.max(biggest * 0.08, n * 0.002);
    for (let i = 0; i < n; i++) {
      const l = label[i];
      if (l >= 0 && sizes[l] >= minArea) keep[i] = 1;
    }
  }

  // fill holes: flood the "outside" from the border through pixels that are not kept
  const outside = new Uint8Array(n);
  let top = 0;
  const push = (p) => {
    if (!keep[p] && !outside[p]) { outside[p] = 1; stack[top++] = p; }
  };
  for (let x = 0; x < size; x++) { push(x); push((size - 1) * size + x); }
  for (let y = 0; y < size; y++) { push(y * size); push(y * size + size - 1); }
  while (top) {
    const p = stack[--top];
    const x = p % size;
    const y = (p - x) / size;
    if (x > 0) push(p - 1);
    if (x < size - 1) push(p + 1);
    if (y > 0) push(p - size);
    if (y < size - 1) push(p + size);
  }
  for (let i = 0; i < n; i++) if (!keep[i] && !outside[i]) keep[i] = 1;

  // final alpha: soft mask inside the kept region, 0 outside
  const alpha = Buffer.alloc(n);
  for (let i = 0; i < n; i++) {
    const v = keep[i] ? soft[i] : 0;
    alpha[i] = Math.max(0, Math.min(255, Math.round(v * 255)));
  }
  return alpha;
}

module.exports = { decodeJpeg, infer, cleanMask };
