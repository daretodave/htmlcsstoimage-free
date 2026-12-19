// hcf-browser: the htmlcsstoimage-free pipeline running entirely in the browser, powered by Sumi (Rust compiled to WebAssembly).
// Shares lib/images.js, lib/options.js, lib/expr.js and lib/gallery.ts with the Node build.
import './no-auto.js';
import Sumi from '../vendor/sumi/sumi.js';
import './restore-auto.js';
import { inlineImages } from '../lib/images.js';
import { normalizeOptions, svgFromPng } from '../lib/options.js';
import { GALLERY, fillTemplate } from '../lib/gallery.js';
import { fillFrame } from '../lib/expr.js';
import { encodeVideo, videoSupported } from './video.js';

const DEFAULT_BASE = new URL('./', import.meta.url).href;
const DEFAULT_FONTS = [
  { name: 'Inter', url: 'fonts/Inter-400.ttf', weight: 400 },
  { name: 'Inter', url: 'fonts/Inter-700.ttf', weight: 700 },
];
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

let cfg = {};
let readyP = null;

/**
 * Optional. Called automatically on first render. Pass options to override where assets load from.
 * { base, wasm, fonts }  (wasm: URL string | bytes | WebAssembly.Module; fonts: [{name, weight, italic, url|data}], or false for none)
 */
export function init(opts = {}) {
  if (readyP) return readyP;
  cfg = opts;
  const base = new URL(opts.base ?? DEFAULT_BASE, typeof location !== 'undefined' ? location.href : undefined).href;
  const at = (p) => new URL(p, base).href;
  const wasm = opts.wasm ?? opts.sumiWasm;
  const fonts = opts.fonts === false ? false : (opts.fonts ?? DEFAULT_FONTS).map((f) => ({ name: f.name, weight: f.weight ?? 400, italic: !!(f.italic ?? f.style === 'italic'), ...(f.data || f.bytes ? { bytes: f.data ?? f.bytes } : { url: /^[a-z]+:/i.test(String(f.url)) ? String(f.url) : at(f.url) }) }));
  readyP = Sumi.init({
    ...(wasm && typeof wasm !== 'string' && !(wasm instanceof URL) ? { wasmBytes: wasm } : { wasmUrl: String(wasm ?? at('sumi_bg.wasm')) }),
    fonts, eager: true,
  }).then(() => undefined);
  readyP.catch(() => { readyP = null; }); // allow retry after a failed load
  return readyP;
}

// ---- images -----------------------------------------------------------------------------------------------
function sniff(u8) {
  const h = (...b) => b.every((x, i) => u8[i] === x);
  if (h(0x89, 0x50, 0x4e, 0x47)) return 'image/png';
  if (h(0xff, 0xd8, 0xff)) return 'image/jpeg';
  if (h(0x47, 0x49, 0x46)) return 'image/gif';
  if (h(0x52, 0x49, 0x46, 0x46)) return 'image/webp';
  const head = new TextDecoder().decode(u8.subarray(0, 256)).toLowerCase();
  if (head.includes('<svg') || head.includes('<?xml')) return 'image/svg+xml';
  return null;
}
function b64(u8) {
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}
// The small wasm only decodes PNG and GIF. JPEG, WebP, SVG ... are re-encoded to PNG with the browser's own decoder.
async function toPngDataUri(bytes, type) {
  if (typeof document === 'undefined' && typeof OffscreenCanvas === 'undefined') return `data:${type};base64,${b64(bytes)}`; // no canvas (Node): leave as is
  const blob = new Blob([bytes], { type });
  let bmp;
  try { bmp = await createImageBitmap(blob); } catch {
    if (typeof Image === 'undefined') throw new Error('image decode failed');
    const url = URL.createObjectURL(blob);
    try { const img = new Image(); img.src = url; await img.decode(); bmp = img; } finally { setTimeout(() => URL.revokeObjectURL(url), 0); }
  }
  const w = bmp.width || bmp.naturalWidth || 300, h = bmp.height || bmp.naturalHeight || 150;
  const canvas = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
  canvas.getContext('2d').drawImage(bmp, 0, 0, w, h);
  bmp.close?.();
  const out = canvas.convertToBlob ? await canvas.convertToBlob({ type: 'image/png' }) : await new Promise((ok) => canvas.toBlob(ok, 'image/png'));
  return 'data:image/png;base64,' + b64(new Uint8Array(await out.arrayBuffer()));
}
const NATIVE = /^image\/(png|gif)$/;
// fetch + inline as a data URI. CORS must allow it; failures reject and become a transparent pixel upstream.
async function imageDataUri(url) {
  if (/^data:/i.test(url)) {
    const m = url.match(/^data:([^;,]*)(;base64)?,/i);
    if (!m || NATIVE.test(m[1].toLowerCase()) || !m[2]) return url; // PNG/GIF (or non-base64 text) go straight through
    const bin = atob(url.slice(m[0].length));
    return toPngDataUri(Uint8Array.from(bin, (c) => c.charCodeAt(0)), m[1]);
  }
  const res = await fetch(url, { credentials: 'omit' });
  if (!res.ok) throw new Error('image ' + res.status);
  const buf = new Uint8Array(await res.arrayBuffer());
  if (buf.length > MAX_IMAGE_BYTES) throw new Error('image too large');
  const type = sniff(buf) ?? (res.headers.get('content-type') || '').split(';')[0];
  if (!/^image\//.test(type)) throw new Error('not an image');
  return NATIVE.test(type) ? `data:${type};base64,${b64(buf)}` : toPngDataUri(buf, type);
}

// ---- core -------------------------------------------------------------------------------------------------
async function prepared(html, o) {
  await init(cfg);
  const fetcher = o.imageFetcher ?? imageDataUri;
  if (!o.imageFetcher) fetcher.data = true;
  const src = await inlineImages(String(html), String(o.css ?? ''), fetcher);
  return { ...src, opts: normalizeOptions(o) };
}
async function pngOf(html, o) {
  const p = await prepared(html, o);
  const bytes = await Sumi.render(p.html, { ...p.opts, css: p.css });
  return { bytes, scale: p.opts.scale };
}

/** HTML -> PNG bytes. */
export async function render(html, opts = {}) { return (await pngOf(html, opts)).bytes; }

/**
 * HTML -> SVG string. Sumi has no vector output, so this is a valid SVG that embeds the rendered PNG as an <image>
 * (it scales, but it is not vector and its text is not selectable).
 */
export async function toSvg(html, opts = {}) {
  const { bytes, scale } = await pngOf(html, opts);
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return svgFromPng(b64(bytes), dv.getUint32(16), dv.getUint32(20), scale);
}

/** HTML -> PNG Blob. */
export async function toBlob(html, opts = {}) { return new Blob([await render(html, opts)], { type: 'image/png' }); }

/** HTML -> `data:image/png;base64,...` */
export async function toDataURL(html, opts = {}) { return 'data:image/png;base64,' + b64(await render(html, opts)); }

/** Paints the PNG onto a canvas (element or id), resizing it to the image. Returns the canvas. */
export async function toCanvas(canvas, html, opts = {}) {
  const el = typeof canvas === 'string' ? document.getElementById(canvas) : canvas;
  if (!el) throw new Error('hcf: canvas not found');
  const bmp = await createImageBitmap(await toBlob(html, opts));
  el.width = bmp.width; el.height = bmp.height;
  el.getContext('2d').drawImage(bmp, 0, 0);
  bmp.close?.();
  return el;
}

/**
 * HTML -> MP4 (H.264) Blob, encoded in the page with WebCodecs. {{t}} (0..1), {{i}}, {{n}}, {{s}} and math are evaluated per frame.
 * opts: { css, width (640), height, duration (3 s), fps (30), bitrate, background ('#ffffff'), onProgress(0..1) }
 */
export async function toVideo(html, opts = {}) {
  await init(cfg);
  return encodeVideo(async (h, c, ro) => (await pngOf(h, { ...ro, css: c, imageFetcher: opts.imageFetcher })).bytes, html, opts);
}
export { videoSupported };

// ---- templates --------------------------------------------------------------------------------------------
export const templates = Object.fromEntries(Object.entries(GALLERY).map(([id, t]) => [id, { id, name: t.name, description: t.description, width: t.width, height: t.height, vars: { ...t.vars } }]));

/** Built-in template -> { html, css, width, height } (values are escaped, defaults filled). */
export function templateParts(id, values = {}) {
  const t = GALLERY[id];
  if (!t) throw new Error(`hcf: unknown template "${id}" (have: ${Object.keys(GALLERY).join(', ')})`);
  const v = { ...(t.vars ?? {}), ...values };
  return { html: fillTemplate(t.html, v), css: fillTemplate(t.css ?? '', v, true), width: t.width, height: t.height };
}
/** Built-in gallery template -> PNG bytes. opts override width/height/scale/background/css (css is appended). */
export async function template(id, values = {}, opts = {}) {
  const p = templateParts(id, values);
  return render(p.html, { ...opts, css: p.css + '\n' + (opts.css ?? ''), width: opts.width ?? p.width, height: opts.height ?? p.height });
}
export async function templateDataURL(id, values = {}, opts = {}) { return 'data:image/png;base64,' + b64(await template(id, values, opts)); }

// ---- query mode -------------------------------------------------------------------------------------------
const RESERVED = new Set(['html', 'css', 'width', 'height', 'scale', 'bg', 'background', 'template', 'format']);
/** Parses "?html=..&css=..&width=.." or "?template=pr-banner&title=.." into { kind, html?, id?, values?, opts, format }. */
export function parseQuery(query) {
  const q = new URLSearchParams(String(query).replace(/^[^?]*\?/, '').replace(/^#/, ''));
  const num = (k) => (q.has(k) && q.get(k) !== '' ? Number(q.get(k)) : undefined);
  const opts = { css: q.get('css') ?? undefined, width: num('width'), height: num('height'), scale: num('scale'), background: q.get('bg') ?? q.get('background') ?? undefined };
  for (const k of Object.keys(opts)) if (opts[k] === undefined) delete opts[k];
  const format = q.get('format') === 'svg' ? 'svg' : 'png';
  if (q.has('template')) {
    const values = {};
    for (const [k, v] of q) if (!RESERVED.has(k)) values[k] = v;
    return { kind: 'template', id: q.get('template'), values, opts, format };
  }
  return { kind: 'html', html: q.get('html') ?? '', opts, format };
}
/** Query string -> data URL (PNG, or SVG with format=svg). */
export async function fromQuery(query, extra = {}) {
  const p = parseQuery(query);
  const opts = { ...p.opts, ...extra };
  let html = p.html, o = opts;
  if (p.kind === 'template') {
    const t = templateParts(p.id, p.values);
    html = t.html; o = { ...opts, css: t.css + '\n' + (opts.css ?? ''), width: opts.width ?? t.width, height: opts.height ?? t.height };
  }
  if (p.format === 'svg') return 'data:image/svg+xml;base64,' + b64(new TextEncoder().encode(await toSvg(html, o)));
  return toDataURL(html, o);
}

// ---- GIF-style templating helper (shared evaluator) ---------------------------------------------------------
export { fillFrame };

// ---- hydration --------------------------------------------------------------------------------------------
let chain = Promise.resolve(); // serialise renders; wasm layout is single threaded anyway
const queued = (fn) => (chain = chain.then(fn, fn));
const done = new WeakMap();

function hydrateImg(img) {
  const q = img.getAttribute('data-hcf');
  if (q == null || done.get(img) === q) return;
  done.set(img, q);
  img.setAttribute('data-hcf-state', 'loading');
  queued(async () => {
    try {
      const src = await fromQuery(q);
      if (done.get(img) !== q) return;
      img.src = src;
      img.setAttribute('data-hcf-state', 'done');
      img.dispatchEvent(new CustomEvent('hcf:render', { bubbles: true }));
    } catch (e) {
      img.setAttribute('data-hcf-state', 'error');
      console.warn('[hcf]', e);
      img.dispatchEvent(new CustomEvent('hcf:error', { bubbles: true, detail: e }));
    }
  });
}

/** Renders every `img[data-hcf]` under root. */
export function hydrate(root = document) {
  root.querySelectorAll?.('img[data-hcf]').forEach(hydrateImg);
  if (root.matches?.('img[data-hcf]')) hydrateImg(root);
}

let observer;
/** Hydrates now and keeps watching for new / changed `img[data-hcf]` and `<hcf-img>`. */
export function observe(root = document) {
  hydrate(root);
  if (observer || typeof MutationObserver === 'undefined') return;
  observer = new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === 'attributes') hydrateImg(m.target);
      else m.addedNodes.forEach((n) => n.nodeType === 1 && hydrate(n));
    }
  });
  observer.observe(root.documentElement ?? root, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-hcf'] });
}

if (typeof HTMLElement !== 'undefined' && typeof customElements !== 'undefined' && !customElements.get('hcf-img')) {
  customElements.define('hcf-img', class HcfImg extends HTMLElement {
    static observedAttributes = ['query', 'alt'];
    connectedCallback() { this.#sync(); }
    attributeChangedCallback() { if (this.isConnected) this.#sync(); }
    #sync() {
      let img = this.querySelector(':scope > img');
      if (!img) { img = document.createElement('img'); img.style.maxWidth = '100%'; this.appendChild(img); }
      img.alt = this.getAttribute('alt') ?? '';
      const q = this.getAttribute('query') ?? '';
      img.setAttribute('data-hcf', q);
      hydrateImg(img); // deduped against the MutationObserver
    }
  });
}

const autoOff = (() => { try { return new URL(import.meta.url).searchParams.get('auto') === '0'; } catch { return false; } })();
if (typeof document !== 'undefined' && !autoOff) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => observe(), { once: true });
  else observe();
}

const Hcf = { init, render, toSvg, toBlob, toDataURL, toCanvas, toVideo, videoSupported, template, templateDataURL, templateParts, templates, fromQuery, parseQuery, hydrate, observe, fillFrame };
export default Hcf;
if (typeof window !== 'undefined') window.Hcf ??= Hcf;
