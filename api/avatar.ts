import { redis } from '../lib/redis.js';
import { avatarSvg } from '../lib/avatar.js';

/** GET /sumi-live.svg -> the dancing Sumi with live render count + total render time.
 *  Sent no-cache so GitHub's image proxy re-fetches on each README view (same trick the badge services use). */
export default async function handler(_req: any, res: any) {
  let renders: number | null = null, ms: number | null = null;
  try { if (redis) { const [a, b] = await Promise.all([redis.get('total:renders'), redis.get('total:ms')]); renders = Number(a ?? 0); ms = Number(b ?? 0); } } catch {}
  res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.status(200).send(avatarSvg(renders, ms));
}
