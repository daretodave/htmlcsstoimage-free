import { createHash } from 'node:crypto';
import { redis } from '../lib/redis.js';
import { issueLimit } from '../lib/limits.js';
import { parseIdea, verifyIdea, type Idea } from '../lib/ai.js';

const KEEP = 60;
type Item = { id: string; t: number; by: 'visitor' | 'claude'; mode: 'video' | 'image'; idea: Idea };

const idOf = (mode: string, i: { html: string; css: string }) => createHash('sha256').update(mode + '\n' + i.html + '\n' + i.css).digest('base64url').replace(/[-_]/g, 'x').slice(0, 10);

/**
 * GET  /api/gallery?mode=video|image   -> the shared carousel (newest first), padded with Claude's latest ideas while it is quiet.
 * POST /api/gallery {mode, idea}       -> adds an idea someone just tried. Only ideas the server itself generated and signed are accepted,
 *                                         so visitors cannot put arbitrary content in front of other visitors.
 */
export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (!redis) return res.status(200).json({ items: [] });
  const q = new URL(req.url, 'http://x').searchParams;
  try {
    if (req.method === 'POST') {
      const b = req.body && typeof req.body === 'object' ? req.body : {};
      const mode: 'video' | 'image' = b.mode === 'image' ? 'image' : 'video';
      const raw = b.idea ?? {};
      if (!verifyIdea(mode, raw, String(raw.sig ?? ''))) return res.status(400).json({ error: 'Unknown idea.' });
      const idea = parseIdea(JSON.stringify(raw), mode);
      if (!idea) return res.status(400).json({ error: 'Idea did not validate.' });
      try { await issueLimit(req, 'gal-add', 40); } catch { return res.status(429).json({ error: 'Slow down a little.' }); }
      const id = idOf(mode, idea);
      const isNew = await redis.set(`gal:seen:${id}`, 1, { nx: true, ex: 14 * 86400 });
      if (isNew) {
        const item: Item = { id, t: Date.now(), by: 'visitor', mode, idea };
        const p = redis.pipeline(); p.lpush(`gal:${mode}`, JSON.stringify(item)); p.ltrim(`gal:${mode}`, 0, KEEP - 1); await p.exec();
      }
      return res.status(200).json({ ok: true, id, added: !!isNew });
    }
    const mode: 'video' | 'image' = q.get('mode') === 'image' ? 'image' : 'video';
    res.setHeader('Cache-Control', 'public, s-maxage=20, stale-while-revalidate=60');
    const rows = ((await redis.lrange(`gal:${mode}`, 0, 23)) ?? []) as any[];
    const items: Item[] = rows.map((r) => (typeof r === 'string' ? JSON.parse(r) : r)).filter((r) => r?.idea);
    if (items.length < 9) {
      const last = ((await redis.get<Idea[]>(`ai:sug:${mode}:last`)) ?? []) as Idea[];
      const have = new Set(items.map((i) => i.id));
      last.forEach((idea, n) => { const id = idOf(mode, idea); if (!have.has(id)) { have.add(id); items.push({ id, t: Date.now() - (n + 1) * 3_600_000, by: 'claude', mode, idea }); } });
    }
    res.status(200).json({ items: items.slice(0, 18) });
  } catch (e: any) { res.status(500).json({ error: 'Gallery unavailable.' }); }
}
