'use strict';
/* Background removal: ISNet at 1024x1024 (best hair/cloth edges).
   POST { jpeg: base64 } -> { alpha: base64 (1024*1024 bytes), size: 1024, model: 'isnet' }
   The model is bundled next to this file by vercel.json (includeFiles). */

const { decodeJpeg, infer, cleanMask, refineEdges } = require('../lib/core');

const SIZE = 1024;
const MEAN = [0.5, 0.5, 0.5];
const STD = [1, 1, 1];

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
    const soft = await infer('isnet.onnx', SIZE, MEAN, STD, rgba);
    // pull the soft edge onto the real strands before hardening it
    const refined = refineEdges(soft, rgba, SIZE, 8, 2e-4);
    const alpha = cleanMask(refined, SIZE);
    res.setHeader('cache-control', 'no-store');
    return res.status(200).json({ alpha: alpha.toString('base64'), size: SIZE, model: 'isnet' });
  } catch (e) {
    return res.status(500).json({ error: String((e && e.message) || e) });
  }
};

module.exports.config = { maxDuration: 60 };
