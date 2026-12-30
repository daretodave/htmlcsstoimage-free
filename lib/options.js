// Environment-neutral helpers shared by the Node pipeline and the browser build.
import { clamp } from './images.js';

/** `standards` turns on browser semantics (user-agent stylesheet, block + inline layout). Accepts true, 1, "1", "true", "on", "yes". */
export const truthy = (v) => v === true || v === 1 || /^(1|true|on|yes)$/i.test(String(v ?? ''));

/** Clamps the public options the same way for every output format; returns the Sumi call options. */
export function normalizeOptions({ width = 1200, height, scale = 1, background, bg, standards, time } = {}) {
  const o = { width: clamp(Number(width) || 1200, 16, 4000), scale: clamp(Number(scale) || 1, 0.25, 4) };
  if (height != null && height !== '') o.height = clamp(Number(height) || 630, 16, 4000);
  background = background || bg;
  if (background) o.background = String(background);
  if (truthy(standards)) o.standards = true;
  if (time != null && Number(time) >= 0) o.time = Math.min(3600, Number(time)); // seconds at which @keyframes are sampled; a still ignores them otherwise
  return o;
}

/** Sumi has no vector output: this is a valid SVG that wraps a rendered PNG (given as base64) as an embedded <image>. */
export function svgFromPng(pngBase64, w, h, scale = 1) {
  const cw = +(w / scale).toFixed(2), ch = +(h / scale).toFixed(2);
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${cw}" height="${ch}" viewBox="0 0 ${w} ${h}"><image width="${w}" height="${h}" xlink:href="data:image/png;base64,${pngBase64}"/></svg>`;
}
