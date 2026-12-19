// Workers: sandbox isolation + limits, compile errors, secrets, cache modes, Claude quota, auth matrix, rate limits.
// Runs against an in-memory Redis and a mock Claude client: no network, no credits. `npm test` runs it.
import { FakeRedis } from './fake-redis.js';
const fake = new FakeRedis();
(globalThis as any).__HCF_REDIS__ = fake;
process.env.SESSION_SECRET = 'unit-test-session-secret-0123456789';
process.env.PUBLIC_ORIGIN = 'https://hcf.test';
delete process.env.ANTHROPIC_API_KEY;

const { runSandbox, redactor } = await import('../lib/workers/sandbox.js');
const { compileWorker, CompileError } = await import('../lib/workers/compile.js');
const { LIMITS } = await import('../lib/workers/types.js');
const { setClaudeClient } = await import('../lib/workers/claude.js');
const { signSession } = await import('../lib/session.js');
const { createKey } = await import('../lib/accounts.js');
const { hash } = await import('../lib/limits.js');
const api = (await import('../api/workers.js')).default;

let pass = 0, failed = 0;
const ok = (name: string, cond: any, detail?: any) => { if (cond) pass++; else { failed++; console.log('  FAIL', name, detail !== undefined ? JSON.stringify(detail).slice(0, 400) : ''); } };
const section = (s: string) => console.log('\n' + s);

// ------------------------------------------------------------------ sandbox
section('sandbox');
const stubRender = async (a: any) => ({ body: Buffer.from('PNG:' + String(a.html).slice(0, 40)), type: 'image/png', format: 'png', width: 10, height: 10 });
const run = (src: string, extra: any = {}) => runSandbox({
  js: compileWorker(src), params: {}, format: 'png', worker: { name: 't', version: 1, owner: 'o' }, secret: () => undefined, redact: (s) => s,
  ...extra,
  ops: { render: stubRender, cacheGet: async () => null, cacheSet: async () => null, fetch: async () => ({ status: 200, headers: {}, body: '' }), claude: async () => 'hi', ...(extra.ops ?? {}) },
});
const body = (r: any) => (r.ok ? r.render.body.toString() : '');

let r: any = await run(`export default async function (ctx: Ctx) { console.log('hi', ctx.params.a, new URL('https://x.dev/p?q=1').searchParams.get('q'), btoa('hi'), new TextEncoder().encode('é').length); return ctx.render({ html: '<b>ok</b>' }); }`, { params: { a: 'A' } });
ok('hello worker runs', r.ok && body(r) === 'PNG:<b>ok</b>', r.error);
ok('console.log captured + helpers (URL, btoa, TextEncoder)', r.logs[0] === 'hi A 1 aGk= 2', r.logs);

const t0 = performance.now();
r = await run(`export default async function (ctx: Ctx) { while (true) {} }`, { limits: { cpuMs: 300 } });
ok('infinite loop is interrupted (cpu deadline)', !r.ok && r.error.kind === 'timeout' && performance.now() - t0 < 3000, r.error);
r = await run(`export default async function (ctx: Ctx) { while (true) { await null; } }`, { limits: { cpuMs: 300 } });
ok('infinite microtask loop is interrupted', !r.ok && r.error.kind === 'timeout', r.error);
r = await run(`export default async function (ctx: Ctx) { try { while (true) {} } catch (e) {} while (true) {} }`, { limits: { cpuMs: 300 } });
ok('try/catch cannot swallow the interrupt', !r.ok && r.error.kind === 'timeout', r.error);
r = await run(`export default async function (ctx: Ctx) { const a: string[] = []; for (;;) a.push('x'.repeat(1_000_000) + a.length); }`, { limits: { memoryBytes: 16 * 1024 * 1024 } });
ok('memory bomb (array of strings) is killed', !r.ok && (r.error.kind === 'memory' || r.error.kind === 'timeout'), r.error);
r = await run(`export default async function (ctx: Ctx) { let s = 'xxxxxxxx'; for (;;) s += s; }`, { limits: { memoryBytes: 16 * 1024 * 1024 } });
ok('memory bomb (string doubling) is killed', !r.ok && r.error.kind === 'memory', r.error);
r = await run(`export default async function (ctx: Ctx) { const f = (n: number): number => f(n + 1) + 1; return f(0) as any; }`);
ok('runaway recursion is a catchable stack overflow, not a crash', !r.ok && /stack/i.test(r.error.message), r.error);
r = await run(`export default async function (ctx: Ctx) { await new Promise(() => {}); }`);
ok('a promise that never settles is reported', !r.ok && /never finished/.test(r.error.message), r.error);
const slow = await run(`export default async function (ctx: Ctx) { return ctx.render({ html: 'x' }); }`, { limits: { wallMs: 300 }, ops: { render: () => new Promise((res) => setTimeout(res, 3000)) } });
ok('wall-clock limit stops a slow host call', !slow.ok && slow.error.kind === 'timeout', slow.error);

r = await run(`export default async function (ctx: Ctx) {
  const g: any = globalThis; const probe: any = {};
  for (const n of ['process', 'require', 'fetch', 'Buffer', 'setTimeout', 'setInterval', 'XMLHttpRequest', 'WebAssembly', 'module', 'exports', '__call', '__log', '__done', '__secret', '__boot', 'std', 'os', 'Deno', 'Bun', 'window', 'document'])
    probe[n] = typeof g[n];
  let viaCtor = 'none'; try { viaCtor = String(await (async function () {}).constructor('return typeof process')()); } catch (e) { viaCtor = 'threw'; }
  let viaThis = 'none'; try { viaThis = typeof (function (this: any) { return this; })()?.process; } catch (e) { viaThis = 'threw'; }
  let viaImport = 'none'; try { await (0, eval)('imp' + 'ort("node:fs")'); viaImport = 'LOADED'; } catch (e) { viaImport = 'blocked'; }
  let viaFn = 'none'; try { viaFn = typeof Function('return process')(); } catch (e) { viaFn = 'threw'; }
  console.log(JSON.stringify({ probe, viaCtor, viaThis, viaImport, viaFn }));
  return ctx.render({ html: 'x' });
}`);
const probe = r.ok ? JSON.parse(r.logs[0]) : {}; if (process.env.SHOW) console.log(JSON.stringify(probe));
ok('no process/require/fetch/Buffer/timers/WebAssembly/raw host functions in scope', r.ok && Object.values(probe.probe).every((t) => t === 'undefined'), probe.probe ?? r.error);
ok('AsyncFunction constructor tricks only ever see the sandbox globals', probe.viaCtor === 'undefined', probe);
ok('Function("return process") finds nothing', probe.viaFn === 'undefined' || probe.viaFn === 'threw', probe);
ok('dynamic import of node:fs is blocked', probe.viaImport === 'blocked', probe);
ok('sloppy-mode this has no process', probe.viaThis === 'undefined' || probe.viaThis === 'threw', probe);

r = await run(`export default async function (ctx: Ctx) {
  (Object.prototype as any).polluted = 'yes'; (Array.prototype as any).map = () => { throw new Error('tampered'); };
  JSON.stringify = () => '{"id":999}'; (Function.prototype as any).call = undefined;
  Object.defineProperty(Object.prototype, 'id', { get() { return 1; }, configurable: true });
  return ctx.render({ html: 'still works' });
}`);
ok('prototype tampering inside the sandbox ends in a clean result or error', typeof r.ok === 'boolean', r);
ok('host Object.prototype / Array.prototype are untouched', ({} as any).polluted === undefined && ([] as any).map.toString().includes('native'));
r = await run(`export default async function (ctx: Ctx) { return { __proto__: { id: 1 }, id: 1 } as any; }`);
ok('a forged result object is rejected', !r.ok, r);
r = await run(`export default async function (ctx: Ctx) { return ctx.render({ html: { toString() { return 'x'; } } as any }); }`, { ops: { render: async (a: any) => { if (typeof a.html !== 'string') throw new Error('html must be a string'); return stubRender(a); } } });
ok('non-string html never reaches the renderer as an object', !r.ok, r);
const rr = await run(`export default async function (ctx: Ctx) { console.log(typeof ({} as any).polluted); return ctx.render({ html: 'x' }); }`);
ok('a later run does not see an earlier run\'s tampering (fresh WASM instance per run)', rr.ok && rr.logs[0] === 'undefined', rr);

let calls = 0;
r = await run(`export default async function (ctx: Ctx) { let n = 0, lim = 0; for (let i = 0; i < 500; i++) { try { await ctx.cache.get('k' + i); n++; } catch (e: any) { if (e.code === 'limit') lim++; } } console.log(n, lim); return ctx.render({ html: 'x' }); }`, { ops: { cacheGet: async () => { calls++; return null; } } });
ok('host-call flood is capped at 40 real calls and the run is aborted', calls === LIMITS.hostCalls && !r.ok && r.error.kind === 'limit', { calls, err: r.error });
calls = 0;
r = await run(`export default async function (ctx: Ctx) { for (;;) { try { await ctx.cache.get('k'); } catch (e) {} } }`, { ops: { cacheGet: async () => { calls++; return null; } } });
ok('an endless host-call loop is aborted', !r.ok && calls <= LIMITS.hostCalls, { calls, err: r.error });
r = await run(`export default async function (ctx: Ctx) { const out: string[] = []; for (let i = 0; i < 6; i++) { try { await ctx.render({ html: 'x' }); out.push('ok'); } catch (e: any) { out.push(e.code); } } console.log(out.join()); return ctx.render({ html: 'x' }); }`, { ops: {} });
ok('renders per run are capped at 3', (r.logs?.[0] ?? '') === 'ok,ok,ok,limit,limit,limit' || !r.ok, r.logs ?? r.error);
r = await run(`export default async function (ctx: Ctx) { for (let i = 0; i < 5000; i++) console.log('line ' + i); return ctx.render({ html: 'x' }); }`);
ok('log flood is truncated', r.ok && r.logs.length <= LIMITS.maxLogLines + 1 && r.logs.at(-1)?.includes('truncated'), r.logs?.length);

const SECRET = 'sup3r-s3cret-value';
const reveal: string[] = [];
r = await run(`export default async function (ctx: Ctx) { const k = ctx.secrets.get('API_KEY')!; console.log('key is ' + k, encodeURIComponent(k + ' é')); throw new Error('bad key ' + k + ' / ' + btoa(k)); }`, { secret: (n: string) => { if (n === 'API_KEY') { reveal.push(SECRET); return SECRET; } }, redact: redactor(() => reveal) });
const dumpR = JSON.stringify(r);
ok('secret values are redacted from logs and error text (plain, URL-encoded, base64)', !r.ok && !dumpR.includes(SECRET) && !dumpR.includes(Buffer.from(SECRET).toString('base64')) && r.logs[0].includes('[secret]') && r.error.message.includes('[secret]'), r);
r = await run(`export default async function (ctx: Ctx) { console.log(ctx.secrets.has('API_KEY'), ctx.secrets.has('NOPE'), ctx.secrets.get('NOPE')); return ctx.render({ html: 'x' }); }`, { secret: (n: string) => (n === 'API_KEY' ? SECRET : undefined) });
ok('ctx.secrets.has/get for missing names', r.logs?.[0] === 'true false undefined', r.logs ?? r.error);

const rnd = async (p: any) => (await run(`export default async function (ctx: Ctx) { console.log(Math.random()); return ctx.render({ html: 'x' }); }`, { params: p })).logs[0];
ok('Math.random is deterministic per params', (await rnd({ a: '1' })) === (await rnd({ a: '1' })) && (await rnd({ a: '1' })) !== (await rnd({ a: '2' })));

section('compile');
const bad = (src: string) => { try { compileWorker(src); return null; } catch (e: any) { return e; } };
let e: any = bad(`export default async function (ctx: Ctx) {\n  const x = ;\n  return ctx.render({ html: 'x' });\n}`);
ok('syntax error carries a line number', e instanceof CompileError && e.line === 2, e);
e = bad(`import fs from 'node:fs';\nexport default async function (ctx: Ctx) { return ctx.render({ html: 'x' }); }`);
ok('imports are refused at deploy', e instanceof CompileError && e.line === 1, e);
ok('type-only imports are fine', !bad(`import type { Foo } from './x';\nexport default async function (ctx: Ctx) { return ctx.render({ html: 'x' }); }`));
e = bad('x'.repeat(LIMITS.sourceBytes + 1));
ok('code over 64 KB is refused', e instanceof CompileError && /too large/.test(e.message), e);
e = bad(`const a = 1;`);
ok('a worker without a default export is refused', e instanceof CompileError, e);
r = await run(`type A = { n: number };\n\nexport default async function (ctx: Ctx): Promise<Result> {\n  const a: A = { n: 1 };\n  throw new Error('boom ' + a.n);\n}`);
ok('runtime errors map to the TypeScript line', !r.ok && r.error.line === 5 && /boom 1/.test(r.error.message), r.error);

// ------------------------------------------------------------------ service level
section('service');
const call = async (h: any, req: any) => {
  const res: any = { h: {} as Record<string, string>, chunks: [] as any[], code: 200, setHeader(k: string, v: any) { this.h[k.toLowerCase()] = String(v); }, status(c: number) { this.code = c; return this; }, send(b: any) { this.body = b; return this; }, write(c: any) { this.chunks.push(c); return true; }, end() { return this; } };
  await h({ headers: {}, ...req }, res);
  let j: any = null; if (typeof res.body === 'string' && res.h['content-type']?.includes('json')) { try { j = JSON.parse(res.body); } catch {} }
  return { status: res.code as number, h: res.h as Record<string, string>, body: res.body, json: j, stream: res.chunks.join('').trim().split('\n').filter(Boolean).map((x: string) => JSON.parse(x)) };
};
const ORIGIN = 'https://hcf.test';
const cookieFor = (sub: string, login?: string) => 'hcf_session=' + encodeURIComponent(signSession({ sub, email: sub + '@t.dev', provider: 'github', login }));
const A = { sub: 'aaaaaaaaaaaaaaaaaaaaaaaa', login: 'alice' }, B = { sub: 'bbbbbbbbbbbbbbbbbbbbbbbb', login: 'bob' };
const mgmt = (who: typeof A, body?: any, qs = '') => call(api, body ? { method: 'POST', url: '/api/workers', headers: { cookie: cookieFor(who.sub, who.login), origin: ORIGIN }, body } : { method: 'GET', url: '/api/workers?' + qs, headers: { cookie: cookieFor(who.sub, who.login) } });
let ipN = 0; const freshIp = () => '10.9.' + Math.floor(++ipN / 250) + '.' + (ipN % 250);
const invoke = (handle: string, file: string, qs = '', headers: any = {}, method = 'GET', body?: any) => call(api, { method, url: `/api/workers?__o=${handle}&__f=${file}${qs ? '&' + qs : ''}`, headers: { 'x-forwarded-for': freshIp(), ...headers }, body });

let claudeCalls = 0, lastApiKey: string | undefined;
setClaudeClient(async (c) => { claudeCalls++; lastApiKey = c.apiKey; return { text: '===HTML===\n<div class=\'s\'>' + c.prompt.slice(-30).replace(/[<>]/g, '') + '</div>\n===CSS===\n.s{width:100%;height:100%;background:#123;color:#fff;font-size:40px}', usage: { input_tokens: 10, output_tokens: 20 } }; });

const claudeSrc = `export default async function (ctx: Ctx): Promise<Result> {
  const p = (ctx.params.prompt ?? 'default').slice(0, 100);
  const a = await ctx.claude('Request: ' + p, { maxTokens: 500 });
  const m = a.match(/===HTML===\\s*([\\s\\S]*?)\\s*===CSS===\\s*([\\s\\S]*)$/)!;
  console.log('prompt', p);
  return ctx.render({ html: m[1], css: m[2], width: 400, height: 200 });
}`;

let d = await mgmt(A, { action: 'deploy', name: 'shot', source: claudeSrc, settings: { cache: 'none', public: true } });
ok('deploy creates a worker (201)', d.status === 201 && d.json?.version === 1 && d.json?.url === `${ORIGIN}/w/alice/shot`, d);
d = await mgmt(A, { action: 'deploy', name: 'bad', source: 'export default async function (ctx) {\n  let = ;\n}' });
ok('deploy with a syntax error -> 400 with line', d.status === 400 && d.json.code === 'compile' && d.json.line === 2, d.json);
d = await mgmt(A, { action: 'deploy', name: 'Bad Name!', source: claudeSrc });
ok('bad worker names are refused', d.status === 400, d.json);
d = await call(api, { method: 'POST', url: '/api/workers', headers: { cookie: cookieFor(A.sub, 'alice'), origin: 'https://evil.example' }, body: { action: 'deploy', name: 'evil', source: claudeSrc } });
ok('cross-origin management POST is blocked (CSRF)', d.status === 403, d.json);
d = await call(api, { method: 'GET', url: '/api/workers?action=list', headers: {} });
ok('management without auth -> 401', d.status === 401, d.json);

section('cache modes (mock Claude)');
const wantPng = (x: any) => Buffer.isBuffer(x.body) && x.body.slice(1, 4).toString() === 'PNG';
const setMode = (who: typeof A, name: string, settings: any) => mgmt(who, { action: 'settings', name, settings });
await setMode(A, 'shot', { cache: 'none' }); claudeCalls = 0;
let a1 = await invoke('alice', 'shot.png', 'prompt=sun'), a2 = await invoke('alice', 'shot.png', 'prompt=sun');
ok('cache none: renders a PNG, no x-cache, Claude called every time', a1.status === 200 && wantPng(a1) && !a1.h['x-cache'] && claudeCalls === 2 && a2.h['cache-control'] === 'no-store', { s: a1.status, h: a1.h, claudeCalls });
ok('x-claude-remaining is reported', a1.h['x-claude-remaining'] === '49' && a2.h['x-claude-remaining'] === '48', a1.h);
await setMode(A, 'shot', { cache: 'input' }); claudeCalls = 0;
a1 = await invoke('alice', 'shot.png', 'prompt=sun'); a2 = await invoke('alice', 'shot.png', 'prompt=sun');
const a3 = await invoke('alice', 'shot.png', 'prompt=moon'), a4 = await invoke('alice', 'shot.png', 'prompt=sun&extra=1');
ok('cache input: MISS then HIT with identical bytes', a1.h['x-cache'] === 'MISS' && a2.h['x-cache'] === 'HIT' && a1.body.equals(a2.body), { a1: a1.h['x-cache'], a2: a2.h['x-cache'] });
ok('cache input: Claude called once per distinct input', claudeCalls === 3, claudeCalls);
ok('cache input: HIT is immutable + ETag', a2.h['cache-control'] === 'public, max-age=31536000, immutable' && /^"[0-9a-f]{32}"$/.test(a2.h.etag), a2.h);
ok('cache input: different params are separate entries', a3.h['x-cache'] === 'MISS' && a4.h['x-cache'] === 'MISS');
const nm = await invoke('alice', 'shot.png', 'prompt=sun', { 'if-none-match': a2.h.etag });
ok('If-None-Match -> 304', nm.status === 304, nm.status);
const before = claudeCalls; await invoke('alice', 'shot.png', 'prompt=sun'); await invoke('alice', 'shot.png', 'prompt=moon');
ok('hits never call Claude', claudeCalls === before, { before, now: claudeCalls });
const ordered = await invoke('alice', 'shot.png', 'a=1&prompt=sun'), ordered2 = await invoke('alice', 'shot.png', 'prompt=sun&a=1');
ok('param order does not matter for the cache key', ordered.h['x-cache'] === 'MISS' && ordered2.h['x-cache'] === 'HIT');
d = await mgmt(A, { action: 'deploy', name: 'shot', source: claudeSrc + '\n// v2' });
const a5 = await invoke('alice', 'shot.png', 'prompt=sun');
ok('deploying a new version invalidates (MISS again, version header 2)', d.json.version === 2 && a5.h['x-cache'] === 'MISS' && a5.h['x-worker-version'] === '2', { v: d.json.version, h: a5.h });
await setMode(A, 'shot', { cache: 'forever' }); claudeCalls = 0;
a1 = await invoke('alice', 'shot.png', 'prompt=one'); a2 = await invoke('alice', 'shot.png', 'prompt=two');
ok('cache forever ignores params (one result per version)', a1.h['x-cache'] === 'MISS' && a2.h['x-cache'] === 'HIT' && claudeCalls === 1 && a1.body.equals(a2.body), { a1: a1.h['x-cache'], a2: a2.h['x-cache'], claudeCalls });
const gif = await invoke('alice', 'shot.gif', 'prompt=g');
ok('another extension is another cache entry and format (gif)', gif.h['content-type'] === 'image/gif' && gif.h['x-cache'] === 'MISS', gif.h);
const savedMax = LIMITS.maxCacheBytes; (LIMITS as any).maxCacheBytes = 50;
await setMode(A, 'shot', { cache: 'input' });
const big = await invoke('alice', 'shot.png', 'prompt=big');
(LIMITS as any).maxCacheBytes = savedMax;
ok('output over the cache cap is served uncached with x-cache: skip-large', big.status === 200 && big.h['x-cache'] === 'skip-large' && big.h['cache-control'] === 'no-store', big.h);

section('Claude quota (50 per account per UTC day)');
await setMode(A, 'shot', { cache: 'none' }); claudeCalls = 0;
const used0 = 50 - Number((await mgmt(A, undefined, 'action=list')).json.claudeRemaining);
let last: any, okCount = 0;
for (let i = 0; i < 60; i++) { last = await invoke('alice', 'shot.png', 'prompt=q' + i); if (last.status === 200) okCount++; else break; }
ok('the 51st Claude call of the day is refused with claude_quota', last.status === 429 && last.json?.code === 'claude_quota' && okCount + used0 === 50 && last.h['x-claude-remaining'] === '0', { okCount, used0, status: last.status, json: last.json });
ok('quota counts only real calls', claudeCalls === okCount, { claudeCalls, okCount });
ok('remaining reads 0 in whoami', (await mgmt(A, undefined, 'action=whoami')).json.claudeRemaining === 0);
const bq = await mgmt(B, { action: 'deploy', name: 'shot', source: claudeSrc, settings: { public: true } });
const other = await invoke('bob', 'shot.png', 'prompt=x');
ok('another account has its own 50', bq.status === 201 && other.status === 200 && other.h['x-claude-remaining'] === '49', other.h);
await mgmt(A, { action: 'secret_set', name: 'shot', secret: 'ANTHROPIC_API_KEY', value: 'sk-ant-own-key-1234567' });
claudeCalls = 0; const own = await invoke('alice', 'shot.png', 'prompt=own');
ok('own ANTHROPIC_API_KEY secret: unmetered and used for the call', own.status === 200 && lastApiKey === 'sk-ant-own-key-1234567' && !own.h['x-claude-remaining'], { s: own.status, lastApiKey, h: own.h, b: own.json });
await mgmt(A, { action: 'secret_delete', name: 'shot', secret: 'ANTHROPIC_API_KEY' });
const g2 = await mgmt(A, { action: 'assist', request: 'another one', source: '' });
ok('Ask Claude (assist) is refused when the account is out of Claude calls', g2.status === 429 && g2.json?.code === 'claude_quota', g2.json);
const g = await mgmt(B, { action: 'assist', request: 'a card with my name', source: '' });
ok('Ask Claude (assist) streams and shares the same pool', g.status === 200 && g.stream.some((x: any) => x.d) && g.stream.at(-1).done === true && g.stream.at(-1).remaining === 48, g.json ?? g.stream);
const unsafe = await mgmt(B, { action: 'assist', request: 'make a porn banner', source: '' });
ok('assist refuses unsafe requests', unsafe.status === 422, unsafe.json);

section('secrets');
const secretSrc = `export default async function (ctx: Ctx): Promise<Result> { const k = ctx.secrets.get('TOKEN'); console.log('token=' + k); if (ctx.params.fail) throw new Error('upstream said no to ' + k); return ctx.render({ html: '<b>' + (k ? 'has' : 'none') + '</b>', width: 100, height: 50 }); }`;
await mgmt(A, { action: 'deploy', name: 'sec', source: secretSrc, settings: { public: true } });
d = await mgmt(A, { action: 'secret_set', name: 'sec', secret: 'token', value: 'tok_live_9f8e7d6c5b4a' });
ok('secret set (name upper-cased)', d.status === 200 && d.json.name === 'TOKEN', d.json);
const dump = JSON.stringify([...fake.m.entries()].map(([k, v]) => [k, v.v instanceof Map ? [...v.v] : v.v]));
ok('secret is encrypted at rest (no plaintext anywhere in Redis)', !dump.includes('tok_live_9f8e7d6c5b4a') && dump.includes('v1.'));
d = await mgmt(A, undefined, 'action=secrets&name=sec');
ok('secrets list returns names + updatedAt only', d.json.secrets.length === 1 && Object.keys(d.json.secrets[0]).sort().join() === 'name,updatedAt' && !JSON.stringify(d.json).includes('tok_live'), d.json);
d = await mgmt(A, undefined, 'action=get&name=sec');
ok('worker GET does not leak secrets', !JSON.stringify(d.json).includes('tok_live'));
const ok1 = await invoke('alice', 'sec.png', '');
const errCall = await invoke('alice', 'sec.png', 'fail=1');
const logs = await mgmt(A, undefined, 'action=logs&name=sec');
ok('the worker can read the secret', ok1.status === 200 && wantPng(ok1));
ok('run logs never contain the secret value (redacted)', !JSON.stringify(logs.json).includes('tok_live_9f8e7d6c5b4a') && JSON.stringify(logs.json).includes('[secret]'), logs.json?.logs?.[0]);
ok('error responses redact the secret too', errCall.status === 500 && !JSON.stringify(errCall.json).includes('tok_live') && /\[secret\]/.test(errCall.json.error), errCall.json);
ok('run logs record time, ms, status, cache, param KEYS only', logs.json.logs.length >= 1 && ['t', 'ms', 'status', 'cache', 'params', 'logs'].every((k) => k in logs.json.logs[0]) && !JSON.stringify(logs.json.logs).includes('fail=1'));
d = await mgmt(A, { action: 'secret_delete', name: 'sec', secret: 'TOKEN' });
ok('secret delete', d.json.deleted === true && (await mgmt(A, undefined, 'action=secrets&name=sec')).json.secrets.length === 0);
d = await mgmt(B, { action: 'secret_set', name: 'sec', secret: 'X', value: 'y' });
ok('another account cannot touch my worker\'s secrets', d.status === 404, d.json);

section('versions + rollback');
for (let i = 1; i <= 13; i++) await mgmt(A, { action: 'deploy', name: 'ver', source: `export default async function (ctx: Ctx) { return ctx.render({ html: 'v${i}' }); }` });
d = await mgmt(A, undefined, 'action=get&name=ver');
ok('only the last 10 versions are kept', d.json.version === 13 && d.json.versions.length === 10 && d.json.versions[0].version === 13 && d.json.versions[9].version === 4, d.json.versions?.map((v: any) => v.version));
d = await mgmt(A, { action: 'rollback', name: 'ver', version: 5 });
const rb = await mgmt(A, undefined, 'action=get&name=ver');
ok('rollback makes a new version with the old code', d.json.version === 14 && /v5/.test(rb.json.source), { v: d.json.version, src: rb.json.source });
d = await mgmt(A, { action: 'rollback', name: 'ver', version: 1 });
ok('rolling back to a pruned version fails cleanly', d.status === 404, d.json);

section('auth matrix');
const tiny = `export default async function (ctx: Ctx) { return ctx.render({ html: 'p', width: 50, height: 50 }); }`;
await mgmt(A, { action: 'deploy', name: 'priv', source: tiny, settings: { public: false, publicKeyAllowed: false } });
await mgmt(A, { action: 'deploy', name: 'pub', source: tiny, settings: { public: true } });
await mgmt(A, { action: 'deploy', name: 'pk', source: tiny, settings: { public: false, publicKeyAllowed: true } });
const secA = (await createKey(A.sub, 'a@t.dev', { type: 'secret' })).key, secB = (await createKey(B.sub, 'b@t.dev', { type: 'secret' })).key;
const pkA = (await createKey(A.sub, 'a@t.dev', { type: 'public', origins: ['https://app.alice.dev'] })).key, pkB = (await createKey(B.sub, 'b@t.dev', { type: 'public', origins: ['https://app.bob.dev'] })).key;
const unclaimed = 'hcf_' + 'u'.repeat(32); await fake.hset('key:' + hash(unclaimed), { type: 'secret', created: Date.now() });
const st = async (handle: string, name: string, headers: any = {}, qs = '') => (await invoke(handle, name + '.png', qs, headers)).status;
ok('public worker: anyone', (await st('alice', 'pub')) === 200);
ok('private worker: anonymous -> 401', (await st('alice', 'priv')) === 401);
ok('private worker: owner secret key (Bearer) -> 200', (await st('alice', 'priv', { authorization: 'Bearer ' + secA })) === 200);
ok('private worker: owner secret key (?key=) -> 200', (await st('alice', 'priv', {}, 'key=' + secA)) === 200);
ok('private worker: another account\'s secret key -> 403', (await st('alice', 'priv', { authorization: 'Bearer ' + secB })) === 403);
ok('private worker: unclaimed key -> 403', (await st('alice', 'priv', { authorization: 'Bearer ' + unclaimed })) === 403);
ok('private worker: made-up key -> 401', (await st('alice', 'priv', { authorization: 'Bearer hcf_nope' })) === 401);
ok('private worker: publishable key not allowed unless enabled -> 403', (await st('alice', 'priv', { 'x-api-key': pkA, origin: 'https://app.alice.dev' })) === 403);
ok('publishable key (enabled) from an allowed origin -> 200', (await st('alice', 'pk', { 'x-api-key': pkA, origin: 'https://app.alice.dev' })) === 200);
ok('publishable key via ?key= and Referer (an <img> tag) -> 200', (await st('alice', 'pk', { referer: 'https://app.alice.dev/page' }, 'key=' + pkA)) === 200);
ok('publishable key from a different origin -> 403', (await st('alice', 'pk', { 'x-api-key': pkA, origin: 'https://evil.example' })) === 403);
ok('publishable key with no Origin/Referer -> 403', (await st('alice', 'pk', { 'x-api-key': pkA })) === 403);
ok('publishable key of another account -> 403', (await st('alice', 'pk', { 'x-api-key': pkB, origin: 'https://app.bob.dev' })) === 403);
ok('anonymous on a publishable-key-only worker -> 401', (await st('alice', 'pk')) === 401);
ok('unknown worker / unknown handle -> 404', (await st('alice', 'nope')) === 404 && (await st('zed', 'x')) === 404);
d = await invoke('alice', 'pub.png', '', { origin: 'https://some.site' });
ok('CORS: any origin may read public results', d.h['access-control-allow-origin'] === '*' && /x-cache/.test(d.h['access-control-expose-headers']));
d = await call(api, { method: 'OPTIONS', url: '/api/workers?__o=alice&__f=pub.png', headers: {} });
ok('CORS preflight -> 204', d.status === 204);
d = await call(api, { method: 'GET', url: '/api/workers?action=list', headers: { authorization: 'Bearer ' + secA } });
ok('management with a claimed secret key works', d.status === 200 && d.json.workers.some((w: any) => w.name === 'pub'), d.json);
d = await call(api, { method: 'GET', url: '/api/workers?action=list', headers: { authorization: 'Bearer ' + unclaimed } });
ok('management with an unclaimed key explains how to claim it', d.status === 403 && /Claim a key/.test(d.json.error), d.json);
d = await call(api, { method: 'GET', url: '/api/workers?action=list', headers: { authorization: 'Bearer ' + pkA } });
ok('management with a publishable key -> 403', d.status === 403);
d = await call(api, { method: 'POST', url: '/api/workers', headers: { authorization: 'Bearer ' + secA }, body: { action: 'deploy', name: 'viakey', source: tiny } });
ok('deploy with a secret key (CLI path) works without an Origin header', d.status === 201, d.json);
d = await invoke('alice', 'pub.png', '', {}, 'POST', { who: 'body', n: 3 });
ok('POST bodies become params', d.status === 200);
d = await invoke('alice', 'pub.png', 'bad%20name=1');
ok('bad parameter names are refused', d.status === 400, d.json);

section('rate limits');
await mgmt(A, { action: 'deploy', name: 'fast', source: `export default async function (ctx: Ctx) { return ctx.render({ html: 'f', width: 40, height: 40 }); }`, settings: { public: true, cache: 'forever' } });
const ip = '203.0.113.7'; let n429 = 0, firstBad = 0;
for (let i = 1; i <= 70; i++) { const x = await call(api, { method: 'GET', url: '/api/workers?__o=alice&__f=fast.png', headers: { 'x-forwarded-for': ip } }); if (x.status === 429) { n429++; if (!firstBad) { firstBad = i; ok('429 carries retry-after + rate-limit headers', !!x.h['retry-after'] && x.h['x-ratelimit-remaining'] === '0', x.h); } } }
ok('anonymous callers are limited to 60/min per IP', firstBad === 61 && n429 === 10, { firstBad, n429 });
const other2 = await call(api, { method: 'GET', url: '/api/workers?__o=alice&__f=fast.png', headers: { 'x-forwarded-for': '203.0.113.8' } });
ok('another IP is unaffected', other2.status === 200);
const burst: number[] = []; for (let i = 0; i < 70; i++) burst.push((await call(api, { method: 'GET', url: '/api/workers?__o=alice&__f=fast.png', headers: { 'x-forwarded-for': ip, authorization: 'Bearer ' + secA } })).status);
ok('the owner\'s own secret key has a higher limit (300/min)', burst.every((s) => s === 200), burst.filter((s) => s !== 200).length);
let dep: any; for (let i = 0; i < 45; i++) { dep = await mgmt(B, { action: 'deploy', name: 'spam', source: `export default async function (ctx: Ctx) { return ctx.render({ html: '${i}' }); }` }); if (dep.status === 429) break; }
ok('deploys are rate limited per owner', dep.status === 429, dep.status);

section('run once (IDE test run)');
d = await mgmt(B, { action: 'run', name: 'scratch', source: `export default async function (ctx: Ctx) { console.log('p', ctx.params.x); return ctx.render({ html: '<b>' + ctx.params.x + '</b>', width: 120, height: 60 }); }`, params: { x: 'hey' }, format: 'png' });
ok('unsaved draft runs and returns base64 PNG + logs + ms', d.status === 200 && d.json.ok && Buffer.from(d.json.data, 'base64').slice(1, 4).toString() === 'PNG' && d.json.logs[0] === 'p hey' && d.json.ms >= 0, d.json);
d = await mgmt(B, { action: 'run', name: 'scratch', source: `export default async function (ctx: Ctx) {\n  throw new Error('nope');\n}`, params: {} });
ok('test run errors come back with the source line', d.json.ok === false && d.json.line === 2 && /nope/.test(d.json.error), d.json);
d = await mgmt(B, { action: 'run', name: 'scratch', source: `export default async function (ctx: Ctx) { return ctx.render({ html: '<p>porn</p>' }); }`, params: {} });
ok('ctx.render applies the safe-for-work check', d.json.ok === false && /safe for work/i.test(d.json.error), d.json);

console.log(`\n${failed ? 'FAILED' : 'ok'}: ${pass} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
