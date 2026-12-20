// Tests for the shared hero card (lib/live.ts) against an in-memory Redis.
const mem = new Map<string, any>();
const clone = (v: any) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
const fake: any = {
  async get(k: string) { return clone(mem.get(k) ?? null); },
  async set(k: string, v: any, o?: any) { if (o?.nx && mem.has(k)) return null; mem.set(k, clone(v)); return 'OK'; },
  async incr(k: string) { const n = (mem.get(k) ?? 0) + 1; mem.set(k, n); return n; },
  async expire() { return 1; },
  async zadd(k: string, m: any) { const z = mem.get(k) ?? new Map(); z.set(m.member, m.score); mem.set(k, z); return 1; },
  async zcount(k: string, min: number, _max: any) { const z: Map<string, number> = mem.get(k) ?? new Map(); return [...z.values()].filter((s) => s >= min).length; },
  async zremrangebyscore(k: string, _a: number, max: number) { const z: Map<string, number> = mem.get(k) ?? new Map(); for (const [m, s] of z) if (s <= max) z.delete(m); return 1; },
  async lpush(k: string, v: any) { const l = mem.get(k) ?? []; l.unshift(clone(v)); mem.set(k, l); return l.length; },
  async ltrim(k: string, a: number, b: number) { mem.set(k, (mem.get(k) ?? []).slice(a, b + 1)); return 'OK'; },
  async lrange(k: string, a: number, b: number) { return clone((mem.get(k) ?? []).slice(a, b + 1)); },
};
(globalThis as any).__HCF_REDIS__ = fake;
const live = await import('../lib/live.js');
let failed = 0;
const ok = (c: any, m: string) => { if (!c) { failed++; console.log('FAIL', m); } else console.log('ok  ', m); };
const rejects = async (p: Promise<any>, status?: number) => { try { await p; return false; } catch (e: any) { return status === undefined || e.status === status; } };
const clearGap = () => { for (const k of [...mem.keys()]) if (k.startsWith('live:gap:')) mem.delete(k); };
const ID = 'abcdefgh12', ID2 = 'zyxwvuts98';

// state and names
let s = await live.getState();
ok(s.card.v === 0 && s.card.html === live.DEFAULT_CARD.html, 'starts as the default card');
ok(live.nameFor(ID) === live.nameFor(ID) && live.nameFor(ID) !== live.nameFor(ID2), 'names are stable per visitor');
ok(!live.validId('Bad Id!') && live.validId(ID), 'visitor ids are validated');

// a normal edit
let r = await live.edit('1.1.1.1', ID, { html: '<div class="card"><h1>Hi there</h1></div>', css: '.card{background:#a55;color:#fff;height:100%}', base: 0 });
ok(r.card.v === 1 && r.card.what === 'edited the HTML and CSS' && !r.conflict, 'a valid edit goes live as v1 (hex colours like #a55 are fine)');
s = await live.getState();
ok(s.card.html.includes('Hi there') && s.feed.length === 1 && s.feed[0].v === 1, 'state and feed reflect it');

// throttle: second edit straight away is refused, and works once the gap has passed
ok(await rejects(live.edit('1.1.1.1', ID, { html: '<div>two</div>', css: '' }), 429), 'a second edit within 3 seconds is rate limited');
clearGap();

// conflict: base is stale
r = await live.edit('2.2.2.2', ID2, { html: '<div>from the other visitor</div>', css: '', base: 0 });
ok(r.conflict && r.card.v === 2, 'a stale base is flagged as a conflict but still applies');

// nothing changed
clearGap();
ok(await rejects(live.edit('2.2.2.2', ID2, { html: '<div>from the other visitor</div>', css: '' }), 409), 'an unchanged card is rejected');

// content rules
clearGap();
for (const [label, html, css] of [
  ['script tag', '<script>alert(1)</script>', ''],
  ['image tag', '<img src="x.png">', ''],
  ['svg', '<svg></svg>', ''],
  ['url()', '<div>x</div>', 'div{background:url(foo.png)}'],
  ['remote link', '<div>https://example.com</div>', ''],
  ['protocol-relative', '<div>x</div>', 'div{background:url(//e.com/a)}'],
  ['@import', '<div>x</div>', '@import "x";'],
  ['too long', '<div>' + 'a'.repeat(2100) + '</div>', ''],
  ['empty html', '   ', ''],
  ['unsafe text', '<div>sexy</div>', ''],
] as const) {
  clearGap();
  ok(await rejects(live.edit('3.3.3.3', ID, { html, css }), 422), `rejects: ${label}`);
}

// history and restore
clearGap();
r = await live.edit('4.4.4.4', ID, { html: '<div>version four</div>', css: 'div{color:red}' });
clearGap();
const back = await live.edit('4.4.4.4', ID2, { restore: 1 });
ok(back.card.html.includes('Hi there') && back.card.what === 'restored version 1', 'restoring version 1 brings its content back as a new version');
clearGap();
const reset = await live.edit('4.4.4.4', ID, { restore: 0 });
ok(reset.card.html === live.DEFAULT_CARD.html && reset.card.what === 'reset the card', 'reset puts the starting card back');
clearGap();
ok(await rejects(live.edit('4.4.4.4', ID, { restore: 9999 }), 404), 'restoring an unknown version is a 404');

// 10-minute cap
let capped = false;
for (let i = 0; i < 30 && !capped; i++) { clearGap(); try { await live.edit('5.5.5.5', ID, { html: `<div>edit ${i}</div>`, css: '' }); } catch (e: any) { if (e.status === 429) capped = true; } }
ok(capped, 'a single address is capped after about two dozen edits in ten minutes');

// presence
const a = await live.ping(ID), b = await live.ping(ID2);
ok(a.here >= 1 && b.here === 2 && /^[A-Z][a-z]+ [A-Z][a-z]+$/.test(b.you), 'presence counts distinct visitors and returns a friendly name');

// history is capped
for (let i = 0; i < 45; i++) { clearGap(); try { await live.edit(`9.9.${i % 7}.${i}`, ID, { html: `<div>fill ${i}</div>`, css: '' }); } catch {} }
ok(((mem.get('live:hist') ?? []) as any[]).length <= live.HISTORY, `history never grows past ${live.HISTORY}`);

console.log(failed ? `\n${failed} FAILED` : '\nall live-card tests passed');
process.exit(failed ? 1 : 0);
