import { engine } from './sumi.js';
import { fillFrame } from './expr.js';
import { nodeInline } from './render.js';
import { normalizeOptions } from './options.js';
export { fillFrame } from './expr.js';

/**
 * GIF (encoded by Sumi): pass `frames` (array of HTML strings) OR `html` containing {{t}} (0..1 progress), {{i}} (frame #),
 * {{n}} (frame count), {{s}} (seconds) with `frameCount`. `fps` sets speed. Max 60 frames, 1000px per side.
 * `seamless` (default) runs t over 0 .. (n-1)/n so the last frame leads straight into the first one.
 */
export async function renderGif({ html = '', css = '', frames, frameCount = 24, fps = 12, width = 600, height, background = '#ffffff', loop = true, seamless = true, standards }) {
  width = Math.min(1000, Math.max(16, Number(width) || 600));
  if (height) height = Math.min(1000, Math.max(16, Number(height) || 340));
  fps = Math.min(30, Math.max(1, Number(fps) || 12));
  const list = Array.isArray(frames) && frames.length ? frames.map(String) : null;
  const n = list ? list.length : Math.min(60, Math.max(2, Math.round(Number(frameCount) || 24)));
  if (n > 60) throw new Error('GIFs are limited to 60 frames.');
  const o = normalizeOptions({ width, height, background, standards });
  const Sumi = await engine();
  // Templates are filled here so loops can be seamless (t = i/n); Sumi gets finished frames, the stylesheet rides along as a trailing <style>.
  const out = [], memo = new Map();
  for (let i = 0; i < n; i++) {
    const vars = { t: n > 1 ? (seamless ? i / n : i / (n - 1)) : 0, i, n, s: i / fps };
    const src = await nodeInline(fillFrame(list ? list[i] : html, vars), fillFrame(css, vars), memo);
    out.push(src.css ? `${src.html}<style>${src.css}</style>` : src.html);
  }
  const body = await Sumi.renderGif('', { ...o, frames: out, fps, loop: loop !== false });
  return { body: Buffer.from(body), type: 'image/gif' };
}
