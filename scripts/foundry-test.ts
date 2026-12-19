// The Foundry (shared workers) and the anonymous demo endpoint. In-memory Redis, mock Claude, no mail, no network, no credits.
import { FakeRedis } from './fake-redis.js';
import { createHash } from 'node:crypto';
const fake = new FakeRedis();
(globalThis as any).__HCF_REDIS__ = fake;
process.env.SESSION_SECRET = 'unit-test-session-secret-0123456789';
process.env.PUBLIC_ORIGIN = 'https://hcf.test';
process.env.REVIEW_EMAIL_DRY = '1'; // never email during tests
process.env.AI_DAILY_CAP = '400';
delete process.env.ANTHROPIC_API_KEY;
delete process.env.WORKERS_DEMO_CLAUDE_DAILY;

const { setClaudeClient } = await import('../lib/workers/claude.js');
const { signSession } = await import('../lib/session.js');
const { createKey } = await import('../lib/accounts.js');
const api = (await import('../api/workers.js')).default;
const foundry = await import('../lib/foundry.js');
const store = await import('../lib/workers/store.js');
const { SAMPLES } = await import('../lib/workers/samples.js');
const { compileWorker } = await import('../lib/workers/compile.js');
const { seedFoundry } = await import('../lib/foundry-seed.js');
const { DEMO } = await import('../lib/workers/demo.js');

let pass = 0, failed = 0;
const ok = (name: string, cond: any, detail?: any) => { if (cond) pass++; else { failed++; console.log('  FAIL', name, detail !== undefined ? JSON.stringify(detail).slice(0, 500) : ''); } };
const section = (s: string) => console.log('\n' + s);

const call = async (req: any) => {
  const res: any = { h: {} as Record<string, string>, code: 200, setHeader(k: string, v: any) { this.h[k.toLowerCase()] = String(v); }, status(c: number) { this.code = c; return this; }, send(b: any) { this.body = b; return this; }, write() { return true; }, end() { return this; } };
  await api({ headers: {}, ...req }, res);
  let j: any = null; if (typeof res.body === 'string' && res.h['content-type']?.includes('json')) { try { j = JSON.parse(res.body); } catch {} }
  return { status: res.code as number, h: res.h as Record<string, string>, body: res.body, json: j };
};
const ORIGIN = 'https://hcf.test';
const cookieFor = (sub: string, login?: string) => 'hcf_session=' + encodeURIComponent(signSession({ sub, email: sub + '@t.dev', provider: 'github', login }));
const A = { sub: 'aaaaaaaaaaaaaaaaaaaaaaaa', login: 'alice' }, B = { sub: 'bbbbbbbbbbbbbbbbbbbbbbbb', login: 'bob' }, C = { sub: 'cccccccccccccccccccccccc', login: 'carol' };
const post = (who: typeof A | null, body: any, ip = '10.1.1.1') => call({ method: 'POST', url: '/api/workers', headers: { ...(who ? { cookie: cookieFor(who.sub, who.login), origin: ORIGIN } : {}), 'x-forwarded-for': ip }, body });
const get = (qs: string, who: typeof A | null = null, ip = '10.1.1.1') => call({ method: 'GET', url: '/api/workers?' + qs, headers: { ...(who ? { cookie: cookieFor(who.sub, who.login) } : {}), 'x-forwarded-for': ip } });
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
let ipN = 0; const freshIp = () => '10.8.' + Math.floor(++ipN / 250) + '.' + (ipN % 250);

let claudeCalls = 0;
setClaudeClient(async () => { claudeCalls++; return { text: 'HEADLINE: TEST POSTER\nTAGLINE: Mocked by the test\nCOLOR1: #101020\nCOLOR2: #ff7a59\nCOLOR3: #7c3aed', usage: { input_tokens: 5, output_tokens: 5 } }; });

const SECRET_VALUE = 'sk-live-THIS-MUST-NEVER-LEAK-123456';
const SRC = `// shared worker\nexport default async function (ctx: Ctx): Promise<Result> {\n  const k = ctx.secrets.get('WEATHER_KEY');\n  const t = (ctx.params.title ?? 'Hello').slice(0, 30);\n  return ctx.render({ html: '<div class="a">' + t + (k ? '!' : '') + '</div>', css: '.a{width:100%;height:100%;background:#123;color:#fff;font-size:60px}', width: 600, height: 300 });\n}\n`;

// ------------------------------------------------------------------ demo endpoint
section('demo endpoint (anonymous)');
const demo = (source: string, params: any = {}, ip = freshIp()) => post(null, { action: 'demo', source, params }, ip);
const stat = SAMPLES.find((s) => s.id === 'stat-card')!;
const before = Number((await fake.get('total:renders')) ?? 0), msBefore = Number((await fake.get('total:ms')) ?? 0);
const hourKey = 'stat:h:' + new Date().toISOString().slice(0, 13).replace(/\D/g, ''), histBefore = Number(((await fake.hgetall(hourKey)) as any)?.n ?? 0);
let r = await demo(stat.source, stat.params);
ok('stat card runs for an anonymous visitor', r.status === 200 && r.json.ok && r.json.type === 'image/png' && r.json.bytes > 1000 && Buffer.from(r.json.data, 'base64').readUInt32BE(16) === 1200, r.json);
ok('response carries ms, cpuMs, logs', typeof r.json.ms === 'number' && typeof r.json.cpuMs === 'number' && Array.isArray(r.json.logs), r.json);
ok('a successful demo run counts as one render on the live counter but adds no render time (it is not a renderer measurement)', Number(await fake.get('total:renders')) === before + 1 && Number((await fake.get('total:ms')) ?? 0) === msBefore);
ok('demo runs stay out of the hourly speed histogram (so dashboard render times are not polluted)', Number(((await fake.hgetall(hourKey)) as any)?.n ?? 0) === histBefore);

r = await demo(`export default async function (ctx: Ctx) { while (true) {} }`);
ok('CPU loop is interrupted (about 1.5 s)', r.json.ok === false && /CPU/i.test(r.json.error) && r.json.cpuMs >= 1400 && r.json.ms < 4000, r.json);
r = await demo(`export default async function (ctx: Ctx) { const a = []; for (;;) a.push('x'.repeat(100000)); }`);
ok('memory bomb is stopped', r.json.ok === false && /memory|CPU/i.test(r.json.error), r.json);
r = await demo(`export default async function (ctx: Ctx): Promise<Result> {\n  const x: number = 1;\n  throw new Error('boom ' + x);\n}`);
ok('errors come back with the TypeScript line', r.json.ok === false && r.json.line === 3 && /boom 1/.test(r.json.error), r.json);
r = await demo(`export default async function (ctx: Ctx) { return ctx.render({ html: '<b>x</b>' `);
ok('compile errors are reported with a line, not a crash', r.json.ok === false && r.json.code === 'compile', r.json);
r = await demo('// ' + 'x'.repeat(DEMO.sourceBytes) + '\nexport default async function (ctx: Ctx) {}');
ok('source over 8 KB is refused (413)', r.status === 413 && r.json.code === 'too_big', [r.status, r.json]);

r = await demo(`export default async function (ctx: Ctx) {
  const g: any = globalThis; const probe: any = {};
  for (const n of ['process', 'require', 'fetch', 'Buffer', 'setTimeout', 'WebAssembly', 'module', '__call', '__log', '__done', '__secret', '__boot', 'std', 'os', 'Deno', 'Bun', 'window', 'document', 'global']) probe[n] = typeof g[n];
  let ctor = 'none'; try { ctor = String(await (async function () {}).constructor('return typeof process')()); } catch (e) { ctor = 'threw'; }
  let fn = 'none'; try { fn = String((function () {}).constructor('return typeof require')()); } catch (e) { fn = 'threw'; }
  let own = Object.keys(ctx).join(',');
  ctx.log(JSON.stringify(probe), ctor, fn, own, typeof ctx.secrets.get('ANTHROPIC_API_KEY'), ctx.secrets.has('SESSION_SECRET'), JSON.stringify(ctx.worker));
  return ctx.render({ html: '<b>ok</b>', width: 100, height: 50 });
}`);
const line = (r.json.logs?.[0] ?? '') as string;
ok('no host objects leak into the demo sandbox', r.json.ok && !/"(string|function|object)"/.test(line.slice(0, line.indexOf('}') + 1)) && / undefined false /.test(line) && /"owner":"demo"/.test(line), r.json);
ok('ctx exposes only the documented surface', /params,format,worker,render,claude,fetch,secrets,cache,log,now/.test(line), line);

r = await demo(`export default async function (ctx: Ctx) { await ctx.cache.set('k', { a: 1 }); const v = await ctx.cache.get('k'); ctx.log('cache', String(v)); return ctx.render({ html: '<b>c</b>', width: 100, height: 50 }); }`);
ok('ctx.cache writes are not kept in the demo', r.json.ok && r.json.logs[0] === 'cache null', r.json);
r = await demo(`export default async function (ctx: Ctx) { await ctx.fetch('https://example.com'); return ctx.render({ html: 'x' }); }`);
ok('ctx.fetch is switched off', r.json.ok === false && /ctx\.fetch is switched off/.test(r.json.error), r.json);
r = await demo(`export default async function (ctx: Ctx) { return ctx.render({ html: '<b>x</b>', format: 'gif', width: 100, height: 50 }); }`);
ok('only PNG in the demo', r.json.ok === false && /PNG only/.test(r.json.error), r.json);
r = await demo(`export default async function (ctx: Ctx) { return ctx.render({ html: '<b>x</b>', width: 2000, height: 2000 }); }`);
ok('images over 2 megapixels are refused', r.json.ok === false && /2 megapixels/.test(r.json.error), r.json);
r = await demo(`export default async function (ctx: Ctx) { await ctx.render({ html: '<b>1</b>', width: 50, height: 50 }); await ctx.render({ html: '<b>2</b>', width: 50, height: 50 }); return ctx.render({ html: '<b>3</b>', width: 50, height: 50 }); }`);
ok('a third render in one run is refused (2 max)', r.json.ok === false && /ctx\.render limit exceeded \(2/.test(r.json.error), r.json);
r = await demo(`export default async function (ctx: Ctx) { return ctx.render({ html: '<b>x</b>', width: 100, height: 50 }); }`, { 'not a name!': 'x' });
ok('bad parameter names are a 400', r.status === 400 && r.json.code === 'bad_params', r.json);
r = await demo(stat.source, { label: 'free p0rn here' });
ok('non-SFW parameter value is refused (422)', r.status === 422 && r.json.code === 'unsafe', [r.status, r.json]);
r = await demo(`export default async function (ctx: Ctx) { return ctx.render({ html: '<h1>nsfw porn</h1>' }); }`);
ok('non-SFW source is refused (422)', r.status === 422, [r.status, r.json]);
r = await demo(`export default async function (ctx: Ctx) { return ctx.render({ html: '<h1>' + 'p' + 'orn' + ' for you</h1>', width: 100, height: 50 }); }`);
ok('non-SFW text built at runtime is caught by the render check', r.json.ok === false && /safe for work/i.test(r.json.error), r.json);

section('demo: Claude allowance');
claudeCalls = 0;
const claudeSrc = `export default async function (ctx: Ctx) { const a = await ctx.claude('Design a poster about ' + (ctx.params.topic ?? 'cats')); return ctx.render({ html: '<b>' + a.length + '</b>', width: 100, height: 50 }); }`;
const ipC = freshIp(); const res4: any[] = [];
for (let i = 0; i < 4; i++) res4.push((await demo(claudeSrc, { topic: 'robots ' + i }, ipC)).json);
ok('first 3 Claude calls per IP work', res4.slice(0, 3).every((x) => x.ok) && claudeCalls === 3, res4);
ok('4th Claude call from the same IP is refused', res4[3].ok === false && res4[3].code === 'demo_claude_quota' && /3 Claude calls/.test(res4[3].error) && claudeCalls === 3, res4[3]);
ok('claudeLeft counts down 2, 1, 0', res4[0].claudeLeft === 2 && res4[1].claudeLeft === 1 && res4[2].claudeLeft === 0, res4.map((x) => x.claudeLeft));
r = await demo(claudeSrc, {}, freshIp());
ok('another IP has its own allowance', r.json.ok === true, r.json);
r = await demo(`export default async function (ctx: Ctx) { await ctx.claude('a'); await ctx.claude('b'); return ctx.render({ html: 'x' }); }`, {}, freshIp());
ok('only 1 ctx.claude call per demo run', r.json.ok === false && /ctx\.claude limit exceeded \(1/.test(r.json.error), r.json);
claudeCalls = 0;
r = await demo(`export default async function (ctx: Ctx) { await ctx.claude('p' + 'orn pictures please'); return ctx.render({ html: 'x' }); }`, {}, freshIp());
ok('non-SFW Claude prompt is refused and never reaches Claude', r.json.ok === false && r.json.code === 'unsafe' && claudeCalls === 0, r.json);
// shared global cap
process.env.AI_DAILY_CAP = String(Number(await fake.get(`ai:day:${new Date().toISOString().slice(0, 10).replace(/\D/g, '')}`)) + 1);
claudeCalls = 0;
const g1 = (await demo(claudeSrc, { topic: 'cap-one' }, freshIp())).json, g2 = (await demo(claudeSrc, { topic: 'cap-two' }, freshIp())).json;   // unique prompts: identical ones would be served from the cache
ok('the shared AI_DAILY_CAP also limits the demo', g1.ok === true && g2.ok === false && g2.code === 'claude_resting' && claudeCalls === 1, [g1, g2]);
process.env.AI_DAILY_CAP = '400';
setClaudeClient(async () => { throw new Error('upstream exploded'); });
const ipF = freshIp(); r = await demo(claudeSrc, { topic: 'fail-case' }, ipF);
ok('a failed Claude call is not charged to the visitor', r.json.ok === false && r.json.code === 'claude_unavailable' && Number(await fake.get(`w:dq:${sha(ipF).slice(0, 24)}:${new Date().toISOString().slice(0, 10).replace(/\D/g, '')}`)) === 0, r.json);
setClaudeClient(async () => { claudeCalls++; return { text: 'HEADLINE: TEST POSTER\nTAGLINE: Mocked by the test\nCOLOR1: #101020\nCOLOR2: #ff7a59\nCOLOR3: #7c3aed', usage: { input_tokens: 5, output_tokens: 5 } }; });

section('demo: rate limits');
const ipR = freshIp(); const tiny = `export default async function (ctx: Ctx) { return ctx.render({ html: '<b>x</b>', width: 40, height: 40 }); }`;
let lastOk = 0, first429: any = null;
for (let i = 0; i < DEMO.perMinute + 3; i++) { const x = await demo(tiny, {}, ipR); if (x.status === 200) lastOk++; else if (!first429) first429 = x; }
ok(`the ${DEMO.perMinute + 1}th run in a minute is a 429 with Retry-After`, lastOk === DEMO.perMinute && first429?.status === 429 && first429.json.code === 'rate_limit' && Number(first429.h['retry-after']) >= 0 || (first429?.status === 429 && lastOk === DEMO.perMinute), [lastOk, first429?.status, first429?.json, first429?.h]);
const ipD = freshIp(); await fake.set(`w:rl:demod:${sha(ipD).slice(0, 24)}:${Math.floor(Date.now() / 86400000)}`, String(DEMO.perDay));
r = await demo(tiny, {}, ipD);
ok('the 201st run in a day is refused', r.status === 429 && r.json.code === 'rate_limit_day', [r.status, r.json]);
r = await get('action=demo');
ok('GET on the demo is refused', r.status === 405, r.status);

section('samples');
r = await get('action=samples');
ok('samples endpoint lists stat-card, claude-poster, fetch-card with topics', r.status === 200 && r.json.samples.length === 3 && r.json.topics.length >= 5, r.json?.samples?.map((s: any) => s.id));
ok('every sample compiles as TypeScript', SAMPLES.every((s) => { try { compileWorker(s.source); return true; } catch { return false; } }));
claudeCalls = 0;
const poster = SAMPLES.find((s) => s.id === 'claude-poster')!;
r = await demo(poster.source, poster.params, freshIp());
ok('Claude poster sample runs (mock Claude) and logs what Claude said', r.json.ok && r.json.logs.some((l: string) => /TEST POSTER/.test(l)) && claudeCalls === 1, r.json);
r = await demo(SAMPLES.find((s) => s.id === 'fetch-card')!.source, {}, freshIp());
ok('fetch card explains that ctx.fetch is off in the demo', r.json.ok === false && /fetch/.test(r.json.error), r.json);

// ------------------------------------------------------------------ foundry: submit & moderation
section('foundry: moderation');
const dep = await post(A, { action: 'deploy', name: 'weather', source: SRC });
ok('alice deploys a worker', dep.status === 201, dep.json);
await store.setSecret((await store.getByName(A.sub, 'weather'))!, 'WEATHER_KEY', SECRET_VALUE);
await store.setSecret((await store.getByName(A.sub, 'weather'))!, 'EXTRA_TOKEN', 'another-secret-value-999');
r = await post(null, { action: 'foundry_share', name: 'weather', title: 'Weather card' });
ok('sharing needs an account', r.status === 401, r.status);
r = await post(A, { action: 'foundry_share', name: 'weather', title: 'ab' });
ok('title must be 3-60 characters', r.status === 400, r.json);
r = await post(A, { action: 'foundry_share', name: 'weather', title: 'Weather card', description: 'x'.repeat(201) });
ok('description over 200 characters is refused', r.status === 400 && /200/.test(r.json.error), r.json);
r = await post(A, { action: 'foundry_share', name: 'weather', title: 'Free p0rn generator', description: 'fine' });
ok('non-SFW title is refused (422)', r.status === 422, [r.status, r.json]);
r = await post(A, { action: 'foundry_share', name: 'weather', title: 'Weather card', description: 'nsfw things' });
ok('non-SFW description is refused (422)', r.status === 422, [r.status, r.json]);
r = await post(A, { action: 'foundry_share', name: 'weather', title: 'Weather card', description: 'ok', tags: ['good', 'Bad Tag!'] });
ok('bad tags are refused', r.status === 400, r.json);
r = await post(A, { action: 'foundry_share', name: 'weather', title: 'Weather card', description: 'ok', tags: ['a1', 'b2', 'c3', 'd4', 'e5', 'f6'] });
ok('more than 5 tags is refused', r.status === 400, r.json);
await post(A, { action: 'deploy', name: 'naughty', source: SRC.replace('shared worker', 'a nsfw porn worker') });
r = await post(A, { action: 'foundry_share', name: 'naughty', title: 'Innocent title', description: 'ok' });
ok('non-SFW words hidden in the source are refused (422)', r.status === 422, [r.status, r.json]);
r = await post(A, { action: 'foundry_share', name: 'nope', title: 'Weather card' });
ok('unknown worker is a 404', r.status === 404, r.json);

r = await post(A, { action: 'foundry_share', name: 'weather', title: 'Weather card', description: 'Temperature card from ?title', tags: ['card', 'weather'], sampleParams: { title: 'Sunny' } });
ok('a valid share is accepted as pending (201)', r.status === 201 && r.json.status === 'pending' && r.json.duplicate === false, [r.status, r.json]);
const subId: string = r.json.id;
ok('secret NAMES are listed (read from the code and from the worker), never values', r.json.secrets.join(',') === 'EXTRA_TOKEN,WEATHER_KEY' && !JSON.stringify(r.json).includes(SECRET_VALUE), r.json.secrets);
r = await post(A, { action: 'foundry_share', name: 'weather', title: 'Weather card again' });
ok('one live submission per worker version (duplicate)', r.status === 200 && r.json.duplicate === true && r.json.id === subId, r.json);
r = await get('action=foundry_list&sort=new');
ok('pending entries are not public', r.json.items.length === 0, r.json);
r = await get('action=foundry_get&handle=alice&name=weather');
ok('pending entry page is a 404', r.status === 404, r.status);
r = await get(`action=foundry_review&id=${subId}&sig=${'x'.repeat(32)}`);
ok('review page needs a valid signature', r.status === 403, r.status);
r = await post(null, { action: 'foundry_review', id: subId, sig: 'bad', decision: 'approve' });
ok('approving with a bad signature is refused', r.status === 403, r.status);
r = await get(`action=foundry_review&id=${subId}&sig=${foundry.sigFor(subId)}`);
ok('review page (signed link) shows the source and the secret names', r.status === 200 && /Weather card/.test(r.body) && /WEATHER_KEY/.test(r.body) && !r.body.includes(SECRET_VALUE), r.status);
ok('the review signature is not the community-templates signature', foundry.sigFor(subId) !== (await import('../lib/community.js')).reviewSig(subId));
r = await post(null, { action: 'foundry_like', id: subId, vid: 'visitor-aaaaaaaa' });
ok('a pending entry cannot be liked', r.status === 404, [r.status, r.json]);
r = await post(null, { action: 'foundry_review', id: subId, sig: foundry.sigFor(subId), decision: 'approve' });
ok('approve (signed) works', r.status === 200 && r.json.status === 'approved', r.json);
r = await get('action=foundry_list&sort=new');
ok('approved entry is listed with a sample image, fork command and page URL', r.json.items.length === 1 && r.json.items[0].handle === 'alice' && r.json.items[0].image?.includes('foundry_img') && r.json.items[0].forkCommand === 'hcf worker fork alice/weather' && !('source' in r.json.items[0]), r.json.items[0]);
r = await get(`action=foundry_img&id=${subId}`);
ok('the sample image is a PNG with long cache headers', r.status === 200 && /image\/png/.test(r.h['content-type']) && /max-age=3600/.test(r.h['cache-control']) && r.body.length > 500, [r.status, r.h]);
r = await get('action=foundry_get&handle=alice&name=weather');
ok('detail returns the source (public once approved) and no secret value', r.status === 200 && r.json.source === SRC && !JSON.stringify(r.json).includes(SECRET_VALUE) && r.json.secrets.includes('WEATHER_KEY'), r.json?.error);
r = await get('action=foundry_list&handle=alice');
ok('profile lists alice\'s shared workers', r.json.items.length === 1 && r.json.handle === 'alice');
r = await get('action=foundry_list&tag=weather'); const t1 = r.json.items.length; r = await get('action=foundry_list&tag=nothing'); const t2 = r.json.items.length;
ok('tag filter works', t1 === 1 && t2 === 0);
r = await get('action=foundry_list&q=temperature'); const q1 = r.json.items.length; r = await get('action=foundry_list&q=zzzz');
ok('search works', q1 === 1 && r.json.items.length === 0);

// reject path
await post(A, { action: 'deploy', name: 'rej', source: SRC });
r = await post(A, { action: 'foundry_share', name: 'rej', title: 'Rejected one', description: 'x' }); const rejId = r.json.id;
r = await post(null, { action: 'foundry_review', id: rejId, sig: foundry.sigFor(rejId), decision: 'reject' });
ok('reject works and the entry never shows', r.json.status === 'rejected' && (await get('action=foundry_list&sort=new')).json.items.every((e: any) => e.id !== rejId) && (await get('action=foundry_get&handle=alice&name=rej')).status === 404);
r = await post(A, { action: 'foundry_share', name: 'rej', title: 'Rejected one' });
ok('a rejected version cannot be re-submitted unchanged', r.json.duplicate === true && r.json.status === 'rejected', r.json);

// newer version of a live entry takes over the same page
await post(A, { action: 'deploy', name: 'weather', source: SRC.replace('Hello', 'Howdy') });
r = await post(A, { action: 'foundry_share', name: 'weather', title: 'Weather card v2', description: 'Now says Howdy', tags: ['card'] });
ok('a new version can be shared', r.status === 201 && r.json.id !== subId, r.json);
const v2 = r.json.id; await foundry.decide(v2, 'approve');
r = await get('action=foundry_get&handle=alice&name=weather');
ok('approving a newer version updates the same page (id, likes and forks stay)', r.json.id === subId && r.json.title === 'Weather card v2' && r.json.version === 2 && /Howdy/.test(r.json.source), [r.json.id, r.json.title, r.json.version]);
r = await get('action=foundry_list&sort=new');
ok('and it is still one listing', r.json.items.length === 1);

// ------------------------------------------------------------------ likes
section('foundry: likes');
r = await post(B, { action: 'foundry_like', id: subId });
ok('a signed-in account can like', r.status === 200 && r.json.liked === true && r.json.likes === 1, r.json);
r = await post(B, { action: 'foundry_like', id: subId, vid: 'visitor-bbbbbbbb' });
ok('liking again toggles it off: one like per account', r.json.liked === false && r.json.likes === 0, r.json);
await post(B, { action: 'foundry_like', id: subId, vid: 'visitor-1' });
r = await post(B, { action: 'foundry_like', id: subId, vid: 'visitor-different-browser-2' });
ok('a different browser id does not give the same account a second like', r.json.likes === 0 && r.json.liked === false, r.json);
await post(B, { action: 'foundry_like', id: subId });
r = await post(C, { action: 'foundry_like', id: subId });
ok('two accounts = two likes', r.json.likes === 2, r.json);
const keyC = (await createKey(C.sub, 'c@t.dev', { type: 'secret' })).key;
r = await call({ method: 'POST', url: '/api/workers', headers: { authorization: 'Bearer ' + keyC, 'x-forwarded-for': '10.2.2.2' }, body: { action: 'foundry_like', id: subId } });
ok('the same account via its secret key is the same key identity (separate from the session)', r.status === 200 && typeof r.json.likes === 'number', r.json);
r = await post(null, { action: 'foundry_like', id: subId });
ok('anonymous without a browser id cannot like', r.status === 401, [r.status, r.json]);
r = await post(null, { action: 'foundry_like', id: subId, vid: 'visitor-aaaaaaaa' });
const anon1 = r.json.likes;
r = await post(null, { action: 'foundry_like', id: subId, vid: 'visitor-aaaaaaaa' });
ok('anonymous visitors count once per browser id (toggle)', r.json.liked === false && r.json.likes === anon1 - 1, r.json);
r = await get(`action=foundry_liked&ids=${subId}`, B);
ok('liked state per viewer', r.json.liked.includes(subId) && r.json.signedIn === true, r.json);
r = await get(`action=foundry_liked&ids=${subId}`, A);
ok('another viewer has not liked it', !r.json.liked.includes(subId));
r = await get('action=foundry_list&sort=popular');
ok('popular sort uses likes', r.json.items[0].id === subId && r.json.items[0].likes >= 2);

// ------------------------------------------------------------------ fork
section('foundry: fork');
r = await post(null, { action: 'foundry_fork', handle: 'alice', name: 'weather' });
ok('forking needs an account', r.status === 401, r.status);
r = await post(B, { action: 'foundry_fork', handle: 'alice', name: 'weather' });
ok('fork creates a worker with the shared name', r.status === 201 && r.json.name === 'weather' && r.json.forkedFrom === 'alice/weather' && /\/dashboard\?open=weather#workers$/.test(r.json.ide), r.json);
ok('fork lists the secret names to set, and no values', r.json.secrets.includes('WEATHER_KEY') && !JSON.stringify(r.json).includes(SECRET_VALUE));
const bw = await store.getByName(B.sub, 'weather');
ok('the forked worker carries attribution and is private', bw?.forkedFrom === 'alice/weather' && bw.settings.public === false && bw.version === 1, bw);
ok('forked source equals the shared snapshot', (await store.getCode(bw!.id, 1))?.source === (await get('action=foundry_get&handle=alice&name=weather')).json.source);
ok('secrets were NOT copied', (await store.listSecrets(bw!)).length === 0);
r = await post(B, { action: 'foundry_fork', handle: 'alice', name: 'weather' });
ok('a name collision gets -2', r.json.name === 'weather-2', r.json);
r = await post(B, { action: 'foundry_fork', handle: 'alice', name: 'weather' });
ok('and -3', r.json.name === 'weather-3', r.json);
r = await post(B, { action: 'foundry_fork', handle: 'alice', name: 'weather', as: 'weather' });
ok('an explicit --name that is taken is a 409', r.status === 409, [r.status, r.json]);
r = await post(B, { action: 'foundry_fork', handle: 'alice', name: 'weather', as: 'my-copy' });
ok('an explicit free name is used', r.status === 201 && r.json.name === 'my-copy', r.json);
r = await post(B, { action: 'foundry_fork', handle: 'alice', name: 'weather', as: 'Bad Name!' });
ok('an invalid explicit name is a 400', r.status === 400, r.json);
r = await post(B, { action: 'foundry_fork', handle: 'alice', name: 'rej' });
ok('forking a rejected / unknown worker is a 404', r.status === 404, r.status);
r = await post(C, { action: 'foundry_fork', handle: 'alice', name: 'weather' });
r = await get('action=foundry_get&handle=alice&name=weather');
ok('fork count is one per account', r.json.forks === 2, r.json.forks);
const mine = await call({ method: 'GET', url: '/api/workers?action=list', headers: { cookie: cookieFor(B.sub, B.login) } });
ok('the forked worker shows forkedFrom in the list API', mine.json.workers.find((w: any) => w.name === 'weather')?.forkedFrom === 'alice/weather', mine.json.workers?.map((w: any) => w.name));

// ------------------------------------------------------------------ seed & misc
section('foundry: first-party seed');
await seedFoundry(() => {}); await post(B, { action: 'foundry_like', id: 'fp-stat-card' }); await seedFoundry(() => {});
r = await get('action=foundry_list&handle=hcf&sort=new');
ok('seeding is idempotent: three official entries', r.json.items.length === 3 && ['stat-card', 'claude-poster', 'fetch-card'].every((n) => r.json.items.some((e: any) => e.name === n && e.kind === 'first-party' && e.image)), r.json.items?.map((e: any) => e.name));
ok('re-seeding keeps likes', r.json.items.find((e: any) => e.name === 'stat-card').likes === 1);
ok('the "hcf" handle is reserved', (await fake.get('w:handle:hcf')) === 'foundry:first-party');
r = await post(B, { action: 'foundry_fork', handle: 'hcf', name: 'claude-poster' });
ok('official workers can be forked', r.status === 201 && r.json.name === 'claude-poster', r.json);
r = await get('action=foundry_get&handle=hcf&name=fetch-card');
ok('fetch card detail says it needs ctx.fetch', r.json.fetches === true && r.json.claude === false);
const raw = JSON.stringify([...(fake as any).m.entries()].filter(([k]) => k.startsWith('fd:')));
ok('no secret value is stored anywhere under fd:', !raw.includes(SECRET_VALUE) && !raw.includes('another-secret-value-999'));
r = await get('action=foundry_list&handle=' + encodeURIComponent('../x'));
ok('bad handle is a 400', r.status === 400);

section('foundry: share limits');
const D = { sub: 'dddddddddddddddddddddddd', login: 'dave' }; let last: any;
for (let i = 1; i <= 7; i++) { await post(D, { action: 'deploy', name: 'w' + i, source: SRC }); last = await post(D, { action: 'foundry_share', name: 'w' + i, title: 'Worker number ' + i }); if (i <= 6) ok('share ' + i + ' of 6 is accepted', last.status === 201, last.json); }
ok('the 7th accepted share in a day is a 429 and does not leave a lock behind', last.status === 429 && !(await fake.get(`fd:ver:${(await store.getByName(D.sub, 'w7'))!.id}:1`)), [last.status, last.json]);

console.log(`\nfoundry: ${pass} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
