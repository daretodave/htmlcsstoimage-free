import { createHash, randomBytes } from 'node:crypto';
import { Ratelimit } from '@upstash/ratelimit';
import { redis } from './redis.js';

export const LIMITS = { anon: 30, key: 300 } as const; // requests per minute

const make = (n: number, prefix: string, window: `${number} ${'s' | 'm' | 'h'}` = '1 m') =>
  redis ? new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(n, window), prefix, analytics: false }) : null;

const anon = make(LIMITS.anon, 'rl:anon');
const keyed = make(LIMITS.key, 'rl:key');
const issue = make(5, 'rl:issue', '1 h');

const hash = (k: string) => createHash('sha256').update(k).digest('hex');

export function extractKey(req: any): string | undefined {
  const h = req.headers?.authorization?.replace(/^Bearer\s+/i, '') || req.headers?.['x-api-key'];
  const q = new URL(req.url, 'http://x').searchParams.get('key');
  return (h || q || undefined) as string | undefined;
}

export const clientIp = (req: any): string =>
  String(req.headers?.['x-forwarded-for'] ?? req.socket?.remoteAddress ?? 'unknown').split(',')[0].trim();

export type Gate = { ok: boolean; status?: number; error?: string; headers: Record<string, string> };

/** Applies per-key or per-IP limits. Open (no limits) when Redis isn't configured. */
export async function gate(req: any): Promise<Gate> {
  if (!redis || !anon || !keyed) return { ok: true, headers: {} };
  const key = extractKey(req);
  let limiter = anon, id = clientIp(req), limit: number = LIMITS.anon;
  if (key) {
    const owner = await redis.exists(`key:${hash(key)}`);
    if (!owner) return { ok: false, status: 401, error: 'Invalid API key.', headers: {} };
    limiter = keyed; id = hash(key); limit = LIMITS.key;
  }
  const r = await limiter.limit(id);
  const headers = { 'X-RateLimit-Limit': String(limit), 'X-RateLimit-Remaining': String(r.remaining), 'X-RateLimit-Reset': String(Math.ceil(r.reset / 1000)) };
  if (!r.success) return { ok: false, status: 429, error: `Rate limit exceeded (${limit}/min). ${key ? '' : 'Get a free API key for ' + LIMITS.key + '/min.'}`.trim(), headers: { ...headers, 'Retry-After': String(Math.max(1, Math.ceil((r.reset - Date.now()) / 1000))) } };
  return { ok: true, headers };
}

export async function issueKey(req: any, email: string) {
  if (!redis || !issue) throw new Error('API keys are not enabled on this deployment.');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 200) throw new Error('Enter a valid email.');
  const r = await issue.limit(clientIp(req));
  if (!r.success) throw new Error('Too many keys requested from this network. Try again later.');
  const key = 'hcf_' + randomBytes(24).toString('base64url');
  await redis.hset(`key:${hash(key)}`, { email: email.toLowerCase(), created: Date.now() });
  return key; // shown once; only the hash is stored
}

/** Generic per-IP hourly cap for write endpoints. */
const caps = new Map<string, Ratelimit>();
export async function issueLimit(req: any, name: string, perHour: number) {
  if (!redis) return;
  if (!caps.has(name)) caps.set(name, new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(perHour, '1 h'), prefix: `rl:${name}` }));
  const r = await caps.get(name)!.limit(clientIp(req));
  if (!r.success) throw new Error('Too many requests from this network. Try again later.');
}
