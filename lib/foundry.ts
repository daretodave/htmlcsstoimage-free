// The Foundry: shared Workers. A person shares one exact version of a worker; I review it by hand (emailed signed link, same policy
// as community templates); approved workers get a public page, a sample image, likes and forks. Secrets are never shared: only their NAMES.
// Redis keys (all "fd:"): e:<id> hash (metadata) · src:<id> source · img:<id> sample PNG (base64) · ref:<handle>/<name> -> id of the live entry
//   ver:<workerId>:<version> -> id (one submission per worker version) · new / pop / pending zsets · user:<handle> zset · likes:<id> / forkers:<id> sets
import { randomBytes } from 'node:crypto';
import { redis } from './redis.js';
import { assertSafe } from './safety.js';
import { sendMail } from './mail.js';
import { origin } from './session.js';
import { HANDLE_RE } from './people.js';
import { reviewSig, checkReviewSig } from './community.js';
import * as store from './workers/store.js';
import { compileWorker } from './workers/compile.js';
import { demoExecute } from './workers/demo.js';

export type Entry = {
  id: string; handle: string; name: string; title: string; desc: string; tags: string[]; version: number; kind: 'user' | 'first-party';
  status: 'pending' | 'approved' | 'rejected'; created: number; likes: number; forks: number; secrets: string[]; params: Record<string, string>;
  claude: boolean; fetches: boolean; bytes: number; img: boolean;
};

const R = () => { if (!redis) throw Object.assign(new Error('The Foundry needs Redis on this deployment.'), { status: 503 }); return redis; };
const bad = (message: string, status = 400) => Object.assign(new Error(message), { status });
const REVIEWER = () => process.env.REVIEW_EMAIL || 'me@dave.blue';
export const MAX_SOURCE = 32 * 1024;
export const sigFor = (id: string) => reviewSig('fd:' + id);
export const checkSig = (id: string, sig: string) => checkReviewSig('fd:' + id, sig);
const ID_RE = /^[a-z0-9-]{3,24}$/;

const j = <T>(v: any, d: T): T => { if (v && typeof v === 'object') return v as T; try { return v ? JSON.parse(v) : d; } catch { return d; } };
const asEntry = (id: string, h: any): Entry => ({
  id, handle: String(h.handle), name: String(h.name), title: String(h.title), desc: h.desc === undefined || h.desc === null ? '' : String(h.desc), tags: j<string[]>(h.tags, []), version: Number(h.version || 1), kind: h.kind === 'first-party' ? 'first-party' : 'user',
  status: h.status, created: Number(h.created), likes: Number(h.likes || 0), forks: Number(h.forks || 0), secrets: j<string[]>(h.secrets, []), params: j<Record<string, string>>(h.params, {}),
  claude: String(h.claude) === '1', fetches: String(h.fetches) === '1', bytes: Number(h.bytes || 0), img: String(h.img) === '1',
});

// ---------- what a worker expects (names only) ----------
export const scanSecrets = (src: string): string[] => [...new Set([...src.matchAll(/secrets\s*\.\s*(?:get|has)\s*\(\s*['"]([A-Z][A-Z0-9_]{0,39})['"]/g)].map((m) => m[1]))];
export const scanParams = (src: string): string[] => [...new Set([...src.matchAll(/ctx\.params\.([A-Za-z_]\w*)|ctx\.params\[['"]([\w.-]+)['"]\]/g)].map((m) => m[1] || m[2]))].slice(0, 12);
export function cleanTags(raw: any): string[] {
  const list = Array.isArray(raw) ? raw : String(raw ?? '').split(/[,\s]+/);
  const out: string[] = [];
  for (const t of list) { const s = String(t).toLowerCase().trim().replace(/^#/, ''); if (!s) continue; if (!/^[a-z0-9][a-z0-9-]{1,19}$/.test(s)) throw bad(`Tag "${s.slice(0, 20)}": 2-20 characters, lowercase letters, digits and dashes.`); if (!out.includes(s)) out.push(s); }
  if (out.length > 5) throw bad('At most 5 tags.');
  return out;
}
function cleanSample(raw: any, names: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  if (raw && typeof raw === 'object') for (const [k, v] of Object.entries(raw).slice(0, 12)) { if (/^[A-Za-z0-9_.-]{1,40}$/.test(k) && (names.includes(k) || names.length === 0)) out[k] = String(v ?? '').slice(0, 200); }
  return out;
}

/** Share one exact version of one of your workers. Pending until reviewed. */
export async function submit(who: { sub: string; handle: string }, b: any): Promise<{ id: string; status: string; duplicate: boolean; secrets: string[] }> {
  const r = R();
  const name = String(b.name ?? '').toLowerCase();
  const meta = await store.getByName(who.sub, name);
  if (!meta) throw bad(`No worker named "${name}".`, 404);
  const version = b.version === undefined || b.version === null ? meta.version : Number(b.version);
  if (!Number.isInteger(version) || version < 1) throw bad('Bad version.');
  const code = await store.getCode(meta.id, version);
  if (!code) throw bad('That version is no longer available. Deploy first, then share.', 404);
  if (Buffer.byteLength(code.source) > MAX_SOURCE) throw bad(`Shared workers are limited to ${MAX_SOURCE / 1024} KB.`);
  const title = String(b.title ?? '').trim(), desc = String(b.description ?? '').trim();
  if (title.length < 3 || title.length > 60) throw bad('Give it a title of 3 to 60 characters.');
  if (desc.length > 200) throw bad('Keep the description under 200 characters.');
  const tags = cleanTags(b.tags);
  try { assertSafe(title, desc, tags.join(' '), code.source); } catch (e: any) { throw bad(e.message, 422); }
  const paramNames = scanParams(code.source);
  const secrets = [...new Set([...scanSecrets(code.source), ...(await store.listSecrets(meta)).map((s) => s.name)])].sort();
  const id = 'f' + randomBytes(6).toString('hex').slice(0, 11); // starts with a letter so Redis never turns it into a number
  const got = await r.set(`fd:ver:${meta.id}:${version}`, id, { nx: true });
  if (got !== 'OK') {
    const eid = String(await r.get(`fd:ver:${meta.id}:${version}`)); const h: any = await r.hgetall(`fd:e:${eid}`);
    return { id: eid, status: h?.status ?? 'pending', duplicate: true, secrets };
  }
  const day = await store.hit(`fdsubmit:${who.sub}`, 6, 86400);
  if (!day.ok) { await r.del(`fd:ver:${meta.id}:${version}`); throw bad(`That is 6 shared workers today. Try again in ${Math.ceil(day.retry / 3600)} h.`, 429); }
  const created = Date.now();
  await r.hset(`fd:e:${id}`, {
    title, desc, tags: JSON.stringify(tags), handle: who.handle, name: meta.name, owner: who.sub, version, kind: 'user', status: 'pending', created, likes: 0, forks: 0,
    secrets: JSON.stringify(secrets), params: JSON.stringify(cleanSample(b.sampleParams, paramNames)), claude: /ctx\s*\.\s*claude\s*\(/.test(code.source) ? 1 : 0, fetches: /ctx\s*\.\s*fetch\s*\(/.test(code.source) ? 1 : 0, bytes: Buffer.byteLength(code.source), img: 0,
  });
  await r.set(`fd:src:${id}`, code.source);
  await r.zadd('fd:pending', { score: created, member: id });
  const base = origin(), link = `${base}/api/workers?action=foundry_review&id=${id}&sig=${sigFor(id)}`;
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  await sendMail({
    to: REVIEWER(), subject: `Foundry worker to review: ${title} (@${who.handle})`,
    text: `New shared worker.\n\nTitle: ${title}\nBy: @${who.handle}\nName: ${meta.name} v${version}\nTags: ${tags.join(', ') || '-'}\nDescription: ${desc || '-'}\nExpects secrets: ${secrets.join(', ') || 'none'}\n\nReview (approve or reject): ${link}\n\n--- source ---\n${code.source.slice(0, 6000)}\n`,
    html: `<p><b>${esc(title)}</b> by <b>@${who.handle}</b> (${esc(meta.name)} v${version})</p><p>${esc(desc) || '<i>no description</i>'}</p><p>Tags: ${esc(tags.join(', ') || '-')} · secrets: ${esc(secrets.join(', ') || 'none')}</p><p><a href="${link}" style="background:#7c3aed;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Review (approve / reject)</a></p><pre style="background:#f4f4f6;padding:10px;border-radius:8px;white-space:pre-wrap;font-size:12px">${esc(code.source.slice(0, 6000))}</pre>`,
  });
  return { id, status: 'pending', duplicate: false, secrets };
}

// ---------- the sample image ----------
async function makeSample(id: string, source: string, params: Record<string, string>) {
  try {
    const out = await demoExecute('foundry-sample', compileWorker(source), params);
    if (out.body.ok && String(out.body.data).length < 700_000) { await R().set(`fd:img:${id}`, out.body.data); return true; }
  } catch (e: any) { console.error('foundry sample failed:', String(e?.message ?? e).slice(0, 200)); }
  return false;
}

/** Approve or reject. Approving renders the sample image once (the demo sandbox, the worker's sample parameters) and stores it. */
export async function decide(id: string, decision: 'approve' | 'reject') {
  const r = R();
  if (!ID_RE.test(id)) throw bad('Unknown submission.');
  const h: any = await r.hgetall(`fd:e:${id}`);
  if (!h?.status) throw bad('Unknown submission.', 404);
  if (decision === 'reject') {
    await r.hset(`fd:e:${id}`, { status: 'rejected', reviewed: Date.now() });
    await r.zrem('fd:pending', id); await r.zrem('fd:new', id); await r.zrem('fd:pop', id); await r.zrem(`fd:user:${h.handle}`, id);
    const ref = await r.get<string>(`fd:ref:${h.handle}/${h.name}`); if (ref === id) await r.del(`fd:ref:${h.handle}/${h.name}`);
    return { id, status: 'rejected', title: h.title };
  }
  const e = asEntry(id, h);
  const src = String((await r.get(`fd:src:${id}`)) ?? '');
  const hadImg = await makeSample(id, src, e.params);
  await r.hset(`fd:e:${id}`, { status: 'approved', reviewed: Date.now(), img: hadImg ? 1 : 0 });
  await r.zrem('fd:pending', id);
  const prev = await r.get<string>(`fd:ref:${e.handle}/${e.name}`);
  if (prev && prev !== id) {
    // a newer version of an entry that is already live: it takes over the same page (likes and forks stay), the old snapshot is retired
    const ph: any = await r.hgetall(`fd:e:${prev}`);
    if (ph?.status === 'approved') {
      await r.hset(`fd:e:${prev}`, { title: e.title, desc: e.desc, tags: JSON.stringify(e.tags), version: e.version, secrets: JSON.stringify(e.secrets), params: JSON.stringify(e.params), claude: e.claude ? 1 : 0, fetches: e.fetches ? 1 : 0, bytes: e.bytes, img: hadImg ? 1 : 0, updated: Date.now() });
      await r.set(`fd:src:${prev}`, src); if (hadImg) await r.set(`fd:img:${prev}`, await r.get(`fd:img:${id}`));
      await r.hset(`fd:e:${id}`, { mergedInto: prev });
      return { id, status: 'approved', title: e.title, mergedInto: prev };
    }
  }
  await r.set(`fd:ref:${e.handle}/${e.name}`, id);
  await r.zadd('fd:new', { score: e.created, member: id }); await r.zadd('fd:pop', { score: e.likes, member: id }); await r.zadd(`fd:user:${e.handle}`, { score: e.created, member: id });
  return { id, status: 'approved', title: e.title };
}

export async function getById(id: string): Promise<Entry | null> { if (!ID_RE.test(id)) return null; const h: any = await R().hgetall(`fd:e:${id}`); return h?.status ? asEntry(id, h) : null; }
export async function getApproved(handle: string, name: string): Promise<Entry | null> {
  if (!HANDLE_RE.test(handle) || !store.NAME_RE.test(name)) return null;
  const id = await R().get<string>(`fd:ref:${handle}/${name}`); if (!id) return null;
  const e = await getById(String(id)); return e?.status === 'approved' ? e : null;
}
export async function getSource(id: string): Promise<string> { return String((await R().get(`fd:src:${id}`)) ?? ''); }
export async function getImage(id: string): Promise<Buffer | null> { if (!ID_RE.test(id)) return null; const b = await R().get<string>(`fd:img:${id}`); return b ? Buffer.from(String(b), 'base64') : null; }

/** Approved entries only (never source), newest or most liked, optionally one person's, a tag, a search. */
export async function list(o: { sort?: string; handle?: string; tag?: string; q?: string; limit?: number } = {}): Promise<Entry[]> {
  const r = R(), limit = Math.min(100, Math.max(1, o.limit ?? 48));
  const key = o.handle ? `fd:user:${o.handle}` : o.sort === 'new' ? 'fd:new' : 'fd:pop';
  const ids = ((await r.zrange(key, 0, 299, { rev: true })) as string[]) ?? [];
  if (!ids.length) return [];
  const p = r.pipeline(); ids.forEach((id) => p.hgetall(`fd:e:${id}`));
  let rows = ((await p.exec()) as any[]).map((h, i) => (h?.status === 'approved' ? asEntry(String(ids[i]), h) : null)).filter(Boolean) as Entry[];
  if (o.handle) rows.sort((a, b) => b.created - a.created);
  const tag = (o.tag ?? '').toLowerCase().trim(), q = (o.q ?? '').toLowerCase().trim();
  if (tag) rows = rows.filter((e) => e.tags.includes(tag));
  if (q) rows = rows.filter((e) => (e.title + ' ' + e.desc + ' ' + e.handle + ' ' + e.name + ' ' + e.tags.join(' ')).toLowerCase().includes(q));
  return rows.slice(0, limit);
}
export const publicView = (e: Entry) => ({ ...e, image: e.img ? `${origin()}/api/workers?action=foundry_img&id=${e.id}` : null, forkCommand: `hcf worker fork ${e.handle}/${e.name}`, page: `${origin()}/foundry/${e.handle}/${e.name}` });

/** Thumbs up: one per account (or secret key); anonymous visitors count once per browser id. Toggles. */
export async function like(id: string, identity: string) {
  const r = R();
  if (!/^[akv]:[A-Za-z0-9_-]{8,80}$/.test(identity)) throw bad('Sign in (or use the browser) to like.', 401);
  const h: any = await r.hgetall(`fd:e:${id}`);
  if (h?.status !== 'approved') throw bad('Only approved workers can be liked.', 404);
  const had = (await r.sismember(`fd:likes:${id}`, identity)) === 1;
  if (had) await r.srem(`fd:likes:${id}`, identity); else await r.sadd(`fd:likes:${id}`, identity);
  const likes = Number(await r.scard(`fd:likes:${id}`));
  await r.hset(`fd:e:${id}`, { likes }); await r.zadd('fd:pop', { score: likes, member: id });
  return { liked: !had, likes };
}
export async function likedBy(ids: string[], identity: string): Promise<string[]> {
  if (!identity || !ids.length) return [];
  const r = R(), p = r.pipeline(); ids.forEach((id) => p.sismember(`fd:likes:${id}`, identity));
  return ((await p.exec()) as number[]).map((v, i) => (v === 1 ? ids[i] : '')).filter(Boolean);
}

/** Copy a shared worker's source into the caller's account (private, no secrets). A taken name gets -2, -3, ...; an explicit --name that is taken is an error. */
export async function fork(who: { sub: string; handle: string }, handle: string, name: string, wanted?: string) {
  const e = await getApproved(handle.toLowerCase(), name.toLowerCase());
  if (!e) throw bad(`No shared worker "${handle}/${name}".`, 404);
  const source = await getSource(e.id);
  if (!source) throw bad('That worker has no source (removed).', 404);
  let target = String(wanted ?? '').toLowerCase();
  if (target) {
    if (!store.NAME_RE.test(target)) throw bad('Name: 1-39 characters, lowercase letters, digits and dashes.');
    if (await store.getByName(who.sub, target)) throw bad(`You already have a worker named "${target}". Pick another name.`, 409);
  } else {
    const base = e.name.slice(0, 34); target = base;
    for (let n = 2; await store.getByName(who.sub, target); n++) { if (n > 60) throw bad('Could not find a free name.', 409); target = `${base}-${n}`; }
  }
  const out = await store.deploy(who, { name: target, source, note: `forked from ${e.handle}/${e.name}`, forkedFrom: `${e.handle}/${e.name}` });
  await R().sadd(`fd:forkers:${e.id}`, who.sub);
  await R().hset(`fd:e:${e.id}`, { forks: Number(await R().scard(`fd:forkers:${e.id}`)) });
  return { name: out.meta.name, handle: who.handle, version: out.meta.version, forkedFrom: `${e.handle}/${e.name}`, secrets: e.secrets, params: Object.keys(e.params), url: `${origin()}/w/${who.handle}/${out.meta.name}`, ide: `${origin()}/dashboard?open=${out.meta.name}#workers` };
}

// ---------- first-party seeding (scripts/seed-foundry.ts) ----------
export async function publishFirstParty(o: { handle: string; name: string; title: string; desc: string; tags: string[]; source: string; params: Record<string, string>; image?: Buffer }) {
  const r = R();
  await r.set(`w:handle:${o.handle}`, 'foundry:first-party', { nx: true }); // keep the handle from being claimed by a GitHub login
  let id = (await r.get<string>(`fd:ref:${o.handle}/${o.name}`)) ?? '';
  const fresh = !id; if (!id) id = ('fp-' + o.name).slice(0, 24);
  const created = fresh ? Date.now() : Number((await r.hget(`fd:e:${id}`, 'created')) ?? Date.now());
  await r.hset(`fd:e:${id}`, {
    title: o.title, desc: o.desc, tags: JSON.stringify(o.tags), handle: o.handle, name: o.name, owner: 'foundry:first-party', version: 1, kind: 'first-party', status: 'approved', created,
    secrets: JSON.stringify(scanSecrets(o.source)), params: JSON.stringify(o.params), claude: /ctx\s*\.\s*claude\s*\(/.test(o.source) ? 1 : 0, fetches: /ctx\s*\.\s*fetch\s*\(/.test(o.source) ? 1 : 0, bytes: Buffer.byteLength(o.source), img: o.image ? 1 : 0, reviewed: Date.now(),
  });
  if (fresh) await r.hset(`fd:e:${id}`, { likes: 0, forks: 0 });
  await r.set(`fd:src:${id}`, o.source);
  if (o.image) await r.set(`fd:img:${id}`, o.image.toString('base64'));
  await r.set(`fd:ref:${o.handle}/${o.name}`, id);
  await r.zadd('fd:new', { score: created, member: id }); await r.zadd(`fd:user:${o.handle}`, { score: created, member: id });
  await r.zadd('fd:pop', { score: Number((await r.hget(`fd:e:${id}`, 'likes')) ?? 0), member: id });
  return { id, fresh };
}

// ---------- the review page the emailed link opens ----------
const esc = (s: any) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
export function reviewPage(e: Entry, source: string, id: string, sig: string) {
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Review shared worker</title>
<style>body{margin:0;background:#0e0f13;color:#e8e9ee;font:16px/1.5 system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;padding:20px}.c{max-width:760px;width:100%;background:#16181f;border:1px solid #272a35;border-radius:16px;padding:22px}h1{margin:0 0 4px;font-size:22px}p{color:#9aa0b0;margin:4px 0}pre{background:#0b0c10;border:1px solid #272a35;border-radius:10px;padding:12px;overflow:auto;max-height:380px;font-size:12.5px;color:#c9cfe0;white-space:pre}button{font:600 15px inherit;border:0;border-radius:10px;padding:12px 22px;cursor:pointer;color:#fff;margin-right:10px}.ok{background:#16a34a}.no{background:#b91c1c}code{background:#0b0c10;padding:2px 6px;border-radius:5px}#r{margin-top:14px;font-weight:600}</style>
<div class="c"><h1>${esc(e.title)}</h1><p>by <b>@${esc(e.handle)}</b> · <code>${esc(e.name)}</code> v${e.version} · ${e.bytes} B · status <code>${esc(e.status)}</code></p><p>${esc(e.desc) || '<i>no description</i>'}</p><p>Tags: ${esc(e.tags.join(', ') || '-')} · expects secrets: ${esc(e.secrets.join(', ') || 'none')}</p>
<pre>${esc(source)}</pre><p>Approving renders a sample image and makes the source public.</p>
<button class="ok" id="a">Approve</button><button class="no" id="n">Reject</button><div id="r"></div></div>
<script>for (const [id,d] of [['a','approve'],['n','reject']]) document.getElementById(id).onclick = async () => { const r = await fetch('/api/workers', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'foundry_review', id: ${JSON.stringify(id)}, sig: ${JSON.stringify(sig)}, decision: d }) }); const j = await r.json(); document.getElementById('r').textContent = r.ok ? 'Done: ' + j.status : 'Error: ' + j.error; };</script>`;
}
