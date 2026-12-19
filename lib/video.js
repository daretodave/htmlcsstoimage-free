import { spawn } from 'node:child_process';
import { readFile, rm, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { buildSvg } from './render.js';
import { fillFrame } from './gif.js';

let ffmpegPath;
/** FFMPEG_PATH, then the optional @ffmpeg-installer/ffmpeg or ffmpeg-static package, then `ffmpeg` on PATH. */
async function findFfmpeg() {
  if (ffmpegPath) return ffmpegPath;
  if (process.env.FFMPEG_PATH) return (ffmpegPath = process.env.FFMPEG_PATH);
  for (const pkg of ['@davidkit/hcf-video', '@ffmpeg-installer/ffmpeg', 'ffmpeg-static']) { try { const m = await import(pkg); const p = m.ffmpegPath ?? m.path ?? m.default?.path ?? (typeof m.default === 'string' ? m.default : null); if (p) return (ffmpegPath = p); } catch {} }
  return (ffmpegPath = 'ffmpeg');
}

const even = (n) => Math.max(2, Math.floor(n / 2) * 2);

/**
 * MP4 (H.264) or WebM (VP9). Same templating as GIFs: {{t}} (0..1), {{i}}, {{n}}, {{s}} (seconds) and math, or `frames: [html,...]`.
 * Params: duration (seconds, default 3) or frameCount; fps (1-30, default 30); width (16-1280, default 640); height; background (default #ffffff).
 * Limits: 180 frames, 1280px, ~22 s of rendering time.
 */
export async function renderVideo({ html = '', css = '', frames, duration, frameCount, fps = 30, width = 640, height, background = '#ffffff', format = 'mp4', seamless = true, deadlineMs = 22_000, maxFrames = 180, maxWidth = 1280 }) {
  format = format === 'webm' ? 'webm' : 'mp4';
  fps = Math.min(30, Math.max(1, Math.round(Number(fps) || 30)));
  width = even(Math.min(maxWidth, Math.max(16, Number(width) || 640)));
  if (height) height = even(Math.min(maxWidth, Math.max(16, Number(height) || 360)));
  const list = Array.isArray(frames) && frames.length ? frames.map(String) : null;
  const n = list ? list.length : Math.round(Number(frameCount) || (Number(duration) || 3) * fps);
  if (n < 2) throw new Error('A video needs at least 2 frames.');
  if (n > maxFrames) throw new Error('Videos are limited to 180 frames (for example 6 seconds at 30 fps). Lower duration or fps.');
  const ff = await findFfmpeg();
  const dir = await mkdtemp(join(tmpdir(), 'hcf-'));
  const out = join(dir, 'out.' + format);
  const deadline = Date.now() + deadlineMs;
  let proc, stderr = '', W, H;
  try {
    for (let i = 0; i < n; i++) {
      if (Date.now() > deadline) throw new Error('Rendering took too long; use fewer frames or a smaller size.');
      const vars = { t: n > 1 ? (seamless ? i / n : i / (n - 1)) : 0, i, n, s: i / fps };
      const h = fillFrame(list ? list[i] : html, vars), c = fillFrame(css, vars);
      const { svg } = await buildSvg({ html: h, css: c, width, height, background });
      const r = new Resvg(svg, { background }).render();
      if (i === 0) {
        W = r.width - (r.width % 2); H = r.height - (r.height % 2);
        const codec = format === 'webm' ? ['-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '34', '-deadline', 'realtime', '-cpu-used', '8', '-row-mt', '1'] : ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-movflags', '+faststart'];
        proc = spawn(ff, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${r.width}x${r.height}`, '-r', String(fps), '-i', '-', '-vf', `crop=${W}:${H}:0:0`, ...codec, '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'ignore', 'pipe'] });
        proc.stderr.on('data', (d) => (stderr += d));
        proc.on('error', () => {});
        proc.stdin.on('error', () => {});
        var done = new Promise((ok, bad) => { proc.on('close', (code) => (code === 0 ? ok() : bad(new Error('ffmpeg failed: ' + stderr.trim().split('\n').slice(-2).join(' ')))));  proc.on('error', (e) => bad(new Error(e.code === 'ENOENT' ? 'ffmpeg not found. Video needs ffmpeg: `npm i @davidkit/hcf-video`, or install ffmpeg / set FFMPEG_PATH.' : e.message))); });
        done.catch(() => {});
      }
      if (!proc.stdin.write(r.pixels)) await new Promise((ok) => proc.stdin.once('drain', ok));
    }
    proc.stdin.end();
    await done;
    return { body: await readFile(out), type: format === 'webm' ? 'video/webm' : 'video/mp4' };
  } finally {
    try { proc?.kill(); } catch {}
    rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}
