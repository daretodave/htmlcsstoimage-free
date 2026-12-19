// The anonymous demo: POST /api/workers?action=demo runs TypeScript from a visitor (no account) in the SAME QuickJS sandbox as
// real Workers, with much stricter limits. Threat model: arbitrary code from anyone on the internet.
//   - code: 8 KB max, 1.5 s of CPU, 32 MB of memory, 12 host calls, fresh WASM instance per run (see sandbox.ts)
//   - nothing to steal: no secrets, no ctx.cache writes (reads are empty), no ctx.fetch (no network from the sandbox at all)
//   - ctx.render: PNG only, at most 2 renders and 2 s of renderer time per run, 2 megapixels, same safe-for-work text check as everywhere
//   - ctx.claude: at most 1 call per run, 3 per IP per UTC day (WORKERS_DEMO_CLAUDE_DAILY), and every call also counts against the shared AI_DAILY_CAP
//   - per IP: 20 runs a minute and 200 a day; a small global queue so a flood cannot starve real workers
//   - the response is a PNG of at most 1.5 MB (base64 in JSON), logs are capped, and error text is redacted
import { createHash } from 'node:crypto';
import { renderImage } from '../render.js';
import { assertSafe } from '../safety.js';
import { clientIp } from '../limits.js';
import { record } from '../stats.js';
import { runSandbox } from './sandbox.js';
import { compileWorker, CompileError } from './compile.js';
import { cleanRender } from './run.js';
import { callClaudeDemo } from './claude.js';
import * as store from './store.js';

export const DEMO = {
  sourceBytes: 8 * 1024, cpuMs: 1500, wallMs: 25_000, memoryBytes: 32 * 1024 * 1024, hostCalls: 12,
  renders: 2, renderBudgetMs: 2000, claudeCalls: 1, pixels: 2_000_000, maxPngBytes: 1_500_000,
  perMinute: 20, perDay: 200, maxParams: 8, maxParamLen: 200, maxLogLines: 20, concurrency: 2, queue: 4,
} as const;

const fail = (status: number, error: string, code?: string, extra: Record<string, any> = {}) => Object.assign(new Error(error), { status, code, ...extra });
const ipHash = (req: any) => createHash('sha256').update(clientIp(req)).digest('hex').slice(0, 24);

let active = 0; const waiters: (() => void)[] = [];
async function slot<T>(f: () => Promise<T>): Promise<T> {
  if (active >= DEMO.concurrency) {
    if (waiters.length >= DEMO.queue) throw fail(503, 'The demo is busy right now. Try again in a few seconds.', 'busy', { retry: 3 });
    await new Promise<void>((ok) => waiters.push(ok));
  }
  active++;
  try { return await f(); } finally { active--; waiters.shift()?.(); }
}

export type DemoOut = { status: number; body: Record<string, any>; headers?: Record<string, string> };

export async function runDemo(req: any, input: { source?: unknown; params?: unknown }): Promise<DemoOut> {
  const ip = ipHash(req);
  const source = typeof input.source === 'string' ? input.source : '';
  if (!source.trim()) throw fail(400, 'Send the worker TypeScript as "source".', 'bad_source');
  if (Buffer.byteLength(source) > DEMO.sourceBytes) throw fail(413, `The demo runs code up to ${DEMO.sourceBytes / 1024} KB. Sign in to run bigger workers.`, 'too_big');

  const m = await store.hit(`demo:${ip}`, DEMO.perMinute, 60);
  if (!m.ok) throw fail(429, `Slow down: the demo allows ${DEMO.perMinute} runs a minute. Try again in ${m.retry} s.`, 'rate_limit', { retry: m.retry });
  const d = await store.hit(`demod:${ip}`, DEMO.perDay, 86400);
  if (!d.ok) throw fail(429, `That is ${DEMO.perDay} demo runs today. Sign in for unlimited runs, or come back tomorrow.`, 'rate_limit_day', { retry: d.retry });

  const params: Record<string, string> = {};
  const raw = input.params && typeof input.params === 'object' && !Array.isArray(input.params) ? Object.entries(input.params as Record<string, unknown>) : [];
  if (raw.length > DEMO.maxParams) throw fail(400, `The demo takes up to ${DEMO.maxParams} parameters.`, 'bad_params');
  for (const [k, v] of raw) {
    if (!/^[A-Za-z0-9_.-]{1,40}$/.test(k)) throw fail(400, `Bad parameter name "${k.slice(0, 20)}".`, 'bad_params');
    const s = typeof v === 'string' ? v : typeof v === 'number' || typeof v === 'boolean' ? String(v) : '';
    if (s.length > DEMO.maxParamLen) throw fail(400, `Parameter "${k}" is too long (${DEMO.maxParamLen} characters max in the demo).`, 'bad_params');
    params[k] = s;
  }
  try { assertSafe(source, ...Object.values(params)); } catch (e: any) { throw fail(422, e.message, 'unsafe'); }

  let js: string;
  try { js = compileWorker(source); } catch (e: any) { if (e instanceof CompileError) return { status: 200, body: { ok: false, error: e.message, code: 'compile', line: e.line, column: e.column, logs: [], ms: 0, cpuMs: 0 } }; throw e; }

  return demoExecute(ip, js, params, req);
}

/** Runs compiled demo code under the demo limits. req is only used to count the render in the live counters (omit it for internal runs). */
export async function demoExecute(ip: string, js: string, params: Record<string, string>, req?: any): Promise<DemoOut> {
  return slot(async () => {
    const t0 = performance.now();
    let renderUsed = 0, claudeLeft: number | null = null;
    const res = await runSandbox({
      js, params, format: 'png', worker: { name: 'demo', version: 0, owner: 'demo' },
      secret: () => undefined, redact: (s) => s,
      limits: { cpuMs: DEMO.cpuMs, wallMs: DEMO.wallMs, memoryBytes: DEMO.memoryBytes, hostCalls: DEMO.hostCalls },
      caps: { render: DEMO.renders, claude: DEMO.claudeCalls, fetch: 0 },
      ops: {
        render: async (a) => {
          const c = cleanRender(a);
          if (c.format !== 'png') throw new Error('The demo draws PNG only. Sign in to use gif, mp4, webm or svg.');
          if ((c.width ?? 1200) * (c.height ?? 630) * (c.scale ?? 1) ** 2 > DEMO.pixels) throw new Error('That image is too large for the demo (2 megapixels max).');
          const left = DEMO.renderBudgetMs - renderUsed;
          if (left <= 0) throw new Error('The demo render budget (2 s) is used up.');
          const t = performance.now();
          let timer: any;
          try {
            const { body, type } = await Promise.race([renderImage(c), new Promise<never>((_, bad) => { timer = setTimeout(() => bad(new Error('The render took longer than the demo budget (2 s).')), left); })]);
            const buf = Buffer.from(body); if (buf.length > DEMO.maxPngBytes) throw new Error('The image is too heavy for the demo (1.5 MB max).');
            return { body: buf, type, format: 'png', width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
          } finally { clearTimeout(timer); renderUsed += performance.now() - t; }
        },
        fetch: async () => { throw Object.assign(new Error('ctx.fetch is switched off in the demo (no network access). Sign in to use it in your own workers.'), { code: 'demo_fetch' }); },
        cacheGet: async () => null,
        cacheSet: async () => null,
        claude: async (a) => { const r = await callClaudeDemo({ ipHash: ip, prompt: a.prompt, system: a.system, maxTokens: a.maxTokens }); claudeLeft = r.remaining; return r.text; },
      },
    });
    const ms = Math.round(performance.now() - t0);
    const logs = res.logs.slice(0, DEMO.maxLogLines);
    if (!res.ok) return { status: 200, body: { ok: false, error: res.error!.message, code: res.error!.code ?? res.error!.kind, line: res.error!.line, column: res.error!.column, logs, ms, cpuMs: res.cpuMs, claudeLeft } };
    const png = res.render!.body;
    if (png.length > DEMO.maxPngBytes) return { status: 200, body: { ok: false, error: 'The image is too heavy for the demo (1.5 MB max).', code: 'too_big', logs, ms, cpuMs: res.cpuMs } };
    if (req) await record(req, { route: 'demo', ms, bytes: png.length, format: 'png', status: 200, label: 'demo' }); // counts toward the live counter and the time spent rendering
    return { status: 200, body: { ok: true, type: res.render!.type, width: res.render!.width, height: res.render!.height, bytes: png.length, data: png.toString('base64'), logs, ms, cpuMs: res.cpuMs, claudeLeft } };
  });

}

