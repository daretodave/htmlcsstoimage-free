// Test inputs of the Workers IDE: parameter rows and format, kept per signed-in handle and worker in localStorage. No DOM in here: scripts/ide-test.ts runs it in Node.
export const KEY = 'hcf_worker_inputs', CAP = 500_000; // one entry for everything; above CAP characters the workers changed longest ago are dropped
export const FORMATS = ['png', 'gif', 'mp4', 'webm', 'svg'];
const PREFILL = { oneshot: { prompt: 'a neon sunrise poster for a jazz night' } };

/** Parameter names the code reads (ctx.params.x or ctx.params['x']), in order. */
export const guess = (src) => [...new Set([...src.matchAll(/ctx\.params\.([A-Za-z_]\w*)|ctx\.params\[['"]([\w.-]+)['"]\]/g)].map((m) => m[1] || m[2]))];

/** A worker opened for the first time: a row per name in the code, or one blank row. */
export function first(src, tpl) {
  const seen = guess(src), rows = seen.map((k) => ({ k, v: PREFILL[tpl]?.[k] ?? '' }));
  return { fmt: 'png', seen, rows: rows.length ? rows : [{ k: '', v: '' }] };
}

/**
 * The rows after a code change. Rows with a value, rows added by hand (`own`) and the row being typed in (`busy`) always stay, as the same objects.
 * `seen` is what the code read last time: only a name that is new gets a row, so one that was removed by hand does not come back.
 */
export function merge({ rows, seen }, src, busy) {
  const names = guess(src), out = rows.filter((r) => r.own || r.v || r === busy || names.includes(r.k));
  for (const k of names) if (!seen.includes(k) && !out.some((r) => r.k === k)) out.push({ k, v: '' });
  if (!out.length) out.push(rows.find((r) => !r.k) ?? { k: '', v: '' });
  return { seen: names, rows: out };
}

/** The rows a run and the URLs carry. A row that is only there because the code reads the name counts once it has a value: until then the worker's own default applies, as in a URL without it. */
export const sent = (rows) => rows.filter((r) => r.k && (r.v || r.own));

// ---- storage: every call survives a blocked, full or damaged localStorage (the inputs then last as long as the page) ----
const read = (store) => { try { const j = JSON.parse(store.getItem(KEY)); return j && typeof j === 'object' && !Array.isArray(j) ? j : {}; } catch { return {}; } };
function write(store, all) {
  try {
    let s = JSON.stringify(all);
    for (const id of Object.keys(all)) { if (s.length <= CAP) break; delete all[id]; s = JSON.stringify(all); } // oldest first: save() re-inserts at the end
    s === '{}' ? store.removeItem(KEY) : store.setItem(KEY, s);
  } catch {}
}
const text = (x, max) => (typeof x === 'string' ? x.slice(0, max) : ''), list = (x) => (Array.isArray(x) ? x.slice(0, 100) : []);
/** Only the expected shape, cut to size, on the way in and out. 4000 characters is all a run takes of a value (api/workers.ts). */
const tidy = (t) => ({ fmt: FORMATS.includes(t.fmt) ? t.fmt : 'png', seen: list(t.seen).map((k) => text(k, 200)).filter(Boolean), rows: list(t.rows).map((r) => ({ k: text(r?.k, 200), v: text(r?.v, 4000), ...(r?.own ? { own: true } : {}) })) });

/** What was kept for this worker, brought up to date with its code; a first open if there is nothing. */
export function load(store, handle, name, src) {
  const e = read(store)[handle + '/' + name]; if (!e) return first(src);
  const t = tidy(e); return { ...t, ...merge(t, src) };
}
export function save(store, handle, name, t) {
  const all = read(store), id = handle + '/' + name, e = tidy(t); delete all[id];
  if (JSON.stringify(e).length < CAP) all[id] = e;
  write(store, all);
}
/** Drops this account's workers for which `gone(name)` is true. */
export function forget(store, handle, gone) {
  const all = read(store), ids = Object.keys(all).filter((id) => id.startsWith(handle + '/') && gone(id.slice(handle.length + 1)));
  if (ids.length) { for (const id of ids) delete all[id]; write(store, all); }
}
