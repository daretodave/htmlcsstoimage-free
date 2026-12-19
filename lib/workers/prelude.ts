// JavaScript that runs INSIDE the QuickJS sandbox before the worker code. Plain ES2020, no backticks or ${ here (it lives in a template string).
// It receives four host functions (__call, __log, __done, __secret), keeps them in a closure and deletes them from the global scope,
// so worker code can only reach the host through the frozen `ctx` object. Everything crossing the boundary is a string.
export const PRELUDE = String.raw`(function () {
'use strict';
const g = globalThis;
g.__boot = function boot(factory, cfgJson) {
  const hostCall = g.__call, hostLog = g.__log, hostDone = g.__done, hostSecret = g.__secret;
  delete g.__boot; delete g.__call; delete g.__log; delete g.__done; delete g.__secret;
  const J = JSON, parse = J.parse, str = J.stringify, freeze = Object.freeze;
  const cfg = parse(cfgJson);

  // deterministic Math.random: seeded by the request params, so the same input draws the same picture
  let seed = cfg.seed >>> 0;
  Object.defineProperty(Math, 'random', { configurable: true, writable: true, value: function random() {
    seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  } });

  const fmt = (a) => {
    if (typeof a === 'string') return a;
    if (a instanceof Error) return String(a.stack || a.message || a);
    try { const s = str(a); return s === undefined ? String(a) : s; } catch (e) { return String(a); }
  };
  const emit = (lvl) => function (...args) { hostLog(lvl, args.map(fmt).join(' ')); };
  const log = emit('log');
  Object.defineProperty(g, 'console', { configurable: true, writable: true, value: freeze({ log, info: emit('info'), warn: emit('warn'), error: emit('error'), debug: log }) });

  // ---- small web-ish helpers (QuickJS has none of these) ----
  const dec = (s) => { try { return decodeURIComponent(String(s).replace(/\+/g, ' ')); } catch (e) { return String(s); } };
  const enc = (s) => encodeURIComponent(s).replace(/%20/g, '+');
  class URLSearchParams {
    constructor(init) {
      this._l = [];
      if (typeof init === 'string') { init = init.replace(/^\?/, ''); if (init) for (const p of init.split('&')) { if (!p) continue; const i = p.indexOf('='); this._l.push(i < 0 ? [dec(p), ''] : [dec(p.slice(0, i)), dec(p.slice(i + 1))]); } }
      else if (init && typeof init === 'object') for (const [k, v] of (Symbol.iterator in init ? Array.from(init) : Object.entries(init))) this._l.push([String(k), String(v)]);
    }
    get(k) { const e = this._l.find((x) => x[0] === k); return e ? e[1] : null; }
    getAll(k) { return this._l.filter((x) => x[0] === k).map((x) => x[1]); }
    has(k) { return this._l.some((x) => x[0] === k); }
    append(k, v) { this._l.push([String(k), String(v)]); }
    set(k, v) { const i = this._l.findIndex((x) => x[0] === k); if (i < 0) this._l.push([String(k), String(v)]); else { this._l[i][1] = String(v); this._l = this._l.filter((x, j) => j <= i || x[0] !== k); } }
    delete(k) { this._l = this._l.filter((x) => x[0] !== k); }
    forEach(f) { for (const [k, v] of this._l) f(v, k, this); }
    entries() { return this._l.map((x) => [x[0], x[1]])[Symbol.iterator](); }
    keys() { return this._l.map((x) => x[0])[Symbol.iterator](); }
    values() { return this._l.map((x) => x[1])[Symbol.iterator](); }
    [Symbol.iterator]() { return this.entries(); }
    toString() { return this._l.map(([k, v]) => enc(k) + '=' + enc(v)).join('&'); }
  }
  class URL {
    constructor(u, base) {
      u = String(u);
      let m = u.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):\/\/([^/?#]*)([^?#]*)(\?[^#]*)?(#.*)?$/);
      if (!m && base !== undefined) { const b = new URL(base); const p = u.startsWith('/') ? u : b.pathname.replace(/[^/]*$/, '') + u; m = (b.protocol + '//' + b.host + p).match(/^([a-zA-Z][a-zA-Z0-9+.-]*):\/\/([^/?#]*)([^?#]*)(\?[^#]*)?(#.*)?$/); }
      if (!m) throw new TypeError('Invalid URL: ' + u);
      this.protocol = m[1].toLowerCase() + ':'; this.host = m[2].toLowerCase(); this.pathname = m[3] || '/'; this.search = m[4] && m[4] !== '?' ? m[4] : ''; this.hash = m[5] && m[5] !== '#' ? m[5] : '';
      const hp = this.host.split(':'); this.hostname = hp[0]; this.port = hp[1] || '';
      this.searchParams = new URLSearchParams(this.search);
    }
    get origin() { return this.protocol + '//' + this.host; }
    get href() { const q = this.searchParams.toString(); return this.origin + this.pathname + (q ? '?' + q : '') + this.hash; }
    toString() { return this.href; }
    toJSON() { return this.href; }
  }
  class TextEncoder {
    get encoding() { return 'utf-8'; }
    encode(s) { const e = unescape(encodeURIComponent(String(s === undefined ? '' : s))); const u = new Uint8Array(e.length); for (let i = 0; i < e.length; i++) u[i] = e.charCodeAt(i); return u; }
  }
  class TextDecoder {
    get encoding() { return 'utf-8'; }
    decode(b) { let s = ''; const u = b instanceof Uint8Array ? b : new Uint8Array(b || 0); for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); try { return decodeURIComponent(escape(s)); } catch (e) { return s; } }
  }
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const btoa = (s) => { s = String(s); let o = ''; for (let i = 0; i < s.length; i += 3) { const a = s.charCodeAt(i), b = s.charCodeAt(i + 1), c = s.charCodeAt(i + 2); if (a > 255 || b > 255 || c > 255) throw new Error('btoa: Latin-1 only'); const n = (a << 16) | ((b || 0) << 8) | (c || 0); o += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + (i + 1 < s.length ? B64[(n >> 6) & 63] : '=') + (i + 2 < s.length ? B64[n & 63] : '='); } return o; };
  const atob = (s) => { s = String(s).replace(/[=\s]+$/g, ''); let o = '', bits = 0, acc = 0; for (const ch of s) { const v = B64.indexOf(ch); if (v < 0) throw new Error('atob: invalid character'); acc = (acc << 6) | v; bits += 6; if (bits >= 8) { bits -= 8; o += String.fromCharCode((acc >> bits) & 255); } } return o; };
  for (const [k, v] of Object.entries({ URL, URLSearchParams, TextEncoder, TextDecoder, btoa, atob })) Object.defineProperty(g, k, { configurable: true, writable: true, value: v });

  // ---- ctx: the only door to the outside world ----
  const call = async (op, args) => {
    const r = parse(await hostCall(op, str(args)));
    if (!r.ok) { const e = new Error(r.e.message); if (r.e.code) e.code = r.e.code; throw e; }
    return r.v;
  };
  const results = new WeakMap(); // Result objects we issued -> host-side render id (a Result can't be forged)
  const render = async (o) => {
    if (!o || typeof o !== 'object') throw new TypeError('ctx.render(options) needs an options object: { html, css?, width?, height?, format? }');
    const r = await call('render', Object.assign({}, o, { format: o.format === undefined ? cfg.format : o.format }));
    const res = freeze({ type: r.type, format: r.format, width: r.width, height: r.height, bytes: r.bytes });
    results.set(res, r.id); return res;
  };
  const ctx = freeze({
    params: freeze(Object.assign({}, cfg.params)),
    format: cfg.format,
    worker: freeze(Object.assign({}, cfg.worker)),
    render,
    claude: async (prompt, o) => call('claude', { prompt: String(prompt), system: o && o.system !== undefined ? String(o.system) : undefined, maxTokens: o && o.maxTokens }),
    fetch: async (url, init) => {
      const r = await call('fetch', { url: String(url), init: init || {} });
      const h = r.headers || {};
      return freeze({ ok: r.status >= 200 && r.status < 300, status: r.status, headers: freeze({ get: (n) => { const v = h[String(n).toLowerCase()]; return v === undefined ? null : v; } }), text: async () => r.body, json: async () => parse(r.body) });
    },
    secrets: freeze({ get: (n) => { const v = hostSecret(String(n)); return v === undefined || v === null ? undefined : v; }, has: (n) => { const v = hostSecret(String(n)); return v !== undefined && v !== null; } }),
    cache: freeze({
      get: async (k) => { const v = await call('cacheGet', { key: String(k) }); return v === null || v === undefined ? null : parse(v); },
      set: async (k, v, o) => { await call('cacheSet', { key: String(k), value: str(v === undefined ? null : v), ttl: o && o.ttl }); },
    }),
    log,
    now: () => Date.now(),
  });

  const errInfo = (e) => { try { return { name: String((e && e.name) || 'Error'), message: String(e && e.message !== undefined ? e.message : e), stack: String((e && e.stack) || ''), code: e && e.code ? String(e.code) : undefined }; } catch (x) { return { name: 'Error', message: 'worker failed', stack: '' }; } };
  (async () => {
    const exp = {}, mod = { exports: exp };
    factory(exp, mod);
    const main = exp.default !== undefined ? exp.default : (typeof mod.exports === 'function' ? mod.exports : undefined);
    if (typeof main !== 'function') throw new Error('A worker must export a default function: export default async function (ctx: Ctx) { ... }');
    const out = await main(ctx);
    let id = null;
    if (out && typeof out === 'object' && results.has(out)) id = results.get(out);
    else if (out && typeof out === 'object' && typeof out.html === 'string') id = results.get(await render(out));
    else throw new Error('Return the result of ctx.render(...), for example: return ctx.render({ html, css }).');
    hostDone(1, str({ id }));
  })().catch((e) => { try { hostDone(0, str(errInfo(e))); } catch (x) { hostDone(0, '{"message":"worker failed"}'); } });
};
})();`;
