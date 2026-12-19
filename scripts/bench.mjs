// OG-card benchmark: node scripts/bench.mjs  (run through tsx; prints JSON). Cold = import + first render in a fresh process.
import { performance } from 'node:perf_hooks';
const t0 = performance.now();
const { GALLERY, fillTemplate } = await import('../lib/gallery.ts');
const { renderImage } = await import('../lib/render.js');
const t = GALLERY['og-card'];
const o = { html: fillTemplate(t.html, t.vars), css: fillTemplate(t.css, t.vars, true), width: 1200, height: 630 };
const tImp = performance.now();
await renderImage(o);
const cold = performance.now() - t0, firstRender = performance.now() - tImp;
const times = [];
for (let i = 0; i < 40; i++) { const s = performance.now(); await renderImage(o); times.push(performance.now() - s); }
times.sort((a, b) => a - b);
console.log(JSON.stringify({ coldMs: +cold.toFixed(0), firstRenderMs: +firstRender.toFixed(0), warmMedianMs: +times[20].toFixed(1), warmP95Ms: +times[38].toFixed(1), rssMB: Math.round(process.memoryUsage().rss / 1048576) }));
