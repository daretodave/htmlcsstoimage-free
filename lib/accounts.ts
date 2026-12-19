import { randomBytes } from 'node:crypto';
import { redis } from './redis.js';
import { hash } from './limits.js';

const ORIGIN_RE = /^https?:\/\/(\*\.)?[a-z0-9][a-z0-9.-]*(:(\d{1,5}|\*))?$/i;
const MAX_KEYS = 10;
const R = () => { if (!redis) throw new Error('Accounts need Redis on this deployment.'); return redis; };
const hint = (k: string) => k.slice(0, k.startsWith('hcf_pk_') ? 11 : 8) + '…' + k.slice(-4);
const cleanOrigins = (o: unknown) => {
  const list = (Array.isArray(o) ? o : []).map((x) => String(x).trim().replace(/\/$/, '').toLowerCase()).filter(Boolean);
  if (!list.length || list.length > 10) throw new Error('Publishable keys need 1-10 allowed origins.');
  for (const x of list) if (!ORIGIN_RE.test(x)) throw new Error(`Bad origin "${x}". Use https://host, https://*.host or http://localhost:*.`);
  return list;
};

export async function createKey(acct: string, email: string, b: { name?: string; type?: string; origins?: string[] }) {
  const r = R();
  if ((await r.scard(`acct:${acct}:keys`)) >= MAX_KEYS) throw new Error(`Key limit reached (${MAX_KEYS}). Revoke one first.`);
  const isPub = b.type === 'public';
  const origins = isPub ? cleanOrigins(b.origins) : [];
  const key = (isPub ? 'hcf_pk_' : 'hcf_') + randomBytes(24).toString('base64url'), id = hash(key);
  await r.hset(`key:${id}`, { email, owner: acct, name: String(b.name ?? '').slice(0, 40) || (isPub ? 'Publishable key' : 'Secret key'), type: isPub ? 'public' : 'secret', created: Date.now(), hint: hint(key), ...(isPub ? { origins: JSON.stringify(origins) } : {}) });
  await r.sadd(`acct:${acct}:keys`, id);
  return { key, id };
}

async function owned(acct: string, id: string) {
  const r = R();
  if (!/^[a-f0-9]{64}$/.test(id) || !(await r.sismember(`acct:${acct}:keys`, id))) throw new Error('Key not found.');
  const meta: any = await r.hgetall(`key:${id}`);
  if (!meta?.type || meta.owner !== acct) throw new Error('Key not found.');
  return meta;
}

export async function revokeKey(acct: string, id: string) {
  const r = R(); const meta = await owned(acct, id);
  await r.del(`key:${id}`, `hist:${id}`, ...(meta.mt ? [`mt:${meta.mt}`] : []));
  await r.srem(`acct:${acct}:keys`, id);
  return { revoked: true };
}

/** New secret, same settings and history; the old one stops working immediately. */
export async function rotateKey(acct: string, email: string, id: string) {
  const r = R(); const meta = await owned(acct, id);
  const origins = meta.origins ? (Array.isArray(meta.origins) ? meta.origins : JSON.parse(meta.origins)) : undefined;
  const key = (meta.type === 'public' ? 'hcf_pk_' : 'hcf_') + randomBytes(24).toString('base64url'), nid = hash(key);
  await r.hset(`key:${nid}`, { email, owner: acct, name: meta.name, type: meta.type, created: Date.now(), rotated: Date.now(), hint: hint(key), ...(origins ? { origins: JSON.stringify(origins) } : {}) });
  await r.sadd(`acct:${acct}:keys`, nid);
  if ((await r.exists(`hist:${id}`)) === 1) await r.rename(`hist:${id}`, `hist:${nid}`);
  await r.del(`key:${id}`, ...(meta.mt ? [`mt:${meta.mt}`] : []));
  await r.srem(`acct:${acct}:keys`, id);
  return { key, id: nid };
}

export async function setOrigins(acct: string, id: string, origins: unknown) {
  const meta = await owned(acct, id);
  if (meta.type !== 'public') throw new Error('Only publishable keys have origins.');
  const list = cleanOrigins(origins);
  await R().hset(`key:${id}`, { origins: JSON.stringify(list) });
  return { origins: list };
}

export async function dashboard(acct: string) {
  const r = R();
  const ids = ((await r.smembers(`acct:${acct}:keys`)) as string[]) ?? [];
  const p = r.pipeline(); ids.forEach((id) => { p.hgetall(`key:${id}`); p.lrange(`hist:${id}`, 0, 299); });
  const out: any[] = ids.length ? await p.exec() : [];
  const keys: any[] = [], events: any[] = [];
  ids.forEach((id, i) => {
    const m = out[i * 2] ?? {}; if (!m.type) return;
    const origins = m.origins ? (Array.isArray(m.origins) ? m.origins : JSON.parse(m.origins)) : undefined;
    keys.push({ id, name: m.name, type: m.type, hint: m.hint, created: Number(m.created), rotated: m.rotated ? Number(m.rotated) : undefined, origins });
    for (const e of (out[i * 2 + 1] ?? []) as any[]) { const ev = typeof e === 'string' ? JSON.parse(e) : e; events.push({ ...ev, keyId: id }); }
  });
  events.sort((a, b) => b.t - a.t);
  return { keys: keys.sort((a, b) => b.created - a.created), events: events.slice(0, 500) };
}
