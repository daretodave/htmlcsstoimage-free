import { redis } from '../lib/redis.js';

/** GET /api/count -> { total } : all-time renders by everyone. Edge-cached for 2 s, so polling stays cheap. */
export default async function handler(_req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'public, s-maxage=2, stale-while-revalidate=10');
  if (!redis) return res.status(200).json({ total: null });
  const total = Number((await redis.get('total:renders')) ?? 0);
  res.status(200).json({ total });
}
