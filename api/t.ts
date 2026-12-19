import { renderImage } from '../lib/render.js';
import { gate } from '../lib/limits.js';
import { record } from '../lib/stats.js';
import { loadTemplate, fillTemplate } from '../lib/templates.js';

export const config = { maxDuration: 30 };
const RESERVED = new Set(['id', 'format', 'width', 'height', 'scale', 'background', 'key', 'fps', 'frameCount', 'duration']);

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type, authorization, x-api-key');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    const q: any = Object.fromEntries(new URL(req.url, 'http://x').searchParams);
    // Gallery thumbnails (the template exactly as saved: only id/format/frameCount/fps, small values) are fixed, edge-cached and cheap, so they do not
    // use the visitor's API allowance: a page with 50 thumbnails would otherwise hit the 30/min limit and show broken images.
    const thumbnail = req.method === 'GET' && Object.keys(q).every((k) => ['id', 'format', 'frameCount', 'fps', '_r'].includes(k))
      && (q.format === undefined || q.format === 'png' || q.format === 'gif') && Number(q.frameCount ?? 0) <= 12 && Number(q.fps ?? 0) <= 12;
    const g: any = thumbnail ? { ok: true, headers: {} } : await gate(req);
    for (const [k, v] of Object.entries(g.headers)) res.setHeader(k, v as string);
    if (!g.ok) return res.status(g.status!).json({ error: g.error });
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const p: any = { ...q, ...body, ...(body.values ?? {}) };
    const id = String(p.id ?? p.template ?? '');
    const t = await loadTemplate(id);
    if (!t) return res.status(404).json({ error: `Template "${id}" not found.` });
    const values: Record<string, string> = {};
    for (const [k, v] of Object.entries({ ...q, ...(body.values ?? {}) })) if (!RESERVED.has(k)) values[k] = String(v);
    const t0 = performance.now();
    const { body: img, type } = await renderImage({
      html: fillTemplate(t.html, values), css: fillTemplate(t.css ?? '', values, true),
      width: p.width ?? t.width, height: p.height ?? t.height, format: p.format ?? t.format, scale: p.scale, background: p.background, fps: p.fps ?? t.fps, frameCount: p.frameCount, duration: p.duration ?? t.duration,
    });
    const ms = performance.now() - t0;
    res.setHeader('Server-Timing', `render;dur=${Math.round(ms)}`);
    await record(req, { route: 'template', ms, bytes: img.length, format: p.format ?? 'png', status: 200, label: id });
    res.setHeader('Content-Type', type);
    res.setHeader('Cache-Control', req.method === 'GET' ? 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800' : 'no-store');
    res.status(200).send(img);
  } catch (e: any) { res.status(422).json({ error: String(e?.message ?? e) }); }
}
