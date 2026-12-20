import { getState, ping, edit, validId, LiveError } from '../lib/live.js';
import { clientIp } from '../lib/limits.js';

export const config = { maxDuration: 10 };

/**
 * The shared hero card on the home page.
 *   GET  /api/live                       -> { v, html, css, by, at, what, here, feed[], now }   (edge-cached for 1 s, so any number of viewers is cheap)
 *   POST /api/live {action:"ping", id}   -> { here, you }                                        (presence, every ~12 s while the card is on screen)
 *   POST /api/live {id, html, css, base} -> { card, conflict }                                   (publish an edit)
 *   POST /api/live {id, restore: n}      -> { card, conflict }                                   (restore version n; 0 = the starting card)
 */
export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'GET') {
      const s = await getState();
      res.setHeader('Cache-Control', 'public, s-maxage=1, stale-while-revalidate=4');
      return res.status(200).json({ ...s.card, here: s.here, feed: s.feed, now: s.now });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'GET or POST only.' });
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    if (!validId(b.id)) return res.status(400).json({ error: 'Missing visitor id.' });
    res.setHeader('Cache-Control', 'no-store');
    if (b.action === 'ping') return res.status(200).json(await ping(b.id));
    const r = await edit(clientIp(req), b.id, b);
    return res.status(200).json(r);
  } catch (e: any) {
    if (e instanceof LiveError) return res.status(e.status).json({ error: e.message });
    if (e?.message === 'off') return res.status(503).json({ error: 'Live card is not available right now.', off: true });
    return res.status(500).json({ error: 'Something went wrong.' });
  }
}
