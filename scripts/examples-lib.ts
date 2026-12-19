// Shared by seed-examples / examples-test / examples-sheet: runs an example worker in the REAL sandbox with the demo's limits,
// with recorded fixtures standing in for ctx.fetch and ctx.claude, and small pixel checks (blank? loop seamless?).
import { renderImage, renderPng } from '../lib/render.js';
import { fillFrame } from '../lib/gif.js';
import { runSandbox } from '../lib/workers/sandbox.js';
import { compileWorker } from '../lib/workers/compile.js';
import { cleanRender } from '../lib/workers/run.js';
import { DEMO } from '../lib/workers/demo.js';
import { callClaude } from '../lib/workers/claude.js';
import { decodePng } from './png.mjs';
import type { ExampleWorker } from '../lib/examples/types.js';

export type Mode = 'ok' | 'fail' | 'garbage';
export type RunOpts = {
  params?: Record<string, string>;
  /** ctx.fetch: recorded answers (default), HTTP 500, or a 200 with a body that is not JSON. */
  fetch?: Mode;
  /** ctx.claude: the recorded reply (default), a thrown error, or an empty/odd reply. */
  claude?: Mode | 'real';
  /** Turn gif/mp4 renders into one PNG still (at progress t) instead of encoding the animation: for sample images and contact sheets. */
  still?: number;
  /** ctx.format (the URL extension). Default: gif for animated workers, png for the rest. */
  format?: string;
};
export type RenderLog = { opts: Record<string, any>; ms: number; bytes: number };
export type RunResult = {
  ok: boolean; error?: string; line?: number; cpuMs: number; wallMs: number; logs: string[];
  body?: Buffer; type?: string; format?: string; renders: RenderLog[]; fetched: string[]; claudeSaid: string[];
};

export const GARBAGE_CLAUDE = '\n\n   ';
const pngSize = (b: Buffer) => ({ width: b.readUInt32BE(16), height: b.readUInt32BE(20) });

/** Frame count and fps the encoder will use for these render options (mirrors lib/gif.js and lib/video.js defaults). */
export function frameInfo(c: Record<string, any>) {
  const gif = c.format === 'gif';
  const fps = Math.min(30, Math.max(1, Math.round(Number(c.fps) || (gif ? 12 : 30))));
  const n = Math.round(Number(c.frameCount) || (gif ? 24 : (Number(c.duration) || 3) * fps));
  return { n, fps, seconds: n / fps };
}

/** One PNG frame of an animation: progress `t` of the loop (the encoder uses i/n, so t=0.25 is frame n/4). */
export async function stillFrame(c: Record<string, any>, t: number): Promise<Buffer> {
  const { n, fps } = frameInfo(c);
  const i = t >= 1 ? n : Math.round(n * t);
  const vars = { t: i / n, i, n, s: i / fps };
  const r = await renderPng({ html: fillFrame(c.html, vars), css: fillFrame(c.css ?? '', vars), width: c.width, height: c.height, background: c.background ?? "#ffffff", memo: undefined });
  return r.png;
}

export async function runExample(w: ExampleWorker, o: RunOpts = {}): Promise<RunResult> {
  const renders: RenderLog[] = [], fetched: string[] = [], claudeSaid: string[] = [];
  const fx = w.fixtures ?? {};
  const params = o.params ?? {};
  const animated = w.category === 'animated';
  const res = await runSandbox({
    js: compileWorker(w.source), params, format: o.format ?? (animated ? 'gif' : 'png'), worker: { name: w.name, version: 1, owner: 'hcf' },
    secret: () => undefined, redact: (s) => s,
    limits: { cpuMs: DEMO.cpuMs, memoryBytes: DEMO.memoryBytes, hostCalls: DEMO.hostCalls },
    caps: { render: DEMO.renders, claude: DEMO.claudeCalls },
    ops: {
      render: async (a) => {
        const c = cleanRender(a);
        const t0 = performance.now();
        let buf: Buffer, type: string, format = c.format;
        if (o.still !== undefined && c.format !== 'png') { buf = await stillFrame(c, o.still); type = 'image/png'; format = 'png'; }
        else { const r = await renderImage(c); buf = Buffer.from(r.body); type = r.type; }
        renders.push({ opts: c, ms: Math.round(performance.now() - t0), bytes: buf.length });
        return { body: buf, type, format, ...(format === 'png' ? pngSize(buf) : {}) };
      },
      fetch: async (a) => {
        const url = String(a.url); fetched.push(url);
        if (o.fetch === 'fail') return { status: 500, headers: {}, body: 'upstream error' };
        if (o.fetch === 'garbage') return { status: 200, headers: { 'content-type': 'text/html' }, body: '<html>nope</html>' };
        const hit = Object.entries(fx.fetch ?? {}).find(([k]) => url.includes(k));
        if (!hit) return { status: 404, headers: {}, body: '' };
        return { status: 200, headers: { 'content-type': 'application/json' }, body: typeof hit[1] === 'string' ? hit[1] : JSON.stringify(hit[1]) };
      },
      claude: async (a) => {
        if (o.claude === 'fail') throw Object.assign(new Error('Claude is unavailable right now.'), { code: 'claude_unavailable' });
        if (o.claude === 'garbage') return GARBAGE_CLAUDE;
        if (o.claude === 'real') {
          const r = await callClaude({ owner: 'seed', prompt: a.prompt, system: a.system, maxTokens: a.maxTokens, byoKey: process.env.ANTHROPIC_API_KEY });
          claudeSaid.push(r.text); return r.text;
        }
        const t = fx.claude ?? '';
        claudeSaid.push(t); return t;
      },
      cacheGet: async () => null, cacheSet: async () => null,
    },
  });
  if (!res.ok) return { ok: false, error: res.error!.message, line: res.error!.line, cpuMs: res.cpuMs, wallMs: res.wallMs, logs: res.logs, renders, fetched, claudeSaid };
  return { ok: true, cpuMs: res.cpuMs, wallMs: res.wallMs, logs: res.logs, body: res.render!.body, type: res.render!.type, format: res.render!.format, renders, fetched, claudeSaid };
}

/** Blank detector: how much of the picture is NOT the most common colour, and how many distinct colours there are. */
export function ink(png: Buffer) {
  const { w, h, px } = decodePng(png);
  const seen = new Map<number, number>();
  for (let i = 0; i < w * h; i++) { const k = ((px[i * 4] >> 2) << 16) | ((px[i * 4 + 1] >> 2) << 8) | (px[i * 4 + 2] >> 2); seen.set(k, (seen.get(k) ?? 0) + 1); }
  let top = 0; for (const v of seen.values()) if (v > top) top = v;
  return { width: w, height: h, colors: seen.size, ink: 1 - top / (w * h) };
}
export const isBlank = (png: Buffer) => { const k = ink(png); return k.ink < 0.01 || k.colors < 6; };

/** Fraction of pixels that differ visibly between two PNGs of the same size. */
export function diffRatio(a: Buffer, b: Buffer) {
  const A = decodePng(a), B = decodePng(b);
  if (A.w !== B.w || A.h !== B.h) return 1;
  let d = 0;
  for (let i = 0; i < A.w * A.h; i++) if (Math.abs(A.px[i * 4] - B.px[i * 4]) + Math.abs(A.px[i * 4 + 1] - B.px[i * 4 + 1]) + Math.abs(A.px[i * 4 + 2] - B.px[i * 4 + 2]) > 24) d++;
  return d / (A.w * A.h);
}

// ---------------------------------------------------------------- templates
import { fillTemplate } from '../lib/gallery.js';
import type { ExampleTemplate } from '../lib/examples/types.js';

/** Render options for a template exactly as /t/<id> builds them (every {{name|default}} takes its default). */
export function templateRenderOpts(t: ExampleTemplate) {
  const o: Record<string, any> = { html: fillTemplate(t.html, {}), css: fillTemplate(t.css, {}, true), width: t.width, height: t.height, format: t.format };
  if (t.format !== 'png') { o.duration = t.duration; o.fps = t.fps; }
  return o;
}
/** The finished template: a PNG for stills, the encoded GIF/MP4 for animations. */
export async function renderTemplateReal(t: ExampleTemplate) {
  const t0 = performance.now(); const r = await renderImage(templateRenderOpts(t));
  return { body: Buffer.from(r.body), type: r.type, ms: Math.round(performance.now() - t0) };
}
/** A PNG of the template (animations: the frame at progress `still`). */
export async function renderTemplatePng(t: ExampleTemplate, still = 0.3): Promise<Buffer> {
  const o = templateRenderOpts(t);
  if (t.format !== 'png') return stillFrame(o, still);
  return Buffer.from((await renderImage({ ...o, format: 'png' })).body);
}

/** Runs an example worker as if it was called as /w/hcf/<name>.<format> (ctx.format), encoding for real. */
export async function runExampleAs(w: ExampleWorker, format: 'png' | 'gif' | 'mp4'): Promise<RunResult> {
  return runExample(w, { params: w.params, format });
}
