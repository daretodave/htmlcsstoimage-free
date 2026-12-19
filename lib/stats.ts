import { redis } from './redis.js';
import { extractKey, hash } from './limits.js';

export const BUCKETS = [25, 50, 100, 200, 400, 800, 1600, 3200, 6400];
const bucketOf = (ms: number) => BUCKETS.find((b) => ms <= b) ?? 'inf';
const geoOf = (req: any) => {
  let city = ''; try { city = decodeURIComponent(String(req.headers?.['x-vercel-ip-city'] ?? '')); } catch {}
  return { cc: String(req.headers?.['x-vercel-ip-country'] ?? 'XX').slice(0, 2), city: city.slice(0, 60), region: String(req.headers?.['x-vercel-ip-country-region'] ?? '').slice(0, 8) };
};
const hourKey = (d: Date) => d.toISOString().slice(0, 13).replace(/\D/g, '');

/** Records one render: global hourly histogram + country count, plus per-key history. Stores country/city, never the IP. */
export async function record(req: any, e: { route: string; ms: number; bytes?: number; format?: string; status: number; label?: string }) {
  if (!redis) return;
  try {
    const now = new Date(), hh = hourKey(now), dd = hh.slice(0, 8), g = geoOf(req), ms = Math.round(e.ms);
    const p = redis.pipeline();
    // A Worker run is timed end to end (sandbox, network, sometimes Claude), so it is NOT a render time: it stays out of the speed histogram, the
    // per-key history and the dashboard. It still counts as one render on the home-page counter, but adds no "time spent rendering".
    const worker = e.route === 'worker' || e.route === 'demo';
    if (!worker) {
      const hk = `stat:h:${hh}`;
      p.hincrby(hk, 'n', 1); p.hincrby(hk, 'ms', ms); p.hincrby(hk, 'b' + bucketOf(ms), 1); if (e.status >= 400) p.hincrby(hk, 'err', 1); p.expire(hk, 8 * 86400);
    }
    if (e.status < 400) { p.incr('total:renders'); if (!worker) p.incrby('total:ms', Math.max(0, ms)); } // all-time counters shown live on the home page
    if (!worker) { const ck = `stat:c:${dd}`; p.hincrby(ck, g.cc, 1); p.expire(ck, 8 * 86400); }
    const key = extractKey(req);
    if (key && e.status < 400 && !worker) {
      const hl = `hist:${hash(key)}`;
      p.lpush(hl, JSON.stringify({ t: now.getTime(), route: e.route, ms, bytes: e.bytes ?? 0, fmt: e.format ?? '', cc: g.cc, city: g.city, label: (e.label ?? '').slice(0, 60) }));
      p.ltrim(hl, 0, 499); p.expire(hl, 30 * 86400);
    }
    await p.exec();
  } catch { /* stats must never break a render */ }
}

const quantile = (h: Record<string, number>, n: number, q: number) => {
  let c = 0; const target = n * q;
  for (const b of [...BUCKETS, 'inf']) { c += Number(h['b' + b] ?? 0); if (c >= target) return b === 'inf' ? 12800 : (b as number); }
  return 0;
};

/** Public aggregate: last 24 hourly buckets + today's top countries. */
export async function serviceStats() {
  if (!redis) return { enabled: false, hours: [], countries: [], total24h: 0, p50: 0, p95: 0 };
  const hours: Date[] = []; for (let i = 23; i >= 0; i--) hours.push(new Date(Date.now() - i * 3600_000));
  const p = redis.pipeline(); hours.forEach((d) => p.hgetall(`stat:h:${hourKey(d)}`)); p.hgetall(`stat:c:${hourKey(new Date()).slice(0, 8)}`);
  const res: any[] = await p.exec();
  const countries = Object.entries(res.pop() ?? {}).map(([cc, n]) => ({ cc, n: Number(n) })).sort((a, b) => b.n - a.n).slice(0, 10);
  const agg: Record<string, number> = {}; let total = 0;
  const out = hours.map((d, i) => {
    const h: Record<string, number> = res[i] ?? {}; const n = Number(h.n ?? 0); total += n;
    for (const [k, v] of Object.entries(h)) agg[k] = (agg[k] ?? 0) + Number(v);
    return { t: d.toISOString().slice(0, 13) + ':00:00Z', n, err: Number(h.err ?? 0), avg: n ? Math.round(Number(h.ms ?? 0) / n) : null, p50: n ? quantile(h, n, 0.5) : null, p95: n ? quantile(h, n, 0.95) : null };
  });
  return { enabled: true, hours: out, countries, total24h: total, p50: total ? quantile(agg, total, 0.5) : 0, p95: total ? quantile(agg, total, 0.95) : 0, errors24h: agg.err ?? 0 };
}
