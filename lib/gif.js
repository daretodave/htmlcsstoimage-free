import { Resvg } from '@resvg/resvg-js';
import gifenc from 'gifenc';
const { GIFEncoder, quantize, applyPalette } = gifenc;
import { buildSvg } from './render.js';

// Tiny safe expression evaluator for {{ t*360 }}, {{ sin(t*6.283)*20 }} ... (no eval).
function evalExpr(src, vars) {
  const toks = src.match(/\d*\.?\d+|[a-z]+|[-+*/%(),]/gi);
  if (!toks || toks.join('') !== src.replace(/\s+/g, '')) throw new Error(`Bad expression: {{${src}}}`);
  let i = 0;
  const FN = { sin: Math.sin, cos: Math.cos, abs: Math.abs, round: Math.round, floor: Math.floor, ceil: Math.ceil, sqrt: Math.sqrt, min: Math.min, max: Math.max };
  const peek = () => toks[i], next = () => toks[i++];
  function primary() {
    const t = next();
    if (t === undefined) throw new Error('Bad expression');
    if (t === '(') { const v = sum(); if (next() !== ')') throw new Error('Missing )'); return v; }
    if (t === '-') return -primary();
    if (t === '+') return primary();
    if (/^[\d.]/.test(t)) return parseFloat(t);
    const name = t.toLowerCase();
    if (peek() === '(') { next(); const args = []; if (peek() !== ')') { do args.push(sum()); while (peek() === ',' && next()); } if (next() !== ')') throw new Error('Missing )'); if (!FN[name]) throw new Error(`Unknown function ${name}`); return FN[name](...args); }
    if (name === 'pi') return Math.PI;
    if (name in vars) return vars[name];
    throw new Error(`Unknown variable ${name}`);
  }
  function prod() { let v = primary(); while (['*', '/', '%'].includes(peek())) { const o = next(), r = primary(); v = o === '*' ? v * r : o === '/' ? v / r : v % r; } return v; }
  function sum() { let v = prod(); while (['+', '-'].includes(peek())) { const o = next(), r = prod(); v = o === '+' ? v + r : v - r; } return v; }
  const out = sum();
  if (i !== toks.length) throw new Error(`Bad expression: {{${src}}}`);
  return Math.round(out * 1000) / 1000;
}

export const fillFrame = (text, vars) => String(text).replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (m, e) => (/^[\w\s.+\-*/%(),]+$/.test(e) ? String(evalExpr(e, vars)) : m));

/**
 * GIF: pass `frames` (array of HTML strings) OR `html` containing {{t}} (0..1 progress), {{i}} (frame #), {{n}} (frame count)
 * with `frameCount`. `fps` sets speed. Max 60 frames, 1000px per side.
 */
export async function renderGif({ html = '', css = '', frames, frameCount = 24, fps = 12, width = 600, height, background = '#ffffff', loop = true }) {
  width = Math.min(1000, Math.max(16, Number(width) || 600));
  if (height) height = Math.min(1000, Math.max(16, Number(height) || 340));
  fps = Math.min(30, Math.max(1, Number(fps) || 12));
  const list = Array.isArray(frames) && frames.length ? frames.map(String) : null;
  const n = list ? list.length : Math.min(60, Math.max(2, Math.round(Number(frameCount) || 24)));
  if (n > 60) throw new Error('GIFs are limited to 60 frames.');
  const gif = GIFEncoder();
  const delay = Math.round(1000 / fps);
  for (let i = 0; i < n; i++) {
    const vars = { t: n > 1 ? i / (n - 1) : 0, i, n, s: i / fps };
    const h = fillFrame(list ? list[i] : html, vars), c = fillFrame(css, vars);
    const { svg } = await buildSvg({ html: h, css: c, width, height, background });
    const r = new Resvg(svg, { background: background || '#ffffff' }).render();
    const px = r.pixels;
    const palette = quantize(px, 256);
    gif.writeFrame(applyPalette(px, palette), r.width, r.height, { palette, delay, repeat: loop === false ? -1 : 0 });
  }
  gif.finish();
  return { body: Buffer.from(gif.bytes()), type: 'image/gif' };
}
