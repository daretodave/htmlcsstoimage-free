// Runs the BUILT browser bundle (dist-cdn/hcf/hcf.js) in Node with wasm bytes injected, and compares with the native Node pipeline.
// Usage: npx tsx scripts/browser-parity.mjs   (run `node scripts/build-browser.mjs` first)
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { cases } from './browser-corpus.mjs';
import { renderImage } from '../lib/render.js';

const D = 'dist-cdn/hcf/';
const Hcf = (await import('../' + D + 'hcf.js')).default;
const bytes = (p) => new Uint8Array(readFileSync(D + p));

function decodePng(buf) {
  let o = 8, w, h, bd, ct; const idat = [];
  while (o < buf.length) {
    const len = buf.readUInt32BE(o), type = buf.toString('latin1', o + 4, o + 8), d = buf.subarray(o + 8, o + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); bd = d[8]; ct = d[9]; }
    if (type === 'IDAT') idat.push(d);
    o += 12 + len;
  }
  if (bd !== 8 || ct !== 6) throw new Error('expected 8-bit RGBA, got ' + bd + '/' + ct);
  const raw = inflateSync(Buffer.concat(idat)), bpp = 4, stride = w * bpp, out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[y * stride + x - bpp] : 0, b = y ? out[(y - 1) * stride + x] : 0, c = x >= bpp && y ? out[(y - 1) * stride + x - bpp] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      const pred = f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      out[y * stride + x] = (src[x] + pred) & 255;
    }
  }
  return { w, h, px: out };
}

const t0 = performance.now();
await Hcf.init({
  satoriWasm: bytes('layout.wasm'), resvgWasm: bytes('resvg.wasm'),
  fonts: [
    { name: 'Inter', weight: 400, data: bytes('fonts/inter-latin-400-normal.woff') },
    { name: 'Inter', weight: 700, data: bytes('fonts/inter-latin-700-normal.woff') },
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
console.log('toSvg ok:', sv.startsWith('<svg'));
process.exit(worst > 1 ? 1 : 0);
