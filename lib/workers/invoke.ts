// Who may call a worker, how often, what gets cached, and the run log. Used by api/workers.ts and the MCP tools.
import { redis } from '../redis.js';
import { extractKey, hash, clientIp, requestOrigin, originAllowed } from '../limits.js';
import { readSession } from '../session.js';
import * as store from './store.js';
import { executeWorker, FORMATS, type Outcome } from './run.js';
import { LIMITS } from './types.js';

export type Manager = { sub: string; handle: string; via: 'session' | 'key' };
const fail = (status: number, error: string, code?: string) => Object.assign(new Error(error), { status, code });

/** Management auth: a signed-in session, or a SECRET key that has been claimed by an account (Authorization: Bearer hcf_...). */
export async function manager(req: any): Promise<Manager> {
  const s = readSession(req);
  if (s) return { sub: s.sub, handle: await store.handleFor(s.sub, (s as any).login), via: 'session' };
  const key = extractKey(req);
  if (!key) throw fail(401, 'Sign in at /dashboard, or send a secret key: Authorization: Bearer hcf_...');
  if (key.startsWith('hcf_pk_')) throw fail(403, 'Publishable keys can only call workers. Use a secret key (hcf_...) to manage them.');
  if (!redis) throw fail(503, 'Workers need Redis on this deployment.');
  const meta: any = await redis.hgetall(`key:${hash(key)}`);
  if (!meta?.type) throw fail(401, 'Invalid API key.');
  if (!meta.owner) throw fail(403, 'This key is not attached to an account yet. Sign in at /dashboard and use "Claim a key" (or open the claim link you got when you made it), then try again.', 'unclaimed');
  return { sub: meta.owner, handle: await store.handleFor(meta.owner), via: 'key' };
}

export type Access = { ok: boolean; by?: 'public' | 'owner' | 'key' | 'publishable'; status?: number; error?: string; headers: Record<string, string> };

/** The auth matrix for GET|POST /w/<handle>/<name>.<ext>. Also applies the per-IP and per-owner rate limits. */
export async function authorizeInvoke(req: any, meta: store.Meta): Promise<Access> {
  const key = extractKey(req); const ip = clientIp(req);
  let by: 'public' | 'owner' | 'key' | 'publishable' = 'public';
  // one round trip: the key lookup and the rate-limit counters go out together
  const r = redis!, now = Date.now(), minute = Math.floor(now / 60000), reset = String(Math.ceil((minute + 1) * 60));
  const ipKey = `w:rl:ip:${hash(ip)}:${minute}`, ownKey = `w:rl:own:${meta.owner}:${minute}`;
  const p = r.pipeline(); p.incr(ipKey); p.expire(ipKey, 70); p.incr(ownKey); p.expire(ownKey, 70);
  const [k, out] = await Promise.all([key ? r.hgetall(`key:${hash(key)}`) as Promise<any> : Promise.resolve(null), p.exec()]);
  if (key) {
    if (!k?.type) return { ok: false, status: 401, error: 'Invalid API key.', headers: {} };
    if (!meta.settings.public) {
      if (k.type === 'public') {
        if (!meta.settings.publicKeyAllowed) return { ok: false, status: 403, error: 'This worker does not accept publishable keys. The owner can enable "Allow my publishable key" in its settings.', headers: {} };
        if (k.owner !== meta.owner) return { ok: false, status: 403, error: 'This publishable key does not belong to the worker owner.', headers: {} };
        let origins: string[] = []; try { origins = Array.isArray(k.origins) ? k.origins : JSON.parse(k.origins ?? '[]'); } catch {}
        const origin = requestOrigin(req);
        if (!originAllowed(origin, origins)) return { ok: false, status: 403, error: `This publishable key is not allowed from ${origin ?? 'a request with no Origin/Referer'}. It only works in browsers on: ${origins.join(', ')}.`, headers: {} };
        by = 'publishable';
      } else {
        if (k.owner !== meta.owner) return { ok: false, status: 403, error: 'This key does not belong to the worker owner.', headers: {} };
        by = 'owner';
      }
    } else by = k.type !== 'public' && k.owner === meta.owner ? 'owner' : 'public';
  } else if (!meta.settings.public) {
    return { ok: false, status: 401, error: 'This worker is private. Call it with ?key=hcf_... (or Authorization: Bearer), or ask the owner to make it public.', headers: { 'www-authenticate': 'Bearer realm="hcf-workers"' } };
  }
  // rate limits: per IP (higher for the owner's own secret key); per owner for everybody (public traffic is counted against the owner)
  const ipLimit = by === 'owner' ? 300 : 60, ownLimit = 600;
  const nIp = Number(out[0]), nOwn = Number(out[2]);
  const headers = { 'x-ratelimit-limit': String(ipLimit), 'x-ratelimit-remaining': String(Math.max(0, ipLimit - nIp)), 'x-ratelimit-reset': reset };
  if (nIp > ipLimit) return { ok: false, status: 429, error: `Rate limit exceeded (${ipLimit}/min per client).`, headers: { ...headers, 'retry-after': String(60 - (Math.floor(now / 1000) % 60)) } };
  if (nOwn > ownLimit) return { ok: false, status: 429, error: 'This worker owner is receiving too many requests right now. Try again in a minute.', headers: { ...headers, 'retry-after': '30' } };
  return { ok: true, by, headers };
}

/** Params from ?query and a JSON body, as strings. Throws a 400 for anything odd. */
export function readParams(req: any): Record<string, string> {
  const raw: Record<string, any> = {};
  for (const [k, v] of new URL(req.url, 'http://x').searchParams) if (k !== 'key' && !k.startsWith('__')) raw[k] = v;
  if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) for (const [k, v] of Object.entries(req.body)) if (k !== 'key') raw[k] = v;
  const out: Record<string, string> = {}; let n = 0;
  for (const [k, v] of Object.entries(raw)) {
    if (!/^[A-Za-z0-9_.-]{1,40}$/.test(k)) throw fail(400, `Bad parameter name "${k.slice(0, 20)}": use letters, digits, _ . -`);
    if (++n > 40) throw fail(400, 'Too many parameters (40 max).');
    const s = typeof v === 'string' ? v : typeof v === 'number' || typeof v === 'boolean' ? String(v) : JSON.stringify(v);
    if (s.length > 4000) throw fail(400, `Parameter "${k}" is too long (4000 characters max).`);
    out[k] = s;
  }
  return out;
}

// ---- concurrency: each run can use ~64 MB plus the renderer, so a process only runs a few at once ----
const MAX_ACTIVE = Number(process.env.WORKERS_CONCURRENCY ?? 4);
let active = 0; const waiters: (() => void)[] = [];
async function slot<T>(f: () => Promise<T>): Promise<T> {
  if (active >= MAX_ACTIVE) { if (waiters.length >= 12) throw fail(503, 'The workers runtime is busy. Retry in a few seconds.', 'busy'); await new Promise<void>((ok) => waiters.push(ok)); }
  active++;
  try { return await f(); } finally { active--; waiters.shift()?.(); }
}

export type Reply = { status: number; headers: Record<string, string>; body: Buffer | object; outcome?: Outcome; pending?: Promise<unknown> };

/** Cache lookup -> sandbox run -> cache store -> run log. `by` is who asked (shown in the log). */
/** Start the cache read early (in parallel with authorization). */
export function prefetchCache(meta: store.Meta, ext: string, params: Record<string, string>) {
  const keyHash = meta.settings.cache === 'none' ? '' : store.cacheKey(meta, ext, params);
  return { keyHash, hit: keyHash ? store.cacheGet(meta.id, keyHash).catch(() => null) : Promise.resolve(null) };
}

export async function runCached(meta: store.Meta, o: { params: Record<string, string>; ext: string; by: string; ifNoneMatch?: string; showDetails: boolean; pre?: ReturnType<typeof prefetchCache> }): Promise<Reply> {
  const mode = meta.settings.cache, t0 = performance.now();
  const pre = o.pre ?? prefetchCache(meta, o.ext, o.params), keyHash = pre.keyHash;
  const etag = keyHash ? `"${keyHash.slice(0, 32)}"` : undefined;
  const base: Record<string, string> = { 'x-worker-version': String(meta.version) };
  // the run log is written after the response has been sent (api/workers.ts awaits reply.pending before returning)
  const log = (e: Partial<store.RunLog>) => store.pushLog(meta.id, { t: Date.now(), ms: Math.round(performance.now() - t0), status: 200, cache: 'none', params: Object.keys(o.params), logs: [], version: meta.version, ext: o.ext, by: o.by, ...e }).catch(() => {});

  if (keyHash) {
    const hit = await pre.hit;
    if (hit) {
      const headers = { ...base, 'content-type': hit.t, 'x-cache': 'HIT', 'cache-control': 'public, max-age=31536000, immutable', etag: etag!, 'server-timing': `worker;dur=${Math.round(performance.now() - t0)}` };
      const pending = log({ cache: 'HIT', bytes: Math.floor(hit.b.length * 0.75) });
      if (o.ifNoneMatch && o.ifNoneMatch.split(',').map((x) => x.trim().replace(/^W\//, '')).includes(etag!)) return { status: 304, headers, body: Buffer.alloc(0), pending };
      return { status: 200, headers, body: Buffer.from(hit.b, 'base64'), pending };
    }
  }
  const outcome = await slot(() => executeWorker(meta, { params: o.params, ext: o.ext }));
  if (!outcome.ok) {
    const pending = log({ status: outcome.status, cache: keyHash ? 'MISS' : 'none', logs: outcome.logs, error: outcome.error.slice(0, 500), line: outcome.line });
    const headers = { ...base, 'cache-control': 'no-store', ...(outcome.code === 'claude_quota' ? { 'x-claude-remaining': '0' } : {}) };
    return { status: outcome.status, headers, outcome, pending, body: { error: outcome.error, code: outcome.code ?? outcome.kind, ...(o.showDetails ? { line: outcome.line, column: outcome.column, logs: outcome.logs } : {}) } };
  }
  const headers: Record<string, string> = { ...base, 'content-type': outcome.type, 'server-timing': `worker;dur=${outcome.ms}, cpu;dur=${outcome.cpuMs}` };
  if (outcome.claudeRemaining !== null) headers['x-claude-remaining'] = String(outcome.claudeRemaining);
  let cacheState: store.RunLog['cache'] = 'none';
  if (keyHash) {
    if (outcome.body.length <= LIMITS.maxCacheBytes) {
      const stored = await store.cachePut(meta.id, keyHash, { t: outcome.type, b: outcome.body.toString('base64'), w: outcome.width, h: outcome.height, f: outcome.format }, mode === 'forever' ? undefined : 180 * 86400).catch(() => false);
      cacheState = stored ? 'MISS' : 'skip-large'; headers['x-cache'] = stored ? 'MISS' : 'skip-large';
      if (stored) { headers['cache-control'] = 'public, max-age=31536000, immutable'; headers.etag = etag!; } else headers['cache-control'] = 'no-store';
    } else { cacheState = 'skip-large'; headers['x-cache'] = 'skip-large'; headers['cache-control'] = 'no-store'; }
  } else headers['cache-control'] = 'no-store';
  const pending = log({ cache: cacheState, logs: outcome.logs, bytes: outcome.body.length });
  return { status: 200, headers, body: outcome.body, outcome, pending };
}

export { FORMATS };
