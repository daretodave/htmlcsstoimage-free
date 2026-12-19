// Minimal PNG helpers for the test scripts: decode 8-bit RGB/RGBA/gray(+alpha) to RGBA, encode RGBA, and diff.
import { inflateSync, deflateSync, crc32 } from 'node:zlib';

export function decodePng(buf) {
  let o = 8, w, h, bd, ct; const idat = [];
  while (o < buf.length) {
    const len = buf.readUInt32BE(o), type = buf.toString('latin1', o + 4, o + 8), d = buf.subarray(o + 8, o + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); bd = d[8]; ct = d[9]; }
    if (type === 'IDAT') idat.push(d);
    o += 12 + len;
  }
  const ch = { 0: 1, 2: 3, 4: 2, 6: 4 }[ct];
  if (bd !== 8 || !ch) throw new Error(`unsupported PNG ${bd}-bit colour type ${ct}`);
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch, px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? px[y * stride + x - ch] : 0, b = y ? px[(y - 1) * stride + x] : 0, c = x >= ch && y ? px[(y - 1) * stride + x - ch] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      const pred = f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      px[y * stride + x] = (src[x] + pred) & 255;
    }
  }
  const out = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const s = i * ch;
    if (ch === 4) { out[i * 4] = px[s]; out[i * 4 + 1] = px[s + 1]; out[i * 4 + 2] = px[s + 2]; out[i * 4 + 3] = px[s + 3]; }
    else if (ch === 3) { out[i * 4] = px[s]; out[i * 4 + 1] = px[s + 1]; out[i * 4 + 2] = px[s + 2]; out[i * 4 + 3] = 255; }
    else { out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = px[s]; out[i * 4 + 3] = ch === 2 ? px[s + 1] : 255; }
  }
  return { w, h, px: out };
}

export function encodePng(w, h, rgba) {
  const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + d.length)) >>> 0, 8 + d.length); return b; };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc(h * (w * 4 + 1));
  for (let y = 0; y < h; y++) rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

/** Compares two PNG buffers (alpha composited over white). Returns { pct, strongPct, w, h } or { pct: 100, sizeMismatch }. */
export function comparePng(a, b) {
  const A = decodePng(a), B = decodePng(b);
  if (A.w !== B.w || A.h !== B.h) return { pct: 100, strongPct: 100, grossPct: 100, sizeMismatch: `${A.w}x${A.h} vs ${B.w}x${B.h}`, A, B };
  let diff = 0, strong = 0, gross = 0;
  const flat = (p, i) => { const al = p[i + 3] / 255; return [0, 1, 2].map((k) => p[i + k] * al + 255 * (1 - al)); };
  for (let i = 0; i < A.px.length; i += 4) {
    const x = flat(A.px, i), y = flat(B.px, i);
    const d = Math.max(Math.abs(x[0] - y[0]), Math.abs(x[1] - y[1]), Math.abs(x[2] - y[2]));
    if (d > 0.5) diff++;
    if (d > 32) strong++;
    if (d > 96) gross++;
  }
  const n = A.w * A.h;
  return { pct: (diff / n) * 100, strongPct: (strong / n) * 100, grossPct: (gross / n) * 100, w: A.w, h: A.h, A, B };
}

/** Side-by-side image: baseline | current | red where they differ. */
export function diffImage(r) {
  const { A, B } = r; const w = Math.max(A.w, B.w), h = Math.max(A.h, B.h), W = w * 3 + 8;
  const out = Buffer.alloc(W * h * 4, 255);
  const put = (img, ox) => { for (let y = 0; y < img.h; y++) img.px.copy(out, (y * W + ox) * 4, y * img.w * 4, (y + 1) * img.w * 4); };
  put(A, 0); put(B, w + 4);
  if (A.w === B.w && A.h === B.h) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, o = (y * W + 2 * w + 8 + x) * 4;
    const d = Math.max(...[0, 1, 2, 3].map((k) => Math.abs(A.px[i + k] - B.px[i + k])));
    out[o] = 255; out[o + 1] = out[o + 2] = 255 - Math.min(255, d * 4); out[o + 3] = 255;
  }
  return encodePng(W, h, out);
}
