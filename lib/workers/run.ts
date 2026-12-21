// Runs one worker: loads its code, wires the host operations the sandbox may call, and returns the rendered bytes.
import { renderImage } from '../render.js';
import { safeFetch } from '../net.js';
import { assertSafe, visibleText } from '../safety.js';
import { runSandbox, redactor, type SandboxError, type Rendered } from './sandbox.js';
import { callClaude } from './claude.js';
import * as store from './store.js';
import { LIMITS } from './types.js';

export const FORMATS: Record<string, { type: string; ext: string }> = {
  png: { type: 'image/png', ext: 'png' }, gif: { type: 'image/gif', ext: 'gif' }, mp4: { type: 'video/mp4', ext: 'mp4' }, webm: { type: 'video/webm', ext: 'webm' }, svg: { type: 'image/svg+xml', ext: 'svg' },
};
const num = (v: any, lo: number, hi: number, name: string) => {
  if (v === undefined || v === null) return undefined;
  const n = Number(v); if (!Number.isFinite(n)) throw new Error(`${name} must be a number.`);
  return Math.min(hi, Math.max(lo, n));
};

/** Validates ctx.render options coming out of the sandbox (untrusted) into what renderImage accepts. */
export function cleanRender(o: any): Record<string, any> {
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('ctx.render needs an options object.');
  if (typeof o.html !== 'string' || !o.html.trim()) throw new Error('ctx.render needs a non-empty "html" string.');
  const css = o.css === undefined || o.css === null ? '' : o.css;
  if (typeof css !== 'string') throw new Error('"css" must be a string.');
  if (o.html.length + css.length > LIMITS.maxRenderHtml) throw new Error('html + css are too large (200 KB max).');
  const format = String(o.format ?? 'png').toLowerCase();
  if (!FORMATS[format]) throw new Error(`format must be one of ${Object.keys(FORMATS).join(', ')} (got "${String(o.format).slice(0, 12)}").`);
  assertSafe(visibleText(o.html)); // same safe-for-work check as every other public feature
  const out: Record<string, any> = { html: o.html, css, format };
  const set = (k: string, v: any) => { if (v !== undefined) out[k] = v; };
  set('width', num(o.width, 16, 4000, 'width')); set('height', num(o.height, 16, 4000, 'height')); set('scale', num(o.scale, 0.25, 4, 'scale'));
  set('duration', num(o.duration, 0.1, 6, 'duration')); set('fps', num(o.fps, 1, 30, 'fps')); set('frameCount', num(o.frameCount, 2, 60, 'frameCount'));
  if (o.background !== undefined) { const b = String(o.background); if (!/^[#\w(),.%\s-]{1,64}$/.test(b)) throw new Error('background must be a CSS color.'); out.background = b; }
  if (o.standards === true) out.standards = true;
  if ((out.width ?? 1200) * (out.height ?? 630) * (out.scale ?? 1) ** 2 > 16_000_000) throw new Error('That image is too large (16 megapixels max).');
  return out;
}

const HEADER_OK = /^(accept|accept-language|authorization|content-type|user-agent|if-none-match|x-[\w-]{1,40})$/i;
export function cleanFetch(url: any, init: any) {
  if (typeof url !== 'string' || url.length > 2000) throw new Error('ctx.fetch needs a URL string.');
  const method = String(init?.method ?? 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'POST') throw new Error('ctx.fetch supports GET and POST.');
  const headers: Record<string, string> = {};
  const entries = Object.entries(init?.headers ?? {});
  if (entries.length > 12) throw new Error('Too many headers (12 max).');
  for (const [k, v] of entries) {
    if (!HEADER_OK.test(k)) throw new Error(`Header "${k.slice(0, 30)}" is not allowed.`);
    const val = String(v); if (val.length > 2000 || /[\r\n]/.test(val)) throw new Error('Bad header value.');
    headers[k.toLowerCase()] = val;
  }
  let body: string | undefined;
  if (init?.body !== undefined && init?.body !== null) { if (method !== 'POST') throw new Error('Only POST requests have a body.'); body = String(init.body); if (body.length > 100_000) throw new Error('Request body too large (100 KB max).'); }
  return { url, method, headers, body };
}

/** One shape for both results (ok: true has body/type/...; ok: false has status/error/...). */
export type Outcome = {
  ok: boolean; logs: string[]; cpuMs: number; ms: number; claudeRemaining: number | null;
  body?: Buffer; type?: string; format?: string; width?: number; height?: number; hostCalls?: number;
  status?: number; error?: string; kind?: string; code?: string; line?: number; column?: number;
};

const statusFor = (e: SandboxError) => (e.code === 'claude_quota' ? 429 : e.code === 'unsafe' ? 422 : e.code === 'claude_resting' || e.code === 'claude_disabled' ? 503 : e.kind === 'timeout' ? 504 : e.kind === 'memory' || e.kind === 'limit' ? 422 : e.kind === 'syntax' ? 500 : 500);

export async function executeWorker(meta: store.Meta, o: { params: Record<string, string>; ext: string; js?: string }): Promise<Outcome> {
  const t0 = performance.now();
  const code = o.js ? { js: o.js } : await store.getCode(meta.id, meta.version);
  if (!code) return { ok: false, status: 500, kind: 'error', error: 'This worker version has no code (deleted?).', logs: [], cpuMs: 0, ms: 0, claudeRemaining: null };
  const secrets = await store.secretReader(meta);
  const redact = redactor(() => secrets.revealed());
  let claudeRemaining: number | null = null;
  const res = await runSandbox({
    js: code.js, params: o.params, format: o.ext, worker: { name: meta.name, version: meta.version, owner: meta.handle },
    secret: (n) => secrets.get(n), redact,
    ops: {
      render: async (a) => { const c = cleanRender(a); const { body, type } = await renderImage(c); const buf = Buffer.from(body); const w = type === 'image/png' ? buf.readUInt32BE(16) : undefined, h = type === 'image/png' ? buf.readUInt32BE(20) : undefined; return { body: buf, type, format: c.format, width: w, height: h } satisfies Rendered; },
      fetch: async (a) => {
        const c = cleanFetch(a.url, a.init);
        const r = await safeFetch(c.url, { httpsOnly: true, maxBytes: 1_000_000, timeoutMs: 6000, method: c.method, headers: c.headers, body: c.body, allowErrors: true, accept: c.headers.accept ?? '*/*' });
        return { status: r.status, headers: { 'content-type': r.contentType }, body: r.body.toString('utf8') };
      },
      claude: async (a) => {
        const byo = secrets.get('ANTHROPIC_API_KEY');
        const r = await callClaude({ owner: meta.owner, prompt: a.prompt, system: a.system, maxTokens: a.maxTokens, byoKey: byo });
        if (r.remaining !== null) claudeRemaining = r.remaining;
        return r.text;
      },
      cacheGet: async (a) => store.kvGet(meta.id, String(a.key).slice(0, 200)),
      cacheSet: async (a) => {
        if (typeof a.value !== 'string') throw new Error('bad value');
        await store.kvSet(meta.id, String(a.key).slice(0, 200), a.value, Math.min(30 * 86400, Math.max(1, Math.floor(Number(a.ttl) || 3600))));
        return null;
      },
    },
  });
  const ms = Math.round(performance.now() - t0);
  if (!res.ok) return { ok: false, status: statusFor(res.error), kind: res.error.kind, error: res.error.message, code: res.error.code, line: res.error.line, column: res.error.column, logs: res.logs, cpuMs: res.cpuMs, ms, claudeRemaining };
  if (res.render.body.length > LIMITS.maxResponseBytes) return { ok: false, status: 413, kind: 'limit', error: `The result is ${(res.render.body.length / 1e6).toFixed(1)} MB; the limit is ${(LIMITS.maxResponseBytes / 1e6).toFixed(1)} MB. Use a smaller size, fewer frames or a lower fps.`, logs: res.logs, cpuMs: res.cpuMs, ms, claudeRemaining };
  return { ok: true, body: res.render.body, type: res.render.type, format: res.render.format, width: res.render.width, height: res.render.height, logs: res.logs, cpuMs: res.cpuMs, ms, claudeRemaining, hostCalls: res.hostCalls };
}
