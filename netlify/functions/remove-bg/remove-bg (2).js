'use strict';
/* Server-side background removal with U2-Net (full model, 320x320 input).
   The browser sends the photo as a JPEG (base64, already resized to 512x512)
   and gets back the 320x320 alpha mask (base64, one byte per pixel).
   The model is downloaded at build time by scripts/fetch-model.js, so the
   binary never lives in the repository. */

const path = require('path');
const ort = require('onnxruntime-node');
const jpeg = require('jpeg-js');

const SIZE = 320;
const MEAN = [0.485, 0.456, 0.406];
const STD = [0.229, 0.224, 0.225];

let sessionPromise = null;
function getSession() {
  if (!sessionPromise) {
    sessionPromise = ort.InferenceSession.create(path.join(__dirname, 'u2net.onnx'), {
      executionProviders: ['cpu'],
      graphOptimizationLevel: 'all',
      intraOpNumThreads: 1,
    }).catch((e) => {
      sessionPromise = null;
      throw e;
    });
  }
  return sessionPromise;
}

/* box-average resize of an RGBA buffer (used when the client sends a size we
   did not ask for); averages the covered source pixels so the mask stays clean */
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
      let r = 0;
      let g = 0;
      let b = 0;
      let n = 0;
      for (let sy = y0; sy < y1; sy++) {
        for (let sx = x0; sx < x1; sx++) {
          const s = (sy * sw + sx) * 4;
          r += src[s];
          g += src[s + 1];
          b += src[s + 2];
          n++;
        }
      }
      const d = (y * dw + x) * 4;
      out[d] = r / n;
      out[d + 1] = g / n;
      out[d + 2] = b / n;
      out[d + 3] = 255;
    }
  }
  return out;
}

exports.handler = async function (event) {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'POST only' }) };
  }
  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch (e) {
    return { statusCode: 400, body: JSON.stringify({ error: 'bad json' }) };
  }

  let rgba;
  try {
    if (body.jpeg) {
      const b64 = String(body.jpeg).replace(/^data:image\/\w+;base64,/, '');
      const img = jpeg.decode(Buffer.from(b64, 'base64'), { useTArray: true, formatAsRGBA: true });
      rgba = img.width === SIZE && img.height === SIZE ? img.data : resizeRGBA(img.data, img.width, img.height, SIZE, SIZE);
    } else if (body.data) {
      const rgb = Buffer.from(String(body.data), 'base64');
      if (rgb.length !== SIZE * SIZE * 3) {
        return { statusCode: 400, body: JSON.stringify({ error: 'send a 320x320 rgb buffer or a jpeg' }) };
      }
      rgba = new Uint8Array(SIZE * SIZE * 4);
      for (let i = 0, p = 0; i < SIZE * SIZE; i++, p += 3) {
        rgba[i * 4] = rgb[p];
        rgba[i * 4 + 1] = rgb[p + 1];
        rgba[i * 4 + 2] = rgb[p + 2];
        rgba[i * 4 + 3] = 255;
      }
    } else {
      return { statusCode: 400, body: JSON.stringify({ error: 'send { jpeg } base64' }) };
    }
  } catch (e) {
    return { statusCode: 400, body: JSON.stringify({ error: 'could not read image' }) };
  }

  const data = new Float32Array(3 * SIZE * SIZE);
  for (let c = 0; c < 3; c++) {
    for (let i = 0; i < SIZE * SIZE; i++) {
      data[c * SIZE * SIZE + i] = (rgba[i * 4 + c] / 255 - MEAN[c]) / STD[c];
    }
  }

  try {
    const sess = await getSession();
    const feeds = {};
    feeds[sess.inputNames[0]] = new ort.Tensor('float32', data, [1, 3, SIZE, SIZE]);
    const out = await sess.run(feeds);
    const tensor = out[sess.outputNames[0]];
    let mn = Infinity;
    let mx = -Infinity;
    for (let i = 0; i < tensor.data.length; i++) {
      const v = tensor.data[i];
      if (v < mn) mn = v;
      if (v > mx) mx = v;
    }
    const span = mx - mn || 1;
    const alpha = Buffer.alloc(SIZE * SIZE);
    for (let i = 0; i < SIZE * SIZE; i++) {
      alpha[i] = Math.max(0, Math.min(255, Math.round(((tensor.data[i] - mn) / span) * 255)));
    }
    return {
      statusCode: 200,
      headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
      body: JSON.stringify({ alpha: alpha.toString('base64'), size: SIZE, model: 'u2net' }),
    };
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ error: String((e && e.message) || e) }) };
  }
};
