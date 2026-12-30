// What the Workers IDE keeps of its Test tab (public/workers-inputs.js): rows that follow the code, and storage per handle and worker. No browser: a fake localStorage.
import { readFileSync } from 'node:fs';
import { CAP, KEY, first, forget, guess, load, merge, save, sent } from '../public/workers-inputs.js';
import { TEMPLATES } from '../lib/workers/templates.js';

let pass = 0, failed = 0;
const ok = (name: string, cond: any, detail?: any) => { if (cond) pass++; else { failed++; console.log('  FAIL', name, detail !== undefined ? JSON.stringify(detail).slice(0, 400) : ''); } };
const section = (s: string) => console.log('\n' + s);
type Row = { k: string; v: string; own?: boolean };
const show = (t: { rows: Row[] }) => t.rows.map((r) => r.k + '=' + r.v + (r.own ? '*' : '')).join(' ');
class FakeStorage { m = new Map<string, string>(); getItem(k: string) { return this.m.get(k) ?? null; } setItem(k: string, v: string) { this.m.set(k, String(v)); } removeItem(k: string) { this.m.delete(k); } }
const code = (...names: string[]) => 'export default async function (ctx: Ctx) {\n' + names.map((n) => `  const ${n} = ctx.params.${n} ?? '';`).join('\n') + '\n}';

section('first open');
ok('names are guessed in order, once each', guess(`ctx.params.title; ctx.params['sub-title']; ctx.params["a.b"]; ctx.params.title`).join() === 'title,sub-title,a.b');
ok('a row per name, empty, png', show(first(code('title', 'color'))) === 'title= color=' && first(code('title')).fmt === 'png');
ok('no names: one blank row', show(first('export default 1')) === '=');
ok('the one-shot template fills in its prompt', show(first(TEMPLATES.oneshot.source, 'oneshot')) === 'prompt=a neon sunrise poster for a jazz night');
ok('the same code outside that template does not', show(first(TEMPLATES.oneshot.source)) === 'prompt=');

section('rows follow the code');
let t: any = first(code('title', 'color')); t.rows[0].v = 'Hello';
const title = t.rows[0];
let m: any = merge(t, code('title', 'color', 'size'));
ok('a new name gets an empty row at the end', show(m) === 'title=Hello color= size=', show(m));
ok('rows that stay are the same objects (their inputs are not drawn again)', m.rows[0] === title && m.rows[1] === t.rows[1]);
ok('nothing is changed in place', show(t) === 'title=Hello color=' && t.seen.join() === 'title,color');
m = merge(m, code('other'));
ok('an empty row goes with its name, a row with a value stays', show(m) === 'title=Hello other=', show(m));
ok('and gets no twin when the name returns', show(merge(m, code('title', 'other'))) === 'title=Hello other=');
t = first(code('title', 'color')); t.rows.push({ k: '', v: '', own: true }, { k: 'debug', v: '', own: true });
ok('rows added by hand stay, even empty ones', show(merge(t, 'nothing')) === '=* debug=*', show(merge(t, 'nothing')));
ok('a name that was added by hand first gets no second row', show(merge(t, code('title', 'color', 'debug'))) === 'title= color= =* debug=*');
t = first(code('title', 'color')); t.rows.pop();
ok('a row removed by hand stays away while the code still reads the name', show(merge(t, code('title', 'color') + ' // edited')) === 'title=');
ok('and is offered again when the code starts reading it anew', show(merge(merge(t, code('title')), code('title', 'color'))) === 'title= color=');
t = first(code('title', 'color'));
ok('the row being typed in is never taken away', show(merge(t, code('title'), t.rows[1])) === 'title= color=' && show(merge(t, code('title'))) === 'title=');
t = first('none'); ok('the blank row makes room for the first name', show(merge(t, code('title'))) === 'title=');
ok('and is kept, not replaced, while there is none', merge(t, 'still none').rows[0] === t.rows[0]);
ok('there is always a row left', show(merge(first(code('title')), 'none')) === '=');
t = first('none'); t.rows[0].v = 'typed first'; ok('a value without a name yet is not lost', show(merge(t, code('title'))) === '=typed first title=');

section('what a run sends');
t = first(code('title', 'color')); t.rows[0].v = 'Hello'; t.rows.push({ k: 'flag', v: '', own: true }, { k: '', v: 'no name', own: true });
ok('set values and hand-made rows, not the ones still waiting for a value', sent(t.rows).map((r: Row) => r.k + '=' + r.v).join() === 'title=Hello,flag=');

section('storage');
let s: any = new FakeStorage();
t = first(code('title', 'color')); t.rows[0].v = 'Grüße "quoted" 日本 😀'; t.rows.push({ k: 'x', v: '1', own: true }); t.fmt = 'gif'; t.last = { ok: true, data: 'x'.repeat(5000) };
save(s, 'alice', 'card', t);
let l: any = load(s, 'alice', 'card', code('title', 'color'));
ok('rows, hand-made ones and the format come back', show(l) === show(t) && l.fmt === 'gif', l);
ok('one entry under one key, without the last output', s.m.size === 1 && s.m.has(KEY) && !s.getItem(KEY).includes('xxxxx'));
ok('names the code gained since get a row', show(load(s, 'alice', 'card', code('title', 'color', 'size'))) === show(t) + ' size=');
t.rows = t.rows.filter((r: Row) => r.k !== 'color'); save(s, 'alice', 'card', t);
ok('a removed row stays removed after a reload', show(load(s, 'alice', 'card', code('title', 'color'))) === show(t));
ok('another worker and another account start fresh', show(load(s, 'alice', 'other', code('title'))) === 'title=' && show(load(s, 'bob', 'card', code('title'))) === 'title=');
save(s, 'alice', 'b', first(code('q'))); save(s, 'bob', 'card', first(code('q')));
forget(s, 'alice', (n: string) => n === 'card');
ok('deleting a worker removes its entry only', Object.keys(JSON.parse(s.getItem(KEY))).join() === 'alice/b,bob/card');
forget(s, 'alice', () => true); forget(s, 'bob', () => true); ok('nothing left: the key is gone too', s.m.size === 0);

section('damaged, full or blocked storage');
for (const junk of ['', '{oops', 'null', '7', '"text"', '[1,2]', '{"alice/card":null}', '{"alice/card":7}', '{"alice/card":[]}', '{"alice/card":{"rows":{},"seen":7,"fmt":"exe"}}', '{"alice/card":{"rows":[null,7,{"k":1,"v":{}}],"seen":[null,{}]}}']) {
  s = new FakeStorage(); s.setItem(KEY, junk); l = load(s, 'alice', 'card', code('title'));
  ok('opens like the first time with ' + (junk || 'an empty string'), show(l) === 'title=' && l.fmt === 'png', l);
  t = first(code('title')); t.rows[0].v = 'ok'; save(s, 'alice', 'card', t); ok('and can be written again', show(load(s, 'alice', 'card', code('title'))) === 'title=ok');
}
const boom = () => { throw new Error('SecurityError'); };
for (const [what, store] of [['no storage', null], ['blocked', { getItem: boom, setItem: boom, removeItem: boom }], ['full', { getItem: () => null, setItem: boom, removeItem: boom }]] as [string, any][]) {
  let err: any; try { save(store, 'alice', 'card', t); forget(store, 'alice', () => true); l = load(store, 'alice', 'card', code('title')); } catch (e) { err = e; }
  ok(what + ': nothing throws, a first open', !err && show(l) === 'title=', String(err));
}
s = new FakeStorage(); const big = () => ({ fmt: 'png', seen: [], rows: Array.from({ length: 20 }, (_, i) => ({ k: 'p' + i, v: 'v'.repeat(4000) })) });
const ids = () => Object.keys(JSON.parse(s.getItem(KEY)));
for (let i = 0; i < 12; i++) save(s, 'alice', 'w' + i, big());
const [oldest, next] = ids();
ok('size cap: some had to go, the latest is there', s.getItem(KEY).length <= CAP && oldest !== 'alice/w0' && ids().at(-1) === 'alice/w11', { size: s.getItem(KEY).length, ids: ids() });
save(s, 'alice', oldest.slice(6), big()); save(s, 'alice', 'one-more', big());
ok('the one changed longest ago goes first', ids().includes(oldest) && !ids().includes(next), { oldest, next, ids: ids() });
const left = ids();
save(s, 'alice', 'huge', { fmt: 'png', seen: [], rows: Array.from({ length: 100 }, () => ({ k: 'x', v: '\u0001'.repeat(4000) })) });
ok('one that is too big on its own is not kept and pushes nobody out', ids().join() === left.join());
save(s, 'alice', 'long', { fmt: 'png', seen: [], rows: [{ k: 'x', v: 'y'.repeat(9000) }] });
ok('a value is cut to what a run accepts (4000)', load(s, 'alice', 'long', '').rows[0].v.length === 4000 && readFileSync(new URL('../api/workers.ts', import.meta.url), 'utf8').includes('.slice(0, 4000)'));

console.log(`\n${failed ? 'FAILED' : 'ok'}: ${pass} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
