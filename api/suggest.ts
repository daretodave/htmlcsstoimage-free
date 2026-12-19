import { aiEnabled, streamIdeas, signIdea, type Idea } from '../lib/ai.js';
import { redis } from '../lib/redis.js';
import { issueLimit } from '../lib/limits.js';

export const config = { maxDuration: 60 };

const hourKey = () => new Date().toISOString().slice(0, 13).replace(/\D/g, '');
const dayKey = () => new Date().toISOString().slice(0, 10).replace(/\D/g, '');

/**
 * GET /api/suggest?mode=video|image[&fresh=1]  ->  application/x-ndjson, one idea per line, streamed.
 * Cost control: results are cached per hour and shared by all visitors; fresh generations are capped per IP and per day.
 */
export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-store');
  const q = new URL(req.url, 'http://x').searchParams;
  const mode = q.get('mode') === 'image' ? 'image' : 'video';
  const fresh = q.get('fresh') === '1';
  if (!aiEnabled()) return res.status(503).json({ error: 'AI ideas are not enabled on this deployment.' });

  res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
  res.setHeader('X-Accel-Buffering', 'no');
  const send = (o: unknown) => res.write(JSON.stringify(o) + '\n');
  const sendIdea = (i: Idea) => send({ idea: { ...i, sig: signIdea(mode, i) } });

  const ckey = `ai:sug:${mode}:${hourKey()}`, lastKey = `ai:sug:${mode}:last`;
  try {
    if (redis && !fresh) {
      const hit = (await redis.get<Idea[]>(ckey)) ?? null;
      if (hit?.length) { res.setHeader('X-Cache', 'HIT'); for (const i of hit) sendIdea(i); send({ done: true, cached: true }); return res.end(); }
    }
    // a model call is needed: enforce limits
    if (redis) {
      try { await issueLimit(req, fresh ? 'ai-fresh' : 'ai-miss', fresh ? 6 : 10); } catch { send({ error: 'Easy there: a few idea refreshes per hour per visitor.' }); return res.end(); }
      const used = await redis.incr(`ai:day:${dayKey()}`);
      if (used === 1) await redis.expire(`ai:day:${dayKey()}`, 2 * 86400);
      const cap = Number(process.env.AI_DAILY_CAP ?? 400);
      if (used > cap) {
        const last = (await redis.get<Idea[]>(lastKey)) ?? null;
        if (last?.length) { for (const i of last) sendIdea(i); send({ done: true, cached: true, note: 'daily AI budget reached, showing the latest ideas' }); return res.end(); }
        send({ error: 'AI ideas are resting for today. Back tomorrow!' }); return res.end();
      }
    }
    res.setHeader('X-Cache', 'MISS');
    const seed = fresh ? Math.floor(Math.random() * 1000) : 0;
    const got: Idea[] = [];
    for await (const idea of streamIdeas(mode, seed)) { got.push(idea); sendIdea(idea); }
    if (!got.length) send({ error: 'The model did not return usable ideas. Try again.' });
    else {
      send({ done: true });
      if (redis && !fresh) { await redis.set(ckey, got, { ex: 3600 }); await redis.set(lastKey, got, { ex: 7 * 86400 }); }
      const u: any = (streamIdeas as any).lastUsage;
      if (redis && u) { const p = redis.pipeline(); p.hincrby(`ai:tok:${dayKey()}`, 'in', u.input_tokens ?? 0); p.hincrby(`ai:tok:${dayKey()}`, 'out', u.output_tokens ?? 0); p.hincrby(`ai:tok:${dayKey()}`, 'calls', 1); p.expire(`ai:tok:${dayKey()}`, 30 * 86400); await p.exec(); }
    }
  } catch (e: any) {
    send({ error: 'Ideas are unavailable right now.' });
    console.error('suggest failed:', e?.status ?? '', e?.message ?? e);
  }
  res.end();
}
