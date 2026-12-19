import { writeFileSync, mkdirSync } from 'node:fs';
import { renderImage } from '../lib/render.js';
mkdirSync('out', { recursive: true });
const { body, type } = await renderImage({
  width: 1200, height: 630,
  html: `<style>.card{padding:60px;background:linear-gradient(135deg,#ff7a59,#7c3aed);color:white;height:100%;justify-content:center}
  .card h1{font-size:72px;margin:0}.tag{font-size:28px;opacity:.85}</style>
  <div class="card"><h1>Hello, <span style="color:#fde68a">world</span></h1><p class="tag">Rendered with Satori, made with love.</p></div>`,
});
writeFileSync('out/smoke.png', body);
console.log(type, body.length, 'bytes -> out/smoke.png');
