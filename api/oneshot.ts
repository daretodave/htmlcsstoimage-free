import { aiEnabled } from '../lib/ai.js';
import { streamOneShot, checkPrompt, parseOneShot } from '../lib/oneshot.js';
import { redis } from '../lib/redis.js';
import { gate, issueLimit, extractKey } from '../lib/limits.js';

export const config = { maxDuration: 60 };
const dayKey = () => new Date().toISOString().slice(0, 10).replace(/\D/g, '');

/**
 * POST /api/oneshot {prompt, mode}  (Authorization: Bearer <free key>)  ->  NDJSON stream:
 *   {d: "text delta"} ... then {done:true, html, css}  or  {error}
 * Needs a (free) key so usage is attributable; limited per visitor and by the shared daily AI budget.
 */
export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type, authorization, x-api-key');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST {prompt, mode}' });
  if (!aiEnabled()) return res.status(503).json({ error: 'Claude one-shot is not enabled on this deployment.' });
  if (!extractKey(req)) return res.status(401).json({ error: 'Make a free token first (the Try it out button does it for you).' });
  const g = await gate(req, { secretOnly: true });
  if (!g.ok) return res.status(g.status!).json({ error: g.error });

  const b = req.body && typeof req.body === 'object' ? req.body : {};
  const mode: 'image' | 'video' = b.mode === 'video' ? 'video' : 'image';
  const bad = checkPrompt(b.prompt);
  if (bad) return res.status(400).json({ error: bad });

  res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
  res.setHeader('X-Accel-Buffering', 'no');
  const send = (o: unknown) => res.write(JSON.stringify(o) + '\n');
  try {
    if (redis) {
      try { await issueLimit(req, 'oneshot', 14); } catch { send({ error: 'That is a lot of one-shots. A few per hour per visitor, try again soon.' }); return res.end(); }
      const used = await redis.incr(`ai:day:${dayKey()}`);
      if (used === 1) await redis.expire(`ai:day:${dayKey()}`, 2 * 86400);
      if (used > Number(process.env.AI_DAILY_CAP ?? 400)) { send({ error: 'Claude is resting for today. Back tomorrow!' }); return res.end(); }
    }
    let final = '';
    for await (const ev of streamOneShot(String(b.prompt).trim(), mode)) {
      if (ev.d) send({ d: ev.d });
      if (ev.final != null) final = ev.final;
      if (ev.usage && redis) { const p = redis.pipeline(); p.hincrby(`ai:tok:${dayKey()}`, 'in', ev.usage.input_tokens ?? 0); p.hincrby(`ai:tok:${dayKey()}`, 'out', ev.usage.output_tokens ?? 0); p.hincrby(`ai:tok:${dayKey()}`, 'calls', 1); p.expire(`ai:tok:${dayKey()}`, 30 * 86400); await p.exec(); }
    }
    const ok = parseOneShot(final, mode);
    if (!ok) send({ error: 'Claude\'s answer could not be used. Try rewording.' });
    else send({ done: true, mode, ...ok });
  } catch (e: any) {
    send({ error: 'One-shot is unavailable right now.' });
    console.error('oneshot failed:', e?.status ?? '', e?.message ?? e);
  }
  res.end();
}
