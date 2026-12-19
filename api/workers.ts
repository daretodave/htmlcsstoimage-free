// Workers: one function for management (/api/workers?action=...) and for calling a worker (/w/<handle>/<name>.<ext>).
import { sameOrigin, origin } from '../lib/session.js';
import { clientIp, hash } from '../lib/limits.js';
import { record } from '../lib/stats.js';
import { CompileError, compileWorker } from '../lib/workers/compile.js';
import { CTX_DTS, LIMITS } from '../lib/workers/types.js';
import { TEMPLATES } from '../lib/workers/templates.js';
import { assist, ClaudeError } from '../lib/workers/claude.js';
import { executeWorker } from '../lib/workers/run.js';
import { authorizeInvoke, manager, type Manager, readParams, runCached, prefetchCache, FORMATS } from '../lib/workers/invoke.js';
import * as store from '../lib/workers/store.js';
import { SAMPLES, POSTER_TOPICS } from '../lib/workers/samples.js';
import { runDemo } from '../lib/workers/demo.js';
import * as foundry from '../lib/foundry.js';
import { extractKey } from '../lib/limits.js';
import { readSession } from '../lib/session.js';
import { redis } from '../lib/redis.js';

export const config = { maxDuration: 60 };
const json = (res: any, status: number, body: any, headers: Record<string, string> = {}) => { for (const [k, v] of Object.entries(headers)) res.setHeader(k, v); res.setHeader('Content-Type', 'application/json; charset=utf-8'); return res.status(status).send(JSON.stringify(body)); };
const urlOf = (m: store.Meta) => `${origin()}/w/${m.handle}/${m.name}`;
const view = (m: store.Meta) => ({ id: m.id, name: m.name, handle: m.handle, version: m.version, created: m.created, updated: m.updated, bytes: m.bytes, settings: m.settings, url: urlOf(m), ...(m.forkedFrom ? { forkedFrom: m.forkedFrom } : {}) });

async function limit(key: string, n: number, windowSec: number, what: string) {
  const r = await store.hit(key, n, windowSec);
  if (!r.ok) throw Object.assign(new Error(`Too many ${what}. Try again in ${r.retry} s.`), { status: 429, retry: r.retry });
}

export default async function handler(req: any, res: any) {
  const q = new URL(req.url, 'http://x').searchParams;
  if (q.get('__f')) return invoke(req, res, q);
  res.setHeader('Cache-Control', 'no-store');
  try {
    const action = q.get('action') ?? (req.method === 'POST' ? String(req.body?.action ?? '') : 'list');
    if (action === 'types') { res.setHeader('Content-Type', 'text/plain; charset=utf-8'); res.setHeader('Cache-Control', 'public, max-age=300'); return res.status(200).send(CTX_DTS); }
    if (action === 'templates') { res.setHeader('Cache-Control', 'public, max-age=300'); return json(res, 200, { templates: Object.entries(TEMPLATES).map(([id, t]) => ({ id, ...t })), limits: LIMITS, claudePerDay: store.claudeLimit() }); }
    if (action === 'samples') { res.setHeader('Cache-Control', 'public, max-age=300'); return json(res, 200, { samples: SAMPLES, topics: POSTER_TOPICS }); }
    if (!store.workersEnabled()) return json(res, 503, { error: 'Workers need Redis (UPSTASH_REDIS_REST_URL / _TOKEN) on this deployment.' });
    if (req.method === 'OPTIONS') return res.status(204).end();
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    if (action === 'demo' || action.startsWith('foundry_')) { if (await publicRoute(req, res, action, q, b)) return; }
    const who = await manager(req);
    const mutating = req.method !== 'GET';
    if (mutating && who.via === 'session' && !sameOrigin(req)) return json(res, 403, { error: 'Cross-origin request blocked.' });
    const nameOf = () => String(q.get('name') ?? b.name ?? '').toLowerCase();
    const mine = async () => { const m = await store.getByName(who.sub, nameOf()); if (!m) throw Object.assign(new Error(`No worker named "${nameOf()}".`), { status: 404 }); return m; };

    if (!mutating) {
      switch (action) {
        case 'whoami': return json(res, 200, { handle: who.handle, via: who.via, origin: origin(), claudeRemaining: await store.claudeRemaining(who.sub), claudePerDay: store.claudeLimit() });
        case 'list': return json(res, 200, { workers: (await store.listWorkers(who.sub)).map(view), claudeRemaining: await store.claudeRemaining(who.sub), claudePerDay: store.claudeLimit(), handle: who.handle });
        case 'get': { const m = await mine(); const code = await store.getCode(m.id, m.version); return json(res, 200, { ...view(m), source: code?.source ?? '', versions: await store.listVersions(m.id) }); }
        case 'version': { const m = await mine(); const c = await store.getCode(m.id, Number(q.get('version'))); if (!c) return json(res, 404, { error: 'No such version.' }); return json(res, 200, { source: c.source }); }
        case 'logs': { const m = await mine(); return json(res, 200, { logs: await store.getLogs(m.id) }); }
        case 'secrets': { const m = await mine(); return json(res, 200, { secrets: await store.listSecrets(m) }); }
        default: return json(res, 400, { error: 'Unknown action.' });
      }
    }
    if (req.method !== 'POST') return json(res, 405, { error: 'GET or POST' });
    switch (action) {
      case 'deploy': {
        await limit(`deploy:${who.sub}`, 40, 3600, 'deploys'); await limit(`deployip:${hash(clientIp(req))}`, 80, 3600, 'deploys from this network');
        const out = await store.deploy(who, { name: String(b.name ?? ''), source: String(b.source ?? ''), settings: b.settings, note: b.note });
        return json(res, out.created ? 201 : 200, { ...view(out.meta), created: out.created });
      }
      case 'settings': { const m = await mine(); return json(res, 200, view(await store.updateSettings(m, b.settings))); }
      case 'rollback': { await limit(`deploy:${who.sub}`, 40, 3600, 'deploys'); const m = await mine(); const out = await store.rollback(who, m, Number(b.version)); return json(res, 200, view(out.meta)); }
      case 'delete': { const m = await mine(); await store.remove(m); return json(res, 200, { deleted: true }); }
      case 'secret_set': { const m = await mine(); await limit(`secret:${who.sub}`, 60, 3600, 'secret changes'); return json(res, 200, await store.setSecret(m, String(b.secret ?? '').toUpperCase(), String(b.value ?? ''))); }
      case 'secret_delete': { const m = await mine(); return json(res, 200, await store.deleteSecret(m, String(b.secret ?? '').toUpperCase())); }
      case 'run': return await testRun(req, res, who, b);
      case 'assist': return await assistStream(req, res, who, b);
      case 'foundry_share': { await limit(`fdshare:${who.sub}`, 30, 3600, 'share requests'); const out = await foundry.submit(who, b); return json(res, out.duplicate ? 200 : 201, { ...out, note: out.duplicate ? 'This version was already submitted.' : 'Thanks! Every shared worker is reviewed by hand before it is listed in the Foundry.' }); }
      case 'foundry_fork': { await limit(`fdfork:${who.sub}`, 20, 3600, 'forks'); return json(res, 201, await foundry.fork(who, String(b.handle ?? ''), String(b.name ?? ''), b.as ? String(b.as) : undefined)); }
      default: return json(res, 400, { error: 'Unknown action.' });
    }
  } catch (e: any) { return fail(res, e); }
}

function fail(res: any, e: any) {
  if (e instanceof CompileError) return json(res, 400, { error: e.message, code: 'compile', line: e.line, column: e.column });
  if (e instanceof ClaudeError) return json(res, e.status, { error: e.message, code: e.code }, e.code === 'claude_quota' ? { 'x-claude-remaining': '0' } : {});
  const status = Number(e?.status) || 400;
  return json(res, status, { error: String(e?.message ?? e), ...(e?.code ? { code: e.code } : {}) }, e?.retry ? { 'retry-after': String(e.retry) } : {});
}

/** "Run once with test params" from the IDE or CLI: runs the draft source (not necessarily deployed) and returns the image as base64 plus logs. */
async function testRun(req: any, res: any, who: Manager, b: any) {
  await limit(`run:${who.sub}`, 30, 60, 'test runs');
  const name = String(b.name ?? 'draft').toLowerCase();
  const existing = name ? await store.getByName(who.sub, name) : null;
  const sha = hash(who.sub).slice(0, 8);
  const meta: store.Meta = existing ?? { id: 'draft' + sha, name: name || 'draft', owner: who.sub, handle: who.handle, version: 0, created: Date.now(), updated: Date.now(), bytes: 0, settings: store.defaultSettings() };
  const js = typeof b.source === 'string' ? compileWorker(b.source) : undefined;
  if (!js && !existing) throw Object.assign(new Error('Send "source" to run an unsaved worker.'), { status: 400 });
  const raw = b.params && typeof b.params === 'object' ? b.params : {};
  const params: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw).slice(0, 40)) { if (/^[A-Za-z0-9_.-]{1,40}$/.test(k)) params[k] = String(v).slice(0, 4000); }
  const ext = String(b.format ?? 'png').toLowerCase(); if (!FORMATS[ext]) throw Object.assign(new Error('format must be png, gif, mp4, webm or svg.'), { status: 400 });
  const out = await executeWorker(meta, { params, ext, js });
  if (existing) await store.pushLog(existing.id, { t: Date.now(), ms: out.ms, status: out.ok ? 200 : out.status, cache: 'none', params: Object.keys(params), logs: out.logs, error: out.ok ? undefined : out.error.slice(0, 500), line: out.ok ? undefined : out.line, bytes: out.ok ? out.body.length : undefined, version: existing.version, ext, by: 'ide' }).catch(() => {});
  const claude = { claudeRemaining: out.claudeRemaining ?? (await store.claudeRemaining(who.sub)) };
  if (!out.ok) return json(res, 200, { ok: false, error: out.error, code: out.code ?? out.kind, line: out.line, column: out.column, logs: out.logs, ms: out.ms, cpuMs: out.cpuMs, ...claude });
  if (out.body.length > 3_200_000) return json(res, 200, { ok: false, error: `The result is ${(out.body.length / 1e6).toFixed(1)} MB, too big to preview here. Use fewer frames or a smaller size.`, logs: out.logs, ms: out.ms, ...claude });
  await record(req, { route: 'worker', ms: out.ms, bytes: out.body.length, format: out.format, status: 200, label: name });
  return json(res, 200, { ok: true, type: out.type, width: out.width, height: out.height, bytes: out.body.length, data: out.body.toString('base64'), logs: out.logs, ms: out.ms, cpuMs: out.cpuMs, ...claude });
}

async function assistStream(req: any, res: any, who: Manager, b: any) {
  await limit(`assist:${who.sub}`, 40, 3600, 'Ask Claude requests');
  const gen = assist({ owner: who.sub, request: String(b.request ?? ''), source: typeof b.source === 'string' ? b.source : '' });
  // errors before the first byte (quota, safety) are normal JSON responses; after that they travel inside the stream
  const first = await gen.next();
  res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8'); res.setHeader('X-Accel-Buffering', 'no');
  res.status(200);
  const send = (o: unknown) => res.write(JSON.stringify(o) + '\n');
  try {
    if (!first.done) send(first.value);
    for await (const ev of gen) send(ev);
    send({ done: true, remaining: await store.claudeRemaining(who.sub) });
  } catch (e: any) { send({ error: e instanceof ClaudeError ? e.message : 'Claude is unavailable right now.', code: e?.code }); }
  res.end();
}

async function invoke(req: any, res: any, q: URLSearchParams) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'content-type, authorization, x-api-key, if-none-match');
  res.setHeader('Access-Control-Expose-Headers', 'x-cache, x-claude-remaining, etag, x-worker-version, server-timing, x-ratelimit-limit, x-ratelimit-remaining, x-ratelimit-reset, retry-after');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET' && req.method !== 'POST') return json(res, 405, { error: 'GET or POST' });
  try {
    if (!store.workersEnabled()) return json(res, 503, { error: 'Workers need Redis on this deployment.' });
    const m = String(q.get('__f')).match(/^([a-z0-9][a-z0-9-]{0,38})(?:\.(png|gif|mp4|webm|svg))?$/);
    const handle = String(q.get('__o') ?? '').toLowerCase();
    if (!m) return json(res, 404, { error: 'Not found. Worker URLs look like /w/<handle>/<name>.png (png, gif, mp4, webm or svg).' });
    const meta = await store.resolve(handle, m[1]);
    if (!meta) return json(res, 404, { error: `No worker "${handle}/${m[1]}".` });
    const params = readParams(req), ext = m[2] ?? 'png';
    // authorization and the cache read go out together (one round trip); the cached bytes are only used if authorization passes
    const pre = prefetchCache(meta, ext, params);
    const [access] = await Promise.all([authorizeInvoke(req, meta), pre.hit]);
    for (const [k, v] of Object.entries(access.headers)) res.setHeader(k, v);
    if (!access.ok) return json(res, access.status, { error: access.error });
    const reply = await runCached(meta, { params, ext, by: access.by, ifNoneMatch: req.headers?.['if-none-match'], showDetails: access.by === 'owner', pre });
    for (const [k, v] of Object.entries(reply.headers)) res.setHeader(k, v);
    if (reply.status === 304) res.status(304).end();
    else if (Buffer.isBuffer(reply.body)) res.status(200).send(reply.body);
    else json(res, reply.status, reply.body);
    // bookkeeping happens after the bytes are on their way
    if (Buffer.isBuffer(reply.body) && reply.status === 200) await record(req, { route: 'worker', ms: reply.outcome?.ms ?? 0, bytes: reply.body.length, format: ext, status: 200, label: `${handle}/${meta.name}` });
    await reply.pending;
    return;
  } catch (e: any) { return fail(res, e); }
}

/** Who is liking: an account (session), a claimed secret key, or just this browser. */
async function identityOf(req: any, vid?: string): Promise<string> {
  const s = readSession(req); if (s) return 'a:' + s.sub;
  const key = extractKey(req);
  if (key && redis && (await redis.exists('key:' + hash(key)))) return 'k:' + hash(key).slice(0, 40);
  return /^[A-Za-z0-9-]{8,64}$/.test(String(vid ?? '')) ? 'v:' + vid : '';
}

/** Actions that need no account: the anonymous demo, and everything public in the Foundry. Returns true when it answered. */
async function publicRoute(req: any, res: any, action: string, q: URLSearchParams, b: any): Promise<boolean> {
  const get = req.method === 'GET';
  if (action === 'demo') {
    if (req.method !== 'POST') { json(res, 405, { error: 'POST { source, params }' }); return true; }
    const out = await runDemo(req, b); json(res, out.status, out.body, out.headers); return true;
  }
  if (action === 'foundry_list') {
    const handle = (q.get('handle') ?? '').toLowerCase(); if (handle && !/^[a-z0-9][a-z0-9-]{0,38}$/.test(handle)) { json(res, 400, { error: 'Bad handle.' }); return true; }
    res.setHeader('Cache-Control', 'public, s-maxage=10, stale-while-revalidate=60');
    const items = await foundry.list({ sort: q.get('sort') ?? 'popular', handle: handle || undefined, tag: q.get('tag') ?? '', q: q.get('q') ?? '', limit: Number(q.get('limit')) || 48 });
    json(res, 200, { items: items.map(foundry.publicView), handle: handle || null, totalLikes: handle ? items.reduce((a, e) => a + e.likes, 0) : undefined }); return true;
  }
  if (action === 'foundry_liked') { // which of these the viewer has liked (not cacheable: depends on who is asking)
    const ids = String(q.get('ids') ?? '').split(',').filter(Boolean).slice(0, 100);
    const who = await identityOf(req, q.get('vid') ?? ''); json(res, 200, { liked: who ? await foundry.likedBy(ids, who) : [], signedIn: !!readSession(req) }); return true;
  }
  if (action === 'foundry_get') {
    const e = await foundry.getApproved(String(q.get('handle') ?? '').toLowerCase(), String(q.get('name') ?? '').toLowerCase());
    if (!e) { json(res, 404, { error: 'No such shared worker.' }); return true; }
    res.setHeader('Cache-Control', 'public, s-maxage=10, stale-while-revalidate=60');
    json(res, 200, { ...foundry.publicView(e), source: await foundry.getSource(e.id) }); return true;
  }
  if (action === 'foundry_img') {
    const png = await foundry.getImage(String(q.get('id') ?? '')); if (!png) { json(res, 404, { error: 'No image.' }); return true; }
    res.setHeader('Content-Type', 'image/png'); res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400'); res.status(200).send(png); return true;
  }
  if (action === 'foundry_review') {
    const id = String(get ? q.get('id') : b.id ?? ''), sig = String(get ? q.get('sig') : b.sig ?? '');
    if (!foundry.checkSig(id, sig)) { json(res, 403, { error: 'Invalid review link.' }); return true; }
    if (get) {
      const e = await foundry.getById(id); if (!e) { res.status(404).send('Unknown submission.'); return true; }
      res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.status(200).send(foundry.reviewPage(e, await foundry.getSource(id), id, sig)); return true;
    }
    if (b.decision !== 'approve' && b.decision !== 'reject') { json(res, 400, { error: 'approve or reject' }); return true; }
    json(res, 200, await foundry.decide(id, b.decision)); return true;
  }
  if (action === 'foundry_like') {
    if (req.method !== 'POST') { json(res, 405, { error: 'POST' }); return true; }
    if (readSession(req) && !sameOrigin(req)) { json(res, 403, { error: 'Cross-origin request blocked.' }); return true; }
    await limit(`fdlike:${hash(clientIp(req))}`, 120, 3600, 'likes');
    const who = await identityOf(req, b.vid); json(res, 200, await foundry.like(String(b.id ?? ''), who)); return true;
  }
  return false; // foundry_share and foundry_fork need an account: they are handled after manager()
}
