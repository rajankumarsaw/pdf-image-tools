'use strict';
/* Background removal fallback: U2-Net (full, 320x320), used when the ISNet
   call fails. Same request/response shape as remove-bg-isnet.js. */

const { decodeJpeg, infer, cleanMask } = require('./lib');

const SIZE = 320;
const MEAN = [0.485, 0.456, 0.406];
const STD = [0.229, 0.224, 0.225];

module.exports = async function handler(req, res) {
  res.setHeader('access-control-allow-origin', '*');
  res.setHeader('access-control-allow-headers', 'content-type');
  res.setHeader('access-control-allow-methods', 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) { return res.status(400).json({ error: 'bad json' }); }
  }
  if (!body || !body.jpeg) return res.status(400).json({ error: 'send { jpeg } base64' });

  try {
    const rgba = decodeJpeg(body.jpeg, SIZE);
    const soft = await infer('u2net.onnx', SIZE, MEAN, STD, rgba);
    const alpha = cleanMask(soft, SIZE);
    res.setHeader('cache-control', 'no-store');
    return res.status(200).json({ alpha: alpha.toString('base64'), size: SIZE, model: 'u2net' });
  } catch (e) {
    return res.status(500).json({ error: String((e && e.message) || e) });
  }
};

module.exports.config = { maxDuration: 60 };
