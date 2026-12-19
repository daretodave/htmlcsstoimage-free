// Hcf.toVideo: frames from Sumi -> WebCodecs H.264 -> MP4 (mp4-muxer). Everything stays in the page.
import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import { fillFrame } from '../lib/expr.js';

const even = (n) => Math.max(2, Math.floor(n / 2) * 2);
// Baseline level 3.1 first (the requested profile), then 4.0 / 4.2 for frames larger than 720p.
const CODECS = ['avc1.42001f', 'avc1.420028', 'avc1.42002a'];

/** True when this browser has the WebCodecs pieces needed for `toVideo` (VideoEncoder + VideoFrame + a canvas). */
export function videoSupported() {
  return typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined' && (typeof OffscreenCanvas !== 'undefined' || typeof document !== 'undefined');
}

function makeCanvas(w, h) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}

/**
 * Renders `html` (+ `css`) as an H.264 MP4 and returns it as a Blob. `{{t}}` (0..1, seamless: i/n), `{{i}}`, `{{n}}`, `{{s}}` and
 * math are evaluated per frame, like GIFs. `renderPng(html, css)` must return PNG bytes with the final width/height.
 */
export async function encodeVideo(renderPng, html, { css = '', width = 640, height, duration = 3, fps = 30, bitrate, onProgress, background = '#ffffff', seamless = true, frames } = {}) {
  if (!videoSupported()) throw new Error('hcf: this browser has no WebCodecs VideoEncoder (try a current Chrome, Edge or Safari).');
  fps = Math.min(60, Math.max(1, Math.round(Number(fps) || 30)));
  const list = Array.isArray(frames) && frames.length ? frames.map(String) : null;
  const n = list ? list.length : Math.round((Number(duration) || 3) * fps);
  if (n < 2) throw new Error('hcf: a video needs at least 2 frames.');
  if (n > 1800) throw new Error('hcf: videos are limited to 1800 frames (for example 60 seconds at 30 fps).');
  const W = even(Math.min(4000, Math.max(16, Number(width) || 640)));
  const H = height ? even(Math.min(4000, Math.max(16, Number(height)))) : undefined;
  const ro = { width: W, ...(H ? { height: H } : {}), background };
  const frameAt = async (i) => {
    const vars = { t: n > 1 ? (seamless ? i / n : i / (n - 1)) : 0, i, n, s: i / fps };
    return renderPng(fillFrame(list ? list[i] : html, vars), fillFrame(css, vars), ro);
  };
  const toBitmap = async (png) => createImageBitmap(new Blob([png], { type: 'image/png' }));

  let bmp = await toBitmap(await frameAt(0));
  const cw = even(bmp.width), ch = even(bmp.height);
  const br = Math.round(bitrate ?? Math.max(500_000, Math.min(20_000_000, cw * ch * fps * 0.12)));
  let config;
  for (const codec of CODECS) {
    const c = { codec, width: cw, height: ch, bitrate: br, framerate: fps, avc: { format: 'avc' } };
    if ((await VideoEncoder.isConfigSupported(c)).supported) { config = c; break; }
  }
  if (!config) throw new Error(`hcf: H.264 encoding of ${cw}x${ch} is not supported by this browser.`);

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({ target, video: { codec: 'avc', width: cw, height: ch, frameRate: fps }, fastStart: 'in-memory' });
  let failure;
  const encoder = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: (e) => { failure = e; } });
  encoder.configure(config);
  const canvas = makeCanvas(cw, ch), g = canvas.getContext('2d');
  try {
    for (let i = 0; i < n; i++) {
      if (failure) throw failure;
      if (i > 0) bmp = await toBitmap(await frameAt(i));
      g.drawImage(bmp, 0, 0); bmp.close?.();
      const frame = new VideoFrame(canvas, { timestamp: Math.round((i * 1e6) / fps), duration: Math.round(1e6 / fps) });
      encoder.encode(frame, { keyFrame: i % fps === 0 });
      frame.close();
      while (encoder.encodeQueueSize > 6) await new Promise((r) => setTimeout(r, 0));
      onProgress?.((i + 1) / n);
    }
    await encoder.flush();
    if (failure) throw failure;
    muxer.finalize();
  } finally {
    try { encoder.close(); } catch {}
  }
  return new Blob([target.buffer], { type: 'video/mp4' });
}
