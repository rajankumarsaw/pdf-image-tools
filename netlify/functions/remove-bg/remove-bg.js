'use strict';
/* Server-side background removal with ISNet (isnet-general-use, 1024x1024).
   The browser sends the photo as a JPEG (base64, already resized to 1024x1024)
   and gets back the 1024x1024 alpha mask (base64, one byte per pixel).
   The model itself is downloaded at build time by scripts/fetch-model.js, so it
   never lives in the repository. */

const path = require('path');
const ort = require('onnxruntime-node');
const jpeg = require('jpeg-js');

const SIZE = 1024;
const MEAN = 0.5;
const STD = 1.0;

let sessionPromise = null;
function getSession() {
  if (!sessionPromise) {
    sessionPromise = ort.InferenceSession.create(path.join(__dirname, 'isnet.onnx'), {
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

/* nearest-neighbour resize of an RGBA buffer, only used when the client sends
   a size we did not ask for */
function resizeRGBA(src, sw, sh, dw, dh) {
  const out = new Uint8Array(dw * dh * 4);
  for (let y = 0; y < dh; y++) {
    const sy = Math.min(sh - 1, Math.floor((y * sh) / dh));
    for (let x = 0; x < dw; x++) {
      const sx = Math.min(sw - 1, Math.floor((x * sw) / dw));
      const s = (sy * sw + sx) * 4;
      const d = (y * dw + x) * 4;
      out[d] = src[s];
      out[d + 1] = src[s + 1];
      out[d + 2] = src[s + 2];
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
        return { statusCode: 400, body: JSON.stringify({ error: 'expected 1024x1024 jpeg or rgb' }) };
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
  for (let i = 0; i < SIZE * SIZE; i++) {
    const r = rgba[i * 4];
    const g = rgba[i * 4 + 1];
    const b = rgba[i * 4 + 2];
    data[i] = (r / 255 - MEAN) / STD;
    data[SIZE * SIZE + i] = (g / 255 - MEAN) / STD;
    data[2 * SIZE * SIZE + i] = (b / 255 - MEAN) / STD;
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
      body: JSON.stringify({ alpha: alpha.toString('base64'), size: SIZE, model: 'isnet' }),
    };
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ error: String((e && e.message) || e) }) };
  }
};
