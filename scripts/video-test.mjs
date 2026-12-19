import { renderImage } from '../lib/render.js';
import { writeFileSync, mkdirSync } from 'node:fs';
mkdirSync('out', { recursive: true });
const html = '<div class="s"><div class="orb"></div><div class="l">{{ round(t*100) }}%</div></div>';
const css = '.s{height:100%;align-items:center;justify-content:center;background:#0e0f13;color:#fff}.orb{width:{{ 60+t*120 }}px;height:{{ 60+t*120 }}px;border-radius:{{ 10+t*50 }}px;background:linear-gradient(135deg,#ff7a59,#7c3aed);transform:rotate({{ t*360 }}deg)}.l{margin-top:24px;font-size:34px;font-weight:700}';
for (const format of ['mp4', 'webm']) {
  const t = Date.now();
  const { body, type } = await renderImage({ html, css, format, width: 640, height: 360, duration: 2, fps: 30 });
  writeFileSync(`out/test.${format}`, body);
  console.log(format, type, (body.length / 1024).toFixed(0) + ' KB', (Date.now() - t) + ' ms for 60 frames');
}
try { await renderImage({ html, format: 'mp4', frameCount: 500 }); } catch (e) { console.log('limit:', e.message); }
