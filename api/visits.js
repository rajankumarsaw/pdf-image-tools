'use strict';
/* Visitor counter, first-party storage (Vercel Blob "visit-counter" store).
   GET /api/visits          -> counts one page view, returns { visits, visitors }
   GET /api/visits?new=1    -> also counts a first visit from that browser
   Storage is a small JSON object in the Blob store; no third-party service,
   no paid API. If the store is unreachable the endpoint answers with nulls and
   the page hides the badge instead of showing a wrong number. */

const { put, get } = require('@vercel/blob');

const PATH = 'visits/counter.json';
const EMPTY = { visits: 0, visitors: 0 };

async function readCount() {
  try {
    const r = await get(PATH, { access: 'private', useCache: false });
    if (!r || r.statusCode !== 200 || !r.stream) return { ...EMPTY };
    const text = await new Response(r.stream).text();
    const j = JSON.parse(text || '{}');
    return { visits: Number(j.visits) || 0, visitors: Number(j.visitors) || 0 };
  } catch (e) {
    return { ...EMPTY };
  }
}

async function writeCount(c) {
  await put(PATH, JSON.stringify(c), {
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
  const fresh = /[?&]new=1/.test(req.url || '');
  try {
    const c = await readCount();
    c.visits += 1;
    if (fresh) c.visitors += 1;
    await writeCount(c);
    return res.status(200).json({ visits: c.visits, visitors: c.visitors, newVisitor: fresh });
  } catch (e) {
    return res.status(200).json({ visits: null, visitors: null, error: String((e && e.message) || e) });
  }
};

module.exports.config = { maxDuration: 15 };
