import { renderImage } from '../lib/render.js';
import { gate } from '../lib/limits.js';
import { record } from '../lib/stats.js';

export const config = { maxDuration: 30 };

function readParams(req: any) {
  const q = Object.fromEntries(new URL(req.url, 'http://x').searchParams);
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  return { ...q, ...body };
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'content-type, authorization, x-api-key');
  res.setHeader('Access-Control-Expose-Headers', 'X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset, Retry-After');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    const g = await gate(req);
    for (const [k, v] of Object.entries(g.headers)) res.setHeader(k, v);
    if (!g.ok) return res.status(g.status!).json({ error: g.error });
    const p: any = readParams(req);
    if (!p.html) return res.status(400).json({ error: 'Missing "html". Send JSON {html, css?, width?, height?, format?, scale?} via POST or query params via GET.' });
    if (String(p.html).length + String(p.css ?? '').length > 200_000) return res.status(413).json({ error: 'Input too large (200 KB max).' });
    const t0 = performance.now();
    const { body, type } = await renderImage(p);
    const ms = performance.now() - t0;
    res.setHeader('Server-Timing', `render;dur=${Math.round(ms)}`);
    await record(req, { route: 'render', ms, bytes: body.length, format: p.format ?? 'png', status: 200 });
    res.setHeader('Content-Type', type);
    // Same input = same output, so identical GET URLs are cached for a year. The exception is a render that pulls in a remote image: that
    // image can change, so those are re-checked hourly. (POST bodies cannot be edge-cached; use "Get a URL" / GET for cacheable links.)
    const remote = /(?:src|href)\s*=\s*["']?\s*(?:https?:)?\/\/|url\(\s*["']?\s*(?:https?:)?\/\//i.test(String(p.html) + String(p.css ?? ''));
    res.setHeader('Cache-Control', req.method !== 'GET' ? 'no-store' : remote ? 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400' : 'public, max-age=31536000, s-maxage=31536000, immutable');
    res.status(200).send(body);
  } catch (e: any) {
    await record(req, { route: 'render', ms: 0, status: 422 });
    res.status(422).json({ error: String(e?.message ?? e) });
  }
}
