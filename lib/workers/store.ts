// Redis storage for Workers. Every key starts with "w:". Nothing here ever returns a secret value to a caller.
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes, createHash } from 'node:crypto';
import { redis } from '../redis.js';
import { HANDLE_RE } from '../people.js';
import { compileWorker } from './compile.js';
import { LIMITS } from './types.js';

export type Settings = { cache: 'none' | 'input' | 'forever'; public: boolean; publicKeyAllowed: boolean };
export type Meta = { id: string; name: string; owner: string; handle: string; version: number; created: number; updated: number; bytes: number; settings: Settings; forkedFrom?: string };
export type Code = { source: string; js: string };
export type VersionInfo = { version: number; at: number; bytes: number; note?: string };

export const NAME_RE = /^[a-z0-9][a-z0-9-]{0,38}$/;
export const SECRET_RE = /^[A-Z][A-Z0-9_]{0,39}$/;
const DAY = 86400;
const R = () => { if (!redis) throw Object.assign(new Error('Workers need Redis (UPSTASH_REDIS_REST_URL / _TOKEN) on this deployment.'), { status: 503 }); return redis; };
export const workersEnabled = () => !!redis;
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const bad = (message: string, status = 400) => Object.assign(new Error(message), { status });

export const defaultSettings = (): Settings => ({ cache: 'none', public: false, publicKeyAllowed: false });
export function cleanSettings(s: any, base: Settings = defaultSettings()): Settings {
  const out = { ...base };
  if (s && typeof s === 'object') {
    if (s.cache !== undefined) { if (!['none', 'input', 'forever'].includes(s.cache)) throw bad('cache must be none, input or forever.'); out.cache = s.cache; }
    if (s.public !== undefined) out.public = !!s.public;
    if (s.publicKeyAllowed !== undefined) out.publicKeyAllowed = !!s.publicKeyAllowed;
  }
  return out;
}

// ---------- handles & lookup ----------
/** The public handle of an account: its GitHub login, else user-<first 6 of the account id>. First account to use a handle keeps it. */
export async function handleFor(sub: string, login?: string): Promise<string> {
  const r = R();
  const l = String(login ?? (await r.hget<string>(`acct:${sub}`, 'login')) ?? '').toLowerCase();
  const handle = HANDLE_RE.test(l) ? l : 'user-' + String(sub).slice(0, 6);
  const got = await r.set(`w:handle:${handle}`, sub, { nx: true });
  if (got !== 'OK' && (await r.get<string>(`w:handle:${handle}`)) !== sub) throw bad(`The handle "${handle}" already belongs to another account.`, 409);
  return handle;
}
export async function ownerOfHandle(handle: string) { return HANDLE_RE.test(handle) ? await R().get<string>(`w:handle:${handle}`) : null; }

export async function getById(id: string): Promise<Meta | null> {
  if (!/^[a-z0-9]{10,20}$/.test(id)) return null;
  return ((await R().get(`w:id:${id}`)) as Meta | null) ?? null;
}
export async function getByName(owner: string, name: string): Promise<Meta | null> {
  const id = await R().hget<string>(`w:own:${owner}`, name);
  return id ? getById(String(id)) : null;
}
export async function resolve(handle: string, name: string): Promise<Meta | null> {
  if (!HANDLE_RE.test(handle) || !NAME_RE.test(name)) return null;
  // the ref key holds the whole record (denormalised copy of w:id:<id>) so a call costs one read, not two
  const v: any = await R().get(`w:ref:${handle}/${name}`);
  return v && typeof v === 'object' ? (v as Meta) : v ? getById(String(v)) : null;
}
export async function listWorkers(owner: string): Promise<Meta[]> {
  const r = R(); const m = ((await r.hgetall(`w:own:${owner}`)) ?? {}) as Record<string, string>;
  const ids = Object.values(m); if (!ids.length) return [];
  const p = r.pipeline(); ids.forEach((id) => p.get(`w:id:${id}`));
  return ((await p.exec()) as (Meta | null)[]).filter(Boolean).sort((a, b) => b!.updated - a!.updated) as Meta[];
}
export async function getCode(id: string, version: number): Promise<Code | null> { return ((await R().get(`w:code:${id}:${version}`)) as Code | null) ?? null; }
export async function listVersions(id: string): Promise<VersionInfo[]> { return (((await R().lrange(`w:vers:${id}`, 0, LIMITS.versionsKept - 1)) ?? []) as any[]).map((x) => (typeof x === 'string' ? JSON.parse(x) : x)); }

// ---------- deploy ----------
/** Create or update (a new version) a worker. Throws CompileError (with line numbers) for bad source. */
export async function deploy(who: { sub: string; handle: string }, input: { name: string; source: string; settings?: any; note?: string; forkedFrom?: string }): Promise<{ meta: Meta; created: boolean; js: string }> {
  const r = R();
  const name = String(input.name ?? '').toLowerCase();
  if (!NAME_RE.test(name)) throw bad('Name: 1-39 characters, lowercase letters, digits and dashes, starting with a letter or digit.');
  const js = compileWorker(input.source);
  const code: Code = { source: input.source, js };
  const bytes = Buffer.byteLength(input.source);
  const existing = await getByName(who.sub, name);
  const now = Date.now();
  if (existing) {
    const version = existing.version + 1;
    const meta: Meta = { ...existing, version, updated: now, bytes, settings: cleanSettings(input.settings, existing.settings) };
    const p = r.pipeline();
    p.set(`w:code:${meta.id}:${version}`, code);
    p.set(`w:id:${meta.id}`, meta); p.set(`w:ref:${meta.handle}/${meta.name}`, meta);
    p.lpush(`w:vers:${meta.id}`, { version, at: now, bytes, note: String(input.note ?? '').slice(0, 80) || undefined });
    p.ltrim(`w:vers:${meta.id}`, 0, LIMITS.versionsKept - 1);
    await p.exec();
    await dropOldVersions(meta.id, version);
    await cacheClear(meta.id);
    return { meta, created: false, js };
  }
  if ((await r.hlen(`w:own:${who.sub}`)) >= LIMITS.maxWorkers) throw bad(`Worker limit reached (${LIMITS.maxWorkers}). Delete one first.`, 403);
  const id = randomBytes(8).toString('hex').slice(0, 12);
  if ((await r.hsetnx(`w:own:${who.sub}`, name, id)) !== 1) throw bad('That name is taken. Try again.', 409);
  const meta: Meta = { id, name, owner: who.sub, handle: who.handle, version: 1, created: now, updated: now, bytes, settings: cleanSettings(input.settings), ...(input.forkedFrom ? { forkedFrom: input.forkedFrom } : {}) };
  const p = r.pipeline();
  p.set(`w:code:${id}:1`, code); p.set(`w:id:${id}`, meta); p.set(`w:ref:${who.handle}/${name}`, meta);
  p.lpush(`w:vers:${id}`, { version: 1, at: now, bytes, note: String(input.note ?? '').slice(0, 80) || 'created' });
  await p.exec();
  return { meta, created: true, js };
}
async function dropOldVersions(id: string, current: number) {
  const kept = new Set((await listVersions(id)).map((v) => v.version));
  const stale: string[] = []; for (let v = Math.max(1, current - LIMITS.versionsKept - 20); v <= current; v++) if (!kept.has(v)) stale.push(`w:code:${id}:${v}`);
  if (stale.length) await R().del(...stale);
}
export async function updateSettings(meta: Meta, s: any): Promise<Meta> {
  const next: Meta = { ...meta, settings: cleanSettings(s, meta.settings), updated: Date.now() };
  const p = R().pipeline(); p.set(`w:id:${meta.id}`, next); p.set(`w:ref:${meta.handle}/${meta.name}`, next); await p.exec();
  return next;
}
/** Rollback = deploy an old version's code as a NEW version (history is never rewritten). */
export async function rollback(who: { sub: string; handle: string }, meta: Meta, version: number) {
  const old = await getCode(meta.id, version);
  if (!old) throw bad('That version is no longer available.', 404);
  return deploy(who, { name: meta.name, source: old.source, note: `rollback to v${version}` });
}
export async function remove(meta: Meta) {
  const r = R();
  const keys = [`w:id:${meta.id}`, `w:ref:${meta.handle}/${meta.name}`, `w:vers:${meta.id}`, `w:sec:${meta.id}`, `w:logs:${meta.id}`, `w:kv:${meta.id}`];
  for (let v = 1; v <= meta.version; v++) keys.push(`w:code:${meta.id}:${v}`);
  await cacheClear(meta.id);
  await r.hdel(`w:own:${meta.owner}`, meta.name);
  for (let i = 0; i < keys.length; i += 100) await r.del(...keys.slice(i, i + 100));
}

// ---------- secrets (AES-256-GCM, key derived from SESSION_SECRET with HKDF; never returned by any API) ----------
const encKey = () => {
  const s = process.env.SESSION_SECRET; if (!s || s.length < 16) throw bad('SESSION_SECRET is not configured, so secrets cannot be stored.', 503);
  return Buffer.from(hkdfSync('sha256', s, 'hcf-workers-salt-v1', 'hcf-workers-secrets-v1', 32));
};
export function encryptSecret(workerId: string, name: string, value: string): string {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', encKey(), iv);
  c.setAAD(Buffer.from(`${workerId}:${name}`));
  const ct = Buffer.concat([c.update(value, 'utf8'), c.final()]);
  return ['v1', iv.toString('base64url'), c.getAuthTag().toString('base64url'), ct.toString('base64url')].join('.');
}
export function decryptSecret(workerId: string, name: string, blob: string): string | undefined {
  try {
    const [v, iv, tag, ct] = String(blob).split('.'); if (v !== 'v1') return undefined;
    const d = createDecipheriv('aes-256-gcm', encKey(), Buffer.from(iv, 'base64url'));
    d.setAAD(Buffer.from(`${workerId}:${name}`)); d.setAuthTag(Buffer.from(tag, 'base64url'));
    return Buffer.concat([d.update(Buffer.from(ct, 'base64url')), d.final()]).toString('utf8');
  } catch { return undefined; }
}
export async function setSecret(meta: Meta, name: string, value: string) {
  if (!SECRET_RE.test(name)) throw bad('Secret names look like API_KEY: capital letters, digits and underscores.');
  if (typeof value !== 'string' || !value.length || value.length > 4096) throw bad('A secret value is 1-4096 characters.');
  const r = R();
  const cur = ((await r.hgetall(`w:sec:${meta.id}`)) ?? {}) as Record<string, any>;
  if (!(name in cur) && Object.keys(cur).length >= LIMITS.maxSecrets) throw bad(`Secret limit reached (${LIMITS.maxSecrets}).`, 403);
  await r.hset(`w:sec:${meta.id}`, { [name]: { c: encryptSecret(meta.id, name, value), t: Date.now() } });
  return { name, updatedAt: Date.now() };
}
export async function deleteSecret(meta: Meta, name: string) { return { deleted: (await R().hdel(`w:sec:${meta.id}`, name)) > 0 }; }
/** Names and timestamps only. */
export async function listSecrets(meta: Meta): Promise<{ name: string; updatedAt: number }[]> {
  const cur = ((await R().hgetall(`w:sec:${meta.id}`)) ?? {}) as Record<string, any>;
  return Object.entries(cur).map(([name, v]) => ({ name, updatedAt: Number(v?.t ?? 0) })).sort((a, b) => a.name.localeCompare(b.name));
}
/** For the runner only: a synchronous lookup that decrypts on demand. */
export async function secretReader(meta: Meta) {
  const cur = ((await R().hgetall(`w:sec:${meta.id}`)) ?? {}) as Record<string, any>;
  const plain = new Map<string, string>();
  return {
    names: Object.keys(cur),
    get(name: string): string | undefined {
      if (plain.has(name)) return plain.get(name);
      const blob = cur[name]?.c; if (!blob) return undefined;
      const v = decryptSecret(meta.id, name, blob); if (v !== undefined) plain.set(name, v); return v;
    },
    revealed: () => plain.values(),
  };
}

// ---------- run logs ----------
export type RunLog = { t: number; ms: number; status: number; cache: 'HIT' | 'MISS' | 'none' | 'skip-large'; params: string[]; logs: string[]; error?: string; line?: number; bytes?: number; version: number; ext: string; by: string };
export async function pushLog(id: string, e: RunLog) {
  const r = R(); const p = r.pipeline();
  p.lpush(`w:logs:${id}`, e); p.ltrim(`w:logs:${id}`, 0, 49); p.expire(`w:logs:${id}`, 30 * DAY);
  await p.exec();
}
export async function getLogs(id: string): Promise<RunLog[]> { return (((await R().lrange(`w:logs:${id}`, 0, 49)) ?? []) as any[]).map((x) => (typeof x === 'string' ? JSON.parse(x) : x)); }

// ---------- output cache (small results only) ----------
export type Cached = { t: string; b: string; w?: number; h?: number; f: string };
export const cacheKey = (meta: Meta, ext: string, params: Record<string, string>) =>
  sha(JSON.stringify([meta.id, meta.version, ext, meta.settings.cache === 'forever' ? null : Object.entries(params).sort(([a], [b]) => (a < b ? -1 : 1))]));
export async function cacheGet(id: string, k: string): Promise<Cached | null> { return ((await R().get(`w:c:${id}:${k}`)) as Cached | null) ?? null; }
export async function cachePut(id: string, k: string, v: Cached, ttl?: number): Promise<boolean> {
  const r = R();
  if ((await r.scard(`w:cset:${id}`)) >= 500) return false;
  const p = r.pipeline(); p.set(`w:c:${id}:${k}`, v, ttl ? { ex: ttl } : undefined); p.sadd(`w:cset:${id}`, k); await p.exec();
  return true;
}
export async function cacheClear(id: string) {
  const r = R(); const ks = ((await r.smembers(`w:cset:${id}`)) ?? []) as string[];
  const keys = ks.map((k) => `w:c:${id}:${k}`);
  for (let i = 0; i < keys.length; i += 100) await r.del(...keys.slice(i, i + 100));
  await r.del(`w:cset:${id}`);
}

// ---------- ctx.cache (small per-worker key/value store) ----------
export async function kvGet(id: string, key: string): Promise<string | null> {
  const e = (await R().hget(`w:kv:${id}`, sha(key).slice(0, 24))) as any;
  return e && (!e.x || e.x > Date.now()) ? String(e.v) : null;
}
export async function kvSet(id: string, key: string, value: string, ttlSec: number) {
  const r = R(); const f = sha(key).slice(0, 24);
  if (value.length > 100_000) throw bad('ctx.cache values are limited to 100 KB.');
  if ((await r.hlen(`w:kv:${id}`)) >= 100 && !(await r.hexists(`w:kv:${id}`, f))) throw bad('ctx.cache holds at most 100 keys per worker.');
  const p = r.pipeline(); p.hset(`w:kv:${id}`, { [f]: { v: value, x: Date.now() + ttlSec * 1000 } }); p.expire(`w:kv:${id}`, 30 * DAY); await p.exec();
}

// ---------- fixed-window rate limits ----------
export async function hit(key: string, limit: number, windowSec: number): Promise<{ ok: boolean; n: number; retry: number }> {
  const r = R(); const now = Date.now(), w = windowSec * 1000, k = `w:rl:${key}:${Math.floor(now / w)}`;
  const p = r.pipeline(); p.incr(k); p.expire(k, windowSec + 5);
  const n = Number((await p.exec())[0]);
  return { ok: n <= limit, n, retry: Math.max(1, Math.ceil((w - (now % w)) / 1000)) };
}

// ---------- Claude quota: per ACCOUNT per UTC day ----------
const dayStamp = () => new Date().toISOString().slice(0, 10).replace(/\D/g, '');
export const claudeLimit = () => Math.max(1, Number(process.env.WORKERS_CLAUDE_DAILY ?? LIMITS.claudePerDay));
export async function claudeRemaining(owner: string): Promise<number> { return Math.max(0, claudeLimit() - Number((await R().get(`w:cq:${owner}:${dayStamp()}`)) ?? 0)); }
/** Counts one call. Returns the number remaining AFTER this one, or -1 if the account is out (the refused call is not counted). */
export async function claudeConsume(owner: string): Promise<number> {
  const r = R(), k = `w:cq:${owner}:${dayStamp()}`;
  const n = Number(await r.incr(k));
  if (n === 1) await r.expire(k, 2 * DAY);
  if (n > claudeLimit()) { await r.decr(k); return -1; }
  return claudeLimit() - n;
}
export async function claudeRefund(owner: string) { await R().decr(`w:cq:${owner}:${dayStamp()}`); }
export async function globalAiCount(): Promise<number> {
  const r = R(), k = `ai:day:${dayStamp()}`; const used = Number(await r.incr(k));
  if (used === 1) await r.expire(k, 2 * DAY);
  return used;
}
export async function globalAiRefund() { await R().decr(`ai:day:${dayStamp()}`); }
export async function recordTokens(usage: any) {
  if (!usage) return; const r = R(), k = `ai:tok:${dayStamp()}`, p = r.pipeline();
  p.hincrby(k, 'in', usage.input_tokens ?? 0); p.hincrby(k, 'out', usage.output_tokens ?? 0); p.hincrby(k, 'calls', 1); p.expire(k, 30 * DAY); await p.exec();
}

// ---------- anonymous demo (home-page hero): per-IP Claude allowance and a per-IP daily run budget ----------
export async function demoClaudeConsume(ipHash: string, perDay: number): Promise<number> {
  const r = R(), k = `w:dq:${ipHash}:${dayStamp()}`;
  const n = Number(await r.incr(k));
  if (n === 1) await r.expire(k, 2 * DAY);
  if (n > perDay) { await r.decr(k); return -1; }
  return perDay - n;
}
export async function demoClaudeRefund(ipHash: string) { await R().decr(`w:dq:${ipHash}:${dayStamp()}`); }

/** The anonymous demo's Claude answers are cached by input: the same (system, prompt, max tokens) is answered once, then served to everyone. */
export const demoClaudeCacheKey = (system: string, prompt: string, maxTokens: number) => 'w:dcl:' + createHash('sha256').update(system + '\n\u0001' + prompt + '\n\u0001' + maxTokens).digest('hex').slice(0, 40);
export async function demoClaudeCacheGet(key: string): Promise<string | null> { const v = await R().get(key); return typeof v === 'string' && v ? v : null; }
export async function demoClaudeCacheSet(key: string, text: string) { await R().set(key, text, { ex: 7 * DAY }); }
