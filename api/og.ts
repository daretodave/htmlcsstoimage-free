import { renderImage } from '../lib/render.js';
import { ogHtml } from '../lib/og.js';
import { redis } from '../lib/redis.js';

export const config = { maxDuration: 15 };

/** GET /og-live.png -> the social preview card with the live render count. Cached 5 min at the edge. */
export default async function handler(_req: any, res: any) {
  let total: number | null = null;
  try { if (redis) total = Number((await redis.get('total:renders')) ?? 0); } catch {}
  try {
    const { body } = await renderImage({ html: ogHtml(total), width: 1200, height: 630 });
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300, stale-while-revalidate=3600');
    res.status(200).send(body);
  } catch (e: any) { res.status(500).json({ error: String(e?.message ?? e) }); }
}
