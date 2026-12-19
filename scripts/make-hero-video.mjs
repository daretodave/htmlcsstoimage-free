// Renders public/hero.mp4 + hero.webm + hero-poster.jpg with this project's own video pipeline (dogfooding).
// usage: node scripts/make-hero-video.mjs
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { renderImage } from '../lib/render.js';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ffmpeg = require('@ffmpeg-installer/ffmpeg').path;

const html = `<div class="s">
  <div class="grid"></div>
  <div class="o o1"></div><div class="o o2"></div><div class="o o3"></div>
  <div class="card">
    <div class="bar"><div class="d r"></div><div class="d y"></div><div class="d g"></div><div class="url">POST /api/render</div></div>
    <div class="body">
      <div class="k">FREE IN. FREE OUT.</div>
      <div class="w w1">HTML to PNG</div>
      <div class="w w2">CSS to GIF</div>
      <div class="w w3">HTML to MP4</div>
    </div>
    <div class="prog"><div class="fill"></div></div>
  </div>
  <div class="tc">00:0{{ floor(t*5.99) }} / 00:06  ·  RENDERED BY THIS API  ·  $0.00</div>
</div>`;

const css = `
.s{width:100%;height:100%;position:relative;background:#07080c;overflow:hidden}
.grid{position:absolute;left:0;top:0;width:1280px;height:720px;opacity:.07;background-image:repeating-linear-gradient(0deg,#fff 0,#fff 1px,transparent 1px,transparent 80px),repeating-linear-gradient(90deg,#fff 0,#fff 1px,transparent 1px,transparent 80px)}
.o{position:absolute;border-radius:9999px}
.o1{width:760px;height:760px;left:{{ 140+240*sin(t*2*pi)-380 }}px;top:{{ 140+130*cos(t*2*pi)-380 }}px;background:radial-gradient(circle,rgba(255,122,89,.62),rgba(255,122,89,0) 68%)}
.o2{width:820px;height:820px;left:{{ 1010+210*cos(t*2*pi)-410 }}px;top:{{ 520+150*sin(t*2*pi)-410 }}px;background:radial-gradient(circle,rgba(124,58,237,.72),rgba(124,58,237,0) 68%)}
.o3{width:520px;height:520px;left:{{ 640+300*sin(t*2*pi+2)-260 }}px;top:{{ 380+90*cos(t*4*pi)-260 }}px;background:radial-gradient(circle,rgba(52,211,153,.26),rgba(52,211,153,0) 70%)}
.card{position:absolute;left:320px;top:{{ 190+10*sin(t*2*pi) }}px;width:640px;height:340px;border-radius:28px;background:rgba(12,13,20,.78);border:1px solid rgba(255,255,255,.18);flex-direction:column;overflow:hidden;box-shadow:0 40px 100px rgba(0,0,0,.65);transform:rotate({{ -2+1.2*sin(t*2*pi) }}deg)}
.bar{height:56px;flex-direction:row;align-items:center;padding:0 22px;border-bottom:1px solid rgba(255,255,255,.08)}
.d{width:14px;height:14px;border-radius:9999px;margin-right:9px}.r{background:#ff5f57}.y{background:#febc2e}.g{background:#28c840}
.url{margin-left:14px;font-size:18px;color:#8b90a0;letter-spacing:1px}
.body{flex:1;position:relative}
.k{position:absolute;left:44px;top:40px;font-size:17px;font-weight:700;letter-spacing:6px;color:#ff7a59}
.w{position:absolute;left:44px;top:104px;font-size:80px;font-weight:700;letter-spacing:-3px;color:#fff}
.w1{opacity:{{ max(0, min(1, 1.6-abs(t*3-0.5)*3.2)) }}}
.w2{opacity:{{ max(0, min(1, 1.6-abs(t*3-1.5)*3.2)) }}}
.w3{opacity:{{ max(0, min(1, 1.6-abs(t*3-2.5)*3.2)) }}}
.prog{position:absolute;left:0;bottom:0;width:640px;height:6px;background:rgba(255,255,255,.08)}
.fill{width:{{ t*640 }}px;height:6px;background:linear-gradient(90deg,#ff7a59,#7c3aed)}
.tc{position:absolute;left:0;top:600px;width:1280px;text-align:center;font-size:19px;letter-spacing:4px;color:rgba(255,255,255,.5)}
`;

const base = { html, css, width: 1280, height: 720, duration: 6, fps: 24, background: '#07080c', deadlineMs: 600_000, maxFrames: 400, maxWidth: 1920 };
for (const format of ['mp4', 'webm']) {
  const t0 = Date.now();
  const { body } = await renderImage({ ...base, format });
  writeFileSync(`public/hero.${format}`, body);
  console.log(format, (body.length / 1024).toFixed(0) + ' KB', ((Date.now() - t0) / 1000).toFixed(1) + ' s');
}
execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-ss', '1.3', '-i', 'public/hero.mp4', '-frames:v', '1', '-q:v', '3', 'public/hero-poster.jpg']);
console.log('poster', 'public/hero-poster.jpg');
