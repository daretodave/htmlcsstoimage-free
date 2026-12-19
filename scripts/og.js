import { writeFileSync } from 'node:fs';
import { renderImage } from '../lib/render.js';
const { body } = await renderImage({ width: 1200, height: 630, html: `
<div style="display:flex;flex-direction:column;height:100%;padding:64px;background:linear-gradient(135deg,#0e0f13 0%,#1d1033 55%,#3b1a5e 100%);color:#fff">
  <div style="display:flex;align-items:center">
    <div style="display:flex;font-size:30px;font-weight:700;background:linear-gradient(135deg,#ff7a59,#7c3aed);padding:10px 20px;border-radius:14px">&lt;/&gt;</div>
    <div style="display:flex;font-size:30px;font-weight:700;margin-left:18px;opacity:.9">htmlcsstoimage.app</div>
  </div>
  <div style="display:flex;flex-direction:column;margin-top:auto">
    <div style="display:flex;font-size:30px;color:#ff7a59;font-weight:700;letter-spacing:6px">FREE IN. FREE OUT.</div>
    <div style="display:flex;font-size:104px;font-weight:700;line-height:1;letter-spacing:-4px;margin-top:14px">Create images</div>
    <div style="display:flex;font-size:104px;font-weight:700;line-height:1.05;letter-spacing:-4px">at <span style="color:#ff7a59;margin-left:26px">$0.00</span></div>
    <div style="display:flex;font-size:30px;opacity:.75;margin-top:26px">HTML &amp; CSS to PNG/SVG. No signup. No watermark. MCP ready.</div>
  </div>
  <div style="display:flex;position:absolute;top:56px;right:64px;font-size:84px;font-weight:700;background:#fff;color:#7c3aed;padding:2px 26px 12px;border-radius:18px;transform:rotate(-5deg)">Free</div>
</div>` });
writeFileSync('public/og.png', body);
console.log('og.png', body.length);
