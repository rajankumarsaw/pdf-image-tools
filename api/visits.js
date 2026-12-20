'use strict';
/* Visit counter, first-party storage (Vercel Blob "visit-counter" store).
   GET /api/visits -> adds one to the total and returns { visits }.
   Storage is a small JSON object in the Blob store; no third-party service and
   no paid API. If the store is unreachable the endpoint answers with a null
   count and the page hides the badge instead of showing a wrong number. */

const { put, get } = require('@vercel/blob');

const PATH = 'visits/counter.json';

async function readCount() {
  try {
    const r = await get(PATH, { access: 'private', useCache: false });
    if (!r || r.statusCode !== 200 || !r.stream) return 0;
    const text = await new Response(r.stream).text();
    const j = JSON.parse(text || '{}');
    return Number(j.visits) || 0;
  } catch (e) {
    return 0;
  }
}

async function writeCount(visits) {
  await put(PATH, JSON.stringify({ visits }), {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
    cacheControlMaxAge: 0,
  });
}

module.exports = async function handler(req, res) {
  res.setHeader('access-control-allow-origin', '*');
  res.setHeader('cache-control', 'no-store, max-age=0');
  if (req.method !== 'GET') return res.status(405).json({ error: 'GET only' });
  try {
    const visits = (await readCount()) + 1;
    await writeCount(visits);
    return res.status(200).json({ visits });
  } catch (e) {
    return res.status(200).json({ visits: null, error: String((e && e.message) || e) });
  }
};

module.exports.config = { maxDuration: 15 };
