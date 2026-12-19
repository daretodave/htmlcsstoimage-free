import { renderLinkCard } from '../lib/linkcard.js';
import { gate } from '../lib/limits.js';
import { record } from '../lib/stats.js';

export const config = { maxDuration: 30 };

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type, authorization, x-api-key');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    const g = await gate(req);
    for (const [k, v] of Object.entries(g.headers)) res.setHeader(k, v);
    if (!g.ok) return res.status(g.status!).json({ error: g.error });
    const p: any = { ...Object.fromEntries(new URL(req.url, 'http://x').searchParams), ...(req.body && typeof req.body === 'object' ? req.body : {}) };
    if (!p.url) return res.status(400).json({ error: 'Missing "url". Example: /api/url?url=https://example.com' });
    const target = /^https?:\/\//i.test(p.url) ? p.url : 'https://' + p.url;
    const t0 = performance.now();
    const { body, type, info } = await renderLinkCard(target, { width: Number(p.width) || 1200, height: Number(p.height) || 630, theme: p.theme, layout: p.layout, format: p.format === 'svg' ? 'svg' : 'png', scale: Number(p.scale) || 1 });
    const ms = performance.now() - t0;
    res.setHeader('Server-Timing', `render;dur=${Math.round(ms)}`);
    await record(req, { route: 'url', ms, bytes: body.length, format: p.format ?? 'png', status: 200, label: info.host });
    res.setHeader('Content-Type', type);
    res.setHeader('X-Page-Title', encodeURIComponent(info.title));
    res.setHeader('Cache-Control', req.method === 'GET' ? 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400' : 'no-store');
    res.status(200).send(body);
  } catch (e: any) { res.status(422).json({ error: String(e?.message ?? e) }); }
}
