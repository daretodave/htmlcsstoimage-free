import { renderImage } from '../lib/render.js';

export const config = { maxDuration: 30 };

function readParams(req) {
  const url = new URL(req.url, 'http://x');
  const q = Object.fromEntries(url.searchParams);
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  return { ...q, ...body };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    const p = readParams(req);
    if (!p.html) return res.status(400).json({ error: 'Missing "html". Send JSON {html, css?, width?, height?, format?, scale?} via POST or query params via GET.' });
    if (String(p.html).length + String(p.css ?? '').length > 200_000) return res.status(413).json({ error: 'Input too large (200 KB max).' });
    const { body, type } = await renderImage(p);
    res.setHeader('Content-Type', type);
    res.setHeader('Cache-Control', req.method === 'GET' ? 'public, max-age=31536000, s-maxage=31536000, immutable' : 'no-store');
    res.status(200).send(body);
  } catch (e) {
    res.status(422).json({ error: String(e?.message ?? e) });
  }
}
