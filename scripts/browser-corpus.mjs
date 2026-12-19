// Shared corpus for browser-vs-Node parity checks. Each case: { name, html, css?, width, height?, scale?, background? }
import { GALLERY, fillTemplate } from '../lib/gallery.js';

const PX = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const SVG = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><circle cx="40" cy="40" r="36" fill="#7c3aed"/></svg>');

export const cases = [
  { name: 'flex-row', width: 600, height: 240, html: '<div style="display:flex;gap:16px;padding:24px;background:#f4f4f5;height:100%;align-items:center"><div style="width:120px;height:120px;background:#ef4444;border-radius:16px"></div><div style="flex:1;height:80px;background:#3b82f6"></div><div style="width:60px;height:160px;background:#10b981"></div></div>' },
  { name: 'gradient', width: 600, height: 300, html: '<div style="height:100%;background:linear-gradient(135deg,#ff7a59,#7c3aed);color:#fff;justify-content:center;padding:40px"><h1 style="font-size:64px;margin:0">Gradient</h1></div>' },
  { name: 'text-wrap', width: 420, html: '<p style="font-size:20px;line-height:1.5;padding:20px;margin:0">The quick brown fox jumps over the lazy dog, again and again, until the line has to wrap across several lines of text in a narrow box.</p>' },
  { name: 'entities', width: 500, html: '<div style="padding:24px;font-size:26px">Tom &amp; Jerry &lt;3 &copy; 2026 &mdash; &#x1F600;? &#8594; &nbsp;done &quot;quoted&quot; &unknown;</div>' },
  { name: 'inline-spans', width: 600, html: '<p style="font-size:28px;padding:20px;margin:0">Hello, <span style="color:tomato">brave</span> <b>new</b> <em>world</em> and <a href="#">links</a> <code>x</code>.</p>' },
  { name: 'stylesheet', width: 600, height: 260, css: '.card{padding:32px;background:#0f172a;color:#e2e8f0;height:100%} .card h2{color:#38bdf8;margin:0 0 8px} ul li{font-size:20px} #x{color:#f472b6}', html: '<style>.card p{font-size:22px}</style><div class="card"><h2>Heading</h2><p id="x">Paragraph &amp; more</p><ul><li>One</li><li>Two</li></ul></div>' },
  { name: 'ua-defaults-scale2', width: 400, scale: 2, background: '#fffbe6', html: '<h1>Title</h1><h3>Sub</h3><p>Body copy.</p><ol><li>a</li><li>b</li></ol>' },
  { name: 'images', width: 400, height: 200, html: `<div style="display:flex;gap:20px;padding:20px;background:#eee;height:100%"><img src="${SVG}" width="80" height="80"/><img src="${PX}" width="60" height="60"/><div style="width:100px;height:100px;background-image:url(${SVG});background-size:cover"></div></div>` },
  { name: 'failed-remote-image', width: 300, height: 120, html: '<div style="display:flex;padding:20px;background:#fff;height:100%"><img src="http://127.0.0.1:9/missing.png" width="80" height="80"/><span style="margin-left:12px;font-size:22px">after</span></div>' },
];

for (const id of Object.keys(GALLERY)) {
  const t = GALLERY[id];
  const v = { ...(t.vars ?? {}), ...(id === 'og-card' ? { title: 'Fish & Chips <3' } : {}) };
  cases.push({ name: 'template-' + id, width: t.width, height: t.height, html: fillTemplate(t.html, v), css: fillTemplate(t.css ?? '', v, true) });
}
