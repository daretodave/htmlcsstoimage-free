import { Resvg } from '@resvg/resvg-js';
import gifenc from 'gifenc';
const { GIFEncoder, quantize, applyPalette } = gifenc;
import { buildSvg } from './render.js';
import { fillFrame } from './expr.js';
export { fillFrame } from './expr.js';


/**
 * GIF: pass `frames` (array of HTML strings) OR `html` containing {{t}} (0..1 progress), {{i}} (frame #), {{n}} (frame count)
 * with `frameCount`. `fps` sets speed. Max 60 frames, 1000px per side.
 */
export async function renderGif({ html = '', css = '', frames, frameCount = 24, fps = 12, width = 600, height, background = '#ffffff', loop = true, seamless = true }) {
  width = Math.min(1000, Math.max(16, Number(width) || 600));
  if (height) height = Math.min(1000, Math.max(16, Number(height) || 340));
  fps = Math.min(30, Math.max(1, Number(fps) || 12));
  const list = Array.isArray(frames) && frames.length ? frames.map(String) : null;
  const n = list ? list.length : Math.min(60, Math.max(2, Math.round(Number(frameCount) || 24)));
  if (n > 60) throw new Error('GIFs are limited to 60 frames.');
  const gif = GIFEncoder();
  const delay = Math.round(1000 / fps);
  for (let i = 0; i < n; i++) {
    // seamless: t runs 0 .. (n-1)/n so the last frame leads straight into the first (no duplicated frame at the loop point)
    const vars = { t: n > 1 ? (seamless ? i / n : i / (n - 1)) : 0, i, n, s: i / fps };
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
