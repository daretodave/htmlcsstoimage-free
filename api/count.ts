import { redis } from '../lib/redis.js';

/** GET /api/count -> { total, ms } : all-time renders by everyone, and the total time spent rendering them. Edge-cached for 2 s, so polling stays cheap. */
export default async function handler(_req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'public, s-maxage=2, stale-while-revalidate=10');
  if (!redis) return res.status(200).json({ total: null });
  const [total, ms] = await Promise.all([redis.get('total:renders'), redis.get('total:ms')]);
  res.status(200).json({ total: Number(total ?? 0), ms: Number(ms ?? 0) });
}
