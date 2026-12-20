'use strict';
/* Server-side background removal: u2netp (4.5 MB) on onnxruntime.
   The browser sends a 320x320 RGB image (base64) and gets back the 320x320
   alpha mask (base64). No image decoding happens here, so the bundle stays
   small and the call is fast. */

const path = require('path');
const ort = require('onnxruntime-node');

const SIZE = 320;
const MEAN = [0.485, 0.456, 0.406];
const STD = [0.229, 0.224, 0.225];

let sessionPromise = null;
function getSession() {
  if (!sessionPromise) {
    sessionPromise = ort.InferenceSession.create(path.join(__dirname, 'u2netp.onnx'), {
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
  const rgb = Buffer.from(String(body.data || ''), 'base64');
  if (rgb.length !== SIZE * SIZE * 3) {
    return { statusCode: 400, body: JSON.stringify({ error: 'expected 320x320 RGB' }) };
  }
  const data = new Float32Array(3 * SIZE * SIZE);
  for (let c = 0; c < 3; c++) {
    for (let i = 0; i < SIZE * SIZE; i++) {
      data[c * SIZE * SIZE + i] = (rgb[i * 3 + c] / 255 - MEAN[c]) / STD[c];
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
      alpha[i] = Math.max(0, Math.min(255, Math.round((255 * (tensor.data[i] - mn)) / span)));
    }
    return {
      statusCode: 200,
      headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
      body: JSON.stringify({ w: SIZE, h: SIZE, alpha: alpha.toString('base64') }),
    };
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ error: String((e && e.message) || e) }) };
  }
};
