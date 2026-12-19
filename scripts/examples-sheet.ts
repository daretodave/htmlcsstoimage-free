// Contact sheets: every example worker (recorded fixtures, animations as a still frame) and every template, drawn by our own renderer.
//   npx tsx scripts/examples-sheet.ts [workers|templates] [--only name1,name2]   ->  out/workers-sheet.png, out/templates-sheet.png and out/<kind>-detail-N.png
import { createHash } from 'node:crypto';
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { renderImage } from '../lib/render.js';
import { EXAMPLE_WORKERS } from '../lib/examples/workers.js';
import { EXAMPLE_TEMPLATES } from '../lib/examples/templates.js';
import { runExample, renderTemplatePng } from './examples-lib.js';
import { decodePng, encodePng } from './png.mjs';

mkdirSync('out/cache', { recursive: true });
const args = process.argv.slice(2);
const kinds = args.filter((a) => a === 'workers' || a === 'templates');
const tag = args.find((a) => a.startsWith('--tag='))?.slice(6) ?? 'x';
const only = (args.find((a) => a.startsWith('--only='))?.slice(7) ?? '').split(',').filter(Boolean);
const key = (x: unknown) => createHash('sha1').update(JSON.stringify(x)).digest('hex').slice(0, 16);
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');

type Item = { label: string; badge: string; png: Buffer };
async function cached(k: string, make: () => Promise<Buffer>): Promise<Buffer> {
  const f = `out/cache/${k}.png`; if (existsSync(f)) return readFileSync(f);
  const b = await make(); writeFileSync(f, b); return b;
}

/** The renderer draws <img> at its natural size, so thumbnails are shrunk here (box filter) and letterboxed to exactly W x H. */

function thumb(png: Buffer, W: number, H: number) {
  const { w, h, px } = decodePng(png);
  const s = Math.min(W / w, H / h), dw = Math.max(1, Math.round(w * s)), dh = Math.max(1, Math.round(h * s));
  const ox = Math.floor((W - dw) / 2), oy = Math.floor((H - dh) / 2);
  const out = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) { out[i * 4] = 0x22; out[i * 4 + 1] = 0x26; out[i * 4 + 2] = 0x33; out[i * 4 + 3] = 255; }
  for (let y = 0; y < dh; y++) for (let x = 0; x < dw; x++) {
    const x0 = Math.floor((x * w) / dw), x1 = Math.max(x0 + 1, Math.floor(((x + 1) * w) / dw)), y0 = Math.floor((y * h) / dh), y1 = Math.max(y0 + 1, Math.floor(((y + 1) * h) / dh));
    let r = 0, g = 0, b = 0, n = 0;
    for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) { const k = (yy * w + xx) * 4, a = px[k + 3] / 255; r += px[k] * a + 255 * (1 - a); g += px[k + 1] * a + 255 * (1 - a); b += px[k + 2] * a + 255 * (1 - a); n++; }
    const o = ((oy + y) * W + ox + x) * 4; out[o] = r / n; out[o + 1] = g / n; out[o + 2] = b / n; out[o + 3] = 255;
  }
  return encodePng(W, H, out);
}

// The renderer mixes up the pixels of data-URI images of different sizes when several share one document (the 2nd, 3rd... come out cropped),
// so every cell (thumbnail + label) is its own render and the sheet is just those cells tiled into one PNG.
async function sheet(items: Item[], opts: { cols: number; cellW: number; imgH: number; name: string }) {
  const { cols, cellW, imgH } = opts, imgW = cellW - 20, cellH = imgH + 20 + 8 + 22, gap = 14, pad = 16;
  const css = '.c{display:flex;flex-direction:column;width:' + imgW + 'px;height:' + (cellH - 20) + 'px;background:#171922;border-radius:10px;padding:10px;gap:8px}' +
    '.lb{display:flex;flex-direction:row;justify-content:space-between;align-items:center;height:22px}.n{color:#e8eaf2;font-size:' + (cellW > 400 ? 18 : 15) + 'px;font-weight:700}' +
    '.bd{color:#0b0c10;background:#ffb86b;font-size:12px;font-weight:700;padding:2px 8px;border-radius:9px}';
  const rows = Math.ceil(items.length / cols), W = pad * 2 + cols * cellW + (cols - 1) * gap, H = pad * 2 + rows * cellH + (rows - 1) * gap;
  const out = Buffer.alloc(W * H * 4); for (let i = 0; i < W * H; i++) { out[i * 4] = 0x0b; out[i * 4 + 1] = 0x0c; out[i * 4 + 2] = 0x10; out[i * 4 + 3] = 255; }
  for (let n = 0; n < items.length; n++) {
    const it = items[n];
    const html = '<div class="c"><img src="data:image/png;base64,' + thumb(it.png, imgW, imgH).toString('base64') + '"><div class="lb"><span class="n">' + esc(it.label) + '</span>' + (it.badge ? '<span class="bd">' + esc(it.badge) + '</span>' : '') + '</div></div>';
    const cell = decodePng(Buffer.from((await renderImage({ html, css, width: cellW, height: cellH, background: '#0b0c10' })).body));
    const x0 = pad + (n % cols) * (cellW + gap), y0 = pad + Math.floor(n / cols) * (cellH + gap);
    for (let y = 0; y < Math.min(cell.h, cellH); y++) cell.px.copy(out, ((y0 + y) * W + x0) * 4, y * cell.w * 4, y * cell.w * 4 + Math.min(cell.w, cellW) * 4);
  }
  const png = encodePng(W, H, out);
  writeFileSync(opts.name, png);
  console.log('wrote', opts.name, W + 'x' + H, Math.round(png.length / 1024) + ' KB');
}

async function build(kind: 'workers' | 'templates') {
  const items: Item[] = [];
  if (kind === 'workers') {
    for (const w of EXAMPLE_WORKERS) {
      if (only.length && !only.includes(w.name)) continue;
      const png = await cached(key(['w', w.source, w.params, w.fixtures]), async () => {
        const r = await runExample(w, { params: w.params, still: 0.3 });
        if (!r.ok) throw new Error(w.name + ': ' + r.error);
        return r.body!;
      });
      items.push({ label: w.name, badge: w.category === 'animated' ? 'ANIM' : w.needsFetch ? 'API' : w.category === 'claude' ? 'AI' : '', png });
    }
  } else {
    for (const t of EXAMPLE_TEMPLATES) {
      if (only.length && !only.includes(t.slug)) continue;
      const png = await cached(key(['t', t]), () => renderTemplatePng(t));
      items.push({ label: t.slug, badge: t.format === 'png' ? '' : t.format.toUpperCase(), png });
    }
  }
  if (!items.length) return;
  const base = 'out/' + kind;
  if (!only.length) await sheet(items, { cols: 10, cellW: 300, imgH: 190, name: base + '-sheet.png' });
  const per = 9;
  for (let i = 0; i < items.length; i += per) await sheet(items.slice(i, i + per), { cols: 3, cellW: 540, imgH: 330, name: `${base}-detail-${only.length ? tag : i / per + 1}.png` });
}
for (const k of kinds.length ? kinds : (['workers', 'templates'] as const)) await build(k as any);
