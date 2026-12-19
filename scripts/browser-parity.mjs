// Runs the BUILT browser bundle (dist-cdn/hcf/hcf.js) in Node with wasm bytes injected, and compares with the native Node pipeline.
// Usage: npx tsx scripts/browser-parity.mjs   (run `node scripts/build-browser.mjs` first)
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { decodePng } from './png.mjs';
import { cases } from './browser-corpus.mjs';
import { renderImage } from '../lib/render.js';

const D = 'dist-cdn/hcf/';
const Hcf = (await import('../' + D + 'hcf.js')).default;
const bytes = (p) => new Uint8Array(readFileSync(D + p));

const t0 = performance.now();
await Hcf.init({
  wasm: bytes('sumi_bg.wasm'),
  fonts: [
    { name: 'Inter', weight: 400, data: bytes('fonts/Inter-400.ttf') },
    { name: 'Inter', weight: 700, data: bytes('fonts/Inter-700.ttf') },
  ],
});
const initMs = performance.now() - t0;
console.log(`browser-bundle init (wasm compile from bytes): ${initMs.toFixed(0)} ms`);

mkdirSync('out/parity', { recursive: true });
let worst = 0, identical = 0;
const rows = [];
for (const [i, c] of cases.entries()) {
  const opts = { css: c.css, width: c.width, height: c.height, scale: c.scale, background: c.background };
  const t1 = performance.now();
  const b = Buffer.from(await Hcf.render(c.html, opts));
  const browserMs = performance.now() - t1;
  const t2 = performance.now();
  const n = (await renderImage({ ...c })).body;
  const nodeMs = performance.now() - t2;
  let pct = 0, note = 'byte-identical';
  if (Buffer.compare(b, n) !== 0) {
    const A = decodePng(b), B = decodePng(n);
    if (A.w !== B.w || A.h !== B.h) { pct = 100; note = `size ${A.w}x${A.h} vs ${B.w}x${B.h}`; }
    else {
      let diff = 0;
      for (let p = 0; p < A.px.length; p += 4) if (A.px[p] !== B.px[p] || A.px[p + 1] !== B.px[p + 1] || A.px[p + 2] !== B.px[p + 2] || A.px[p + 3] !== B.px[p + 3]) diff++;
      pct = (diff / (A.w * A.h)) * 100; note = pct === 0 ? 'pixel-identical (PNG bytes differ)' : `${diff} px differ`;
    }
    writeFileSync(`out/parity/${c.name}.browser.png`, b); writeFileSync(`out/parity/${c.name}.node.png`, n);
  } else identical++;
  worst = Math.max(worst, pct);
  rows.push({ case: c.name, 'mismatch %': pct.toFixed(4), result: note, 'browser ms': browserMs.toFixed(0), 'node ms': nodeMs.toFixed(0) });
}
console.table(rows);
console.log(`byte-identical: ${identical}/${cases.length}; worst mismatch ${worst.toFixed(4)}%`);

// warm timing: repeat template-pr-banner
const t = cases.find((x) => x.name === 'template-pr-banner');
const to = { css: t.css, width: t.width, height: t.height };
const times = [];
for (let k = 0; k < 10; k++) { const s = performance.now(); await Hcf.render(t.html, to); times.push(performance.now() - s); }
console.log(`warm pr-banner 1200x630 (browser bundle in Node): median ${times.sort((a, b) => a - b)[5].toFixed(0)} ms`);

// API surface sanity
const url = await Hcf.toDataURL('<h1>Hi</h1>', { width: 300 });
console.log('toDataURL ok:', url.startsWith('data:image/png;base64,') && url.length > 100);
const q = await Hcf.fromQuery('?html=<h1>Hi</h1>&css=h1{color:tomato}&width=600&height=300&scale=2&bg=%23fff');
console.log('fromQuery html ok:', q.startsWith('data:image/png;base64,'));
const tq = await Hcf.fromQuery('?template=pr-banner&title=Hi&repo=a/b');
console.log('fromQuery template ok:', tq.startsWith('data:image/png;base64,'));
const sv = await Hcf.toSvg('<b>x</b>', { width: 100 });
console.log('toSvg ok:', sv.startsWith('<svg') && sv.includes('<image'));
console.log('videoSupported (Node has no WebCodecs):', Hcf.videoSupported());
process.exit(worst > 1 ? 1 : 0);
