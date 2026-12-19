import type { ExampleTemplate } from '../types.js';

export const OG_TEMPLATES: ExampleTemplate[] = [
  {
    slug: 'og-aurora', title: 'OG: Aurora gradient', category: 'og', width: 1200, height: 630, format: 'png',
    description: 'Dark blog or link-preview card with a soft aurora glow, a big headline, an author line and a site tag.',
    css: `.og{box-sizing:border-box;position:relative;width:100%;height:100%;overflow:hidden;background:{{bg|#0b1020}};display:flex;flex-direction:column;justify-content:space-between;padding:72px 80px}
.g1{position:absolute;left:-180px;top:-220px;width:820px;height:820px;border-radius:410px;background:radial-gradient(circle,{{accent|#7c3aed}} 0%,rgba(0,0,0,0) 68%);opacity:.65}
.g2{position:absolute;right:-200px;bottom:-300px;width:900px;height:900px;border-radius:450px;background:radial-gradient(circle,{{accent2|#22d3ee}} 0%,rgba(0,0,0,0) 68%);opacity:.5}
.top{position:relative;display:flex;flex-direction:row;align-items:center;gap:14px;font-size:28px;font-weight:700;color:#e7eaf6;letter-spacing:1px}
.dot{width:18px;height:18px;border-radius:9px;background:{{accent2|#22d3ee}}}
.mid{position:relative;display:flex;flex-direction:column}
h1{margin:0;font-size:92px;line-height:1.02;letter-spacing:-3px;color:#fff;max-width:980px}
.sub{margin-top:24px;font-size:36px;color:#b8c0e0;max-width:900px;line-height:1.3}
.bot{position:relative;display:flex;flex-direction:row;justify-content:space-between;align-items:center;font-size:28px;color:#9aa4cc}
.by{font-weight:700;color:#fff}`,
    html: `<div class="og"><div class="g1"></div><div class="g2"></div>
<div class="top"><div class="dot"></div><div>{{site|northwind.dev}}</div></div>
<div class="mid"><h1>{{title|Shipping faster with small, boring releases}}</h1><div class="sub">{{subtitle|What changed when we stopped batching and started deploying every merge.}}</div></div>
<div class="bot"><div><span class="by">{{author|Maya Ortiz}}</span>  ·  {{date|Dec 19, 2026}}</div><div>{{read|6 min read}}</div></div></div>`,
  },
];
