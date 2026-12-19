import { createHash, randomBytes } from 'node:crypto';
import { Ratelimit } from '@upstash/ratelimit';
import { redis } from './redis.js';

export const LIMITS = { anon: 30, key: 300, publicKey: 120, publicKeyPerIp: 60 } as const; // requests per minute

const make = (n: number, prefix: string, window: `${number} ${'s' | 'm' | 'h'}` = '1 m') =>
  redis ? new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(n, window), prefix, analytics: false }) : null;

const anon = make(LIMITS.anon, 'rl:anon');
const keyed = make(LIMITS.key, 'rl:key');
const pub = make(LIMITS.publicKey, 'rl:pk');
const pubIp = make(LIMITS.publicKeyPerIp, 'rl:pkip');
const issue = make(5, 'rl:issue', '1 h');

export const hash = (k: string) => createHash('sha256').update(k).digest('hex');
const isPublicKey = (k: string) => k.startsWith('hcf_pk_');

export function extractKey(req: any): string | undefined {
  const h = req.headers?.authorization?.replace(/^Bearer\s+/i, '') || req.headers?.['x-api-key'];
  const q = new URL(req.url, 'http://x').searchParams.get('key');
  return (h || q || undefined) as string | undefined;
}

export const clientIp = (req: any): string =>
  String(req.headers?.['x-forwarded-for'] ?? req.socket?.remoteAddress ?? 'unknown').split(',')[0].trim();

/** Browser origin of the request: Origin header, else the Referer's origin (what <img> tags send). */
export function requestOrigin(req: any): string | null {
  const o = req.headers?.origin;
  if (o && o !== 'null') return String(o).toLowerCase();
  try { return req.headers?.referer ? new URL(req.headers.referer).origin.toLowerCase() : null; } catch { return null; }
}

/** Pattern: https://app.example.com | https://*.example.com | http://localhost:* */
export function originAllowed(origin: string | null, patterns: string[]): boolean {
  if (!origin) return false;
  return patterns.some((p) => {
    const re = new RegExp('^' + p.toLowerCase().replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\\\.\*|\*/g, (m) => (m === '*' ? '[^/:.]+' : m)) + '$');
    return re.test(origin);
  });
}

export type Gate = { ok: boolean; status?: number; error?: string; headers: Record<string, string> };

const rl = (limit: number, r: any) => ({ 'X-RateLimit-Limit': String(limit), 'X-RateLimit-Remaining': String(r.remaining), 'X-RateLimit-Reset': String(Math.ceil(r.reset / 1000)) });
const retry = (r: any) => String(Math.max(1, Math.ceil((r.reset - Date.now()) / 1000)));

/** Applies per-key or per-IP limits. Open (no limits) when Redis isn't configured. `secretOnly` rejects publishable keys. */
export async function gate(req: any, opts: { secretOnly?: boolean } = {}): Promise<Gate> {
  if (!redis || !anon || !keyed || !pub || !pubIp) return { ok: true, headers: {} };
  const key = extractKey(req);
  const ip = clientIp(req);

  if (key && isPublicKey(key)) {
    if (opts.secretOnly) return { ok: false, status: 403, error: 'Publishable keys (hcf_pk_) can only render images. Use a secret key for this endpoint.', headers: {} };
    const meta: any = await redis.hgetall(`key:${hash(key)}`);
    if (!meta?.type) return { ok: false, status: 401, error: 'Invalid API key.', headers: {} };
    let origins: string[] = [];
    try { origins = Array.isArray(meta.origins) ? meta.origins : JSON.parse(meta.origins ?? '[]'); } catch {}
    const origin = requestOrigin(req);
    if (!originAllowed(origin, origins)) return { ok: false, status: 403, error: `This publishable key is not allowed from ${origin ?? 'a request with no Origin/Referer'}. It only works in browsers on: ${origins.join(', ')}. Server-side? Use a secret key.`, headers: {} };
    const [a, b] = await Promise.all([pub.limit(hash(key)), pubIp.limit(hash(key) + ':' + ip)]);
    const bad = !a.success ? a : !b.success ? b : null;
    const headers = rl(LIMITS.publicKey, a);
    if (bad) return { ok: false, status: 429, error: 'Rate limit exceeded for this publishable key.', headers: { ...headers, 'Retry-After': retry(bad) } };
    return { ok: true, headers };
  }

  let limiter = anon, id = ip, limit: number = LIMITS.anon;
  if (key) {
    if (!(await redis.exists(`key:${hash(key)}`))) return { ok: false, status: 401, error: 'Invalid API key.', headers: {} };
    limiter = keyed; id = hash(key); limit = LIMITS.key;
  }
  const r = await limiter.limit(id);
  const headers = rl(limit, r);
  if (!r.success) return { ok: false, status: 429, error: `Rate limit exceeded (${limit}/min). ${key ? '' : 'Get a free API key for ' + LIMITS.key + '/min.'}`.trim(), headers: { ...headers, 'Retry-After': retry(r) } };
  return { ok: true, headers };
}

const ORIGIN_RE = /^https?:\/\/(\*\.)?[a-z0-9][a-z0-9.-]*(:(\d{1,5}|\*))?$/i;

export async function issueKey(req: any, email: string | undefined, opts: { type?: 'secret' | 'public'; origins?: string[] } = {}) {
  if (!redis || !issue) throw new Error('API keys are not enabled on this deployment.');
  if (email && (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 200)) throw new Error('That email looks invalid (it is optional, you can leave it out).');
  const isPub = opts.type === 'public';
  let origins: string[] = [];
  if (isPub) {
    origins = (opts.origins ?? []).map((o) => String(o).trim().replace(/\/$/, '').toLowerCase()).filter(Boolean);
    if (!origins.length || origins.length > 10) throw new Error('Publishable keys need 1-10 allowed origins, e.g. https://myapp.com or https://*.myapp.com');
    for (const o of origins) if (!ORIGIN_RE.test(o)) throw new Error(`Bad origin "${o}". Use https://host, https://*.host or http://localhost:*. A bare * is not allowed.`);
  }
  const r = await issue.limit(clientIp(req));
  if (!r.success) throw new Error('Too many keys requested from this network. Try again later.');
  const key = (isPub ? 'hcf_pk_' : 'hcf_') + randomBytes(24).toString('base64url');
  const claimCode = 'hcf_cl_' + randomBytes(18).toString('base64url');
  const fields: Record<string, string | number> = { created: Date.now(), type: isPub ? 'public' : 'secret', hint: key.slice(0, isPub ? 11 : 8) + '…' + key.slice(-4), cl: hash(claimCode) };
  if (email) fields.email = email.toLowerCase();
  if (isPub) fields.origins = JSON.stringify(origins);
  let token: string | undefined;
  if (isPub) { token = 'hcf_mt_' + randomBytes(24).toString('base64url'); fields.mt = hash(token); await redis.set(`mt:${hash(token)}`, hash(key)); }
  await redis.hset(`key:${hash(key)}`, fields);
  await redis.set(`claim:${hash(claimCode)}`, hash(key), { ex: 30 * 86400 });
  return { key, origins, token, claimCode }; // shown once; only hashes are stored
}

/** Manage a publishable key with its private management token (the key itself is public, so it can't be the credential). */
export async function manageKey(token: string, action: 'revoke' | 'origins', origins?: string[]) {
  if (!redis) throw new Error('API keys are not enabled on this deployment.');
  const keyHash = await redis.get<string>(`mt:${hash(token ?? '')}`);
  if (!keyHash) throw new Error('Invalid management token.');
  if (action === 'revoke') { await redis.del(`key:${keyHash}`, `mt:${hash(token)}`); return { revoked: true }; }
  const list = (origins ?? []).map((o) => String(o).trim().replace(/\/$/, '').toLowerCase()).filter(Boolean);
  if (!list.length || list.length > 10 || list.some((o) => !ORIGIN_RE.test(o))) throw new Error('Provide 1-10 valid origins.');
  await redis.hset(`key:${keyHash}`, { origins: JSON.stringify(list) });
  return { origins: list };
}

/** Generic per-IP hourly cap for write endpoints. */
const caps = new Map<string, Ratelimit>();
export async function issueLimit(req: any, name: string, perHour: number) {
  if (!redis) return;
  if (!caps.has(name)) caps.set(name, new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(perHour, '1 h'), prefix: `rl:${name}` }));
  const r = await caps.get(name)!.limit(clientIp(req));
  if (!r.success) throw new Error('Too many requests from this network. Try again later.');
}
