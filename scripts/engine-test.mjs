// Engine behaviour tests: image inlining, SVG wrapper, seamless GIF loops, JPEG decoding (server wasm), MP4/WebM via ffmpeg.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { renderImage, renderPng } from '../lib/render.js';
import { inlineImages, TRANSPARENT } from '../lib/images.js';
import { fillFrame } from '../lib/expr.js';
import { decodePng } from './png.mjs';

// inlineImages: img src (3 quote styles), url() in style attr / <style> / css, data: untouched, failures -> transparent, cap
{
  const seen = [];
  const fake = async (u) => { seen.push(u); if (u.includes('bad')) throw new Error('nope'); return 'data:image/png;base64,AAAA'; };
  const html = `<img src="http://a/1.png"><img src='http://a/2.png?x=1&amp;y=2'><img src=http://a/bad.png><img src="data:image/png;base64,ZZZZ"><div style="background:url('http://a/3.png')"></div><style>.x{background:url(http://a/4.png)}</style>`;
  const r = await inlineImages(html, '.y{background:url("http://a/5.png")}', fake);
  assert.deepEqual(seen.sort(), ['http://a/1.png', 'http://a/2.png?x=1&y=2', 'http://a/3.png', 'http://a/4.png', 'http://a/5.png', 'http://a/bad.png']);
  assert.ok(r.html.includes(TRANSPARENT) && r.html.includes('base64,ZZZZ') && !/http:\/\/a\//.test(r.html + r.css));
  const capped = await inlineImages('<img src="http://a/1"><img src="http://a/2"><img src="http://a/3">', '', fake, 2);
  assert.equal(capped.html.split(TRANSPARENT).length - 1, 1);
}

// failed remote image (blocked by the SSRF guard) renders as nothing instead of throwing
await renderImage({ html: '<img src="http://127.0.0.1:9/x.png" width="40" height="40">', width: 100, height: 60 });

// SVG output is a valid SVG wrapping the PNG; scale keeps the CSS-px size
{
  const { body, type } = await renderImage({ html: '<h1>Hi</h1>', width: 200, height: 100, scale: 2, format: 'svg' });
  const s = body.toString();
  assert.equal(type, 'image/svg+xml');
  assert.match(s, /^<svg [^>]*width="200" height="100" viewBox="0 0 400 200"/);
  const b64 = s.match(/base64,([A-Za-z0-9+/=]+)"/)[1];
  assert.equal(decodePng(Buffer.from(b64, 'base64')).w, 400);
}

// sizes: scale, auto height, clamps
{
  const a = await renderPng({ html: '<p>x</p>', width: 300, height: 100, scale: 2 });
  assert.deepEqual([a.width, a.height], [600, 200]);
  const b = await renderPng({ html: '<p>x</p>', width: 1, height: 1 });
  assert.deepEqual([b.width, b.height], [16, 16]);
}

// JPEG decoding works on the server build (the browser build lacks it)
{
  const dir = mkdtempSync(join(tmpdir(), 'hcf-jpg-'));
  const ff = (await import('@ffmpeg-installer/ffmpeg')).default.path;
  execFileSync(ff, ['-v', 'error', '-f', 'lavfi', '-i', 'color=c=red:s=40x40', '-frames:v', '1', join(dir, 'r.jpg')]);
  const uri = 'data:image/jpeg;base64,' + readFileSync(join(dir, 'r.jpg')).toString('base64');
  const { png } = await renderPng({ html: `<img src="${uri}" width="40" height="40">`, width: 40, height: 40, background: '#fff' });
  const px = decodePng(png).px;
  assert.ok(px[0] > 200 && px[1] < 60, 'jpeg pixel should be red, got ' + [...px.subarray(0, 4)]);
  rmSync(dir, { recursive: true, force: true });
}

// GIF: header, frame count, loop extension; seamless t = i/n so the last frame is not the first frame's successor duplicate
{
  const ff = (await import('@ffmpeg-installer/ffmpeg')).default.path;
  const html = '<div style="height:100%;background:#000"><div style="width:{{ 10 + t*100 }}px;height:20px;background:#f00"></div></div>';
  const gif = async (o) => (await renderImage({ html, format: 'gif', width: 160, height: 40, frameCount: 5, fps: 10, ...o })).body;
  const dir = mkdtempSync(join(tmpdir(), 'hcf-gif-'));
  const frames = (buf, name) => { writeFileSync(join(dir, name + '.gif'), buf); execFileSync(ff, ['-v', 'error', '-i', join(dir, name + '.gif'), '-vsync', '0', join(dir, name + '-%d.png')]); return [1, 2, 3, 4, 5].map((i) => decodePng(readFileSync(join(dir, `${name}-${i}.png`)))); };
  const redWidth = (f) => { let n = 0; for (let x = 0; x < f.w; x++) if (f.px[x * 4] > 128 && f.px[x * 4 + 1] < 100) n++; return n; };
  const g = await gif({});
  assert.equal(g.subarray(0, 6).toString(), 'GIF89a');
  assert.ok(g.includes(Buffer.from('NETSCAPE2.0')), 'looping GIF has the NETSCAPE loop extension');
  const widths = frames(g, 'seam').map(redWidth);
  assert.deepEqual(widths.map((w) => Math.round(w / 10)), [1, 3, 5, 7, 9], 'seamless: t = 0, .2, .4, .6, .8 -> widths 10..90');
  const w2 = frames(await gif({ seamless: false }), 'full').map(redWidth);
  assert.equal(Math.round(w2[4] / 10), 11, 'non-seamless: last frame reaches t=1 (width 110)');
  assert.ok(!(await gif({ loop: false })).includes(Buffer.from('NETSCAPE2.0')), 'loop:false has no loop extension');
  assert.equal(fillFrame('{{ round(t*100) }}|{{i}}|{{n}}|{{s}}', { t: 0.5, i: 2, n: 4, s: 0.2 }), '50|2|4|0.2');
  rmSync(dir, { recursive: true, force: true });
}

// MP4 + WebM through ffmpeg image2pipe
for (const format of ['mp4', 'webm']) {
  const { body, type } = await renderImage({ html: '<div style="height:100%;background:#123"><b>{{ round(t*100) }}</b></div>', format, width: 160, height: 90, duration: 1, fps: 10 });
  assert.equal(type, format === 'mp4' ? 'video/mp4' : 'video/webm');
  assert.ok(format === 'mp4' ? body.subarray(4, 8).toString() === 'ftyp' : body[0] === 0x1a && body[1] === 0x45, format + ' container signature');
}
// CSS the engine gained with the conformance work: each case checks a pixel that is only right when the feature is really applied.
{
  const at = async (opts, x, y) => { const { png } = await renderPng({ width: 200, height: 100, background: '#ffffff', ...opts }); const d = decodePng(png); const w = d.width ?? d.w, px = d.data ?? d.rgba ?? d.px; const i = (y * w + x) * 4; return [px[i], px[i + 1], px[i + 2]]; };
  const near = (p, q, t = 24) => p.every((v, i) => Math.abs(v - q[i]) <= t);
  // grid: second column of a 2-column grid is blue (flex-column fallback would put it below, off the sampled spot)
  assert.ok(near(await at({ html: '<div style="display:grid;grid-template-columns:1fr 1fr;height:100%"><div style="background:#f00"></div><div style="background:#00f"></div></div>' }, 150, 50), [0, 0, 255]), 'display:grid lays out columns');
  // calc()
  assert.ok(near(await at({ html: '<div style="width:calc(50% + 50px);height:100px;background:#0a0"></div>' }, 140, 50), [0, 170, 0]) && near(await at({ html: '<div style="width:calc(50% + 50px);height:100px;background:#0a0"></div>' }, 170, 50), [255, 255, 255]), 'calc() widths');
  // inline <svg>
  assert.ok(near(await at({ html: '<svg width="200" height="100" viewBox="0 0 200 100"><circle cx="100" cy="50" r="40" fill="#e11d48"/></svg>' }, 100, 50), [225, 29, 72]), 'inline svg draws');
  // ::before content box
  assert.ok(near(await at({ html: '<div class="b"></div>', css: '.b{display:flex}.b::before{content:"";width:200px;height:100px;background:#7c3aed}' }, 100, 50), [124, 58, 237]), '::before generates a box');
  // clip-path
  assert.ok(near(await at({ html: '<div style="width:200px;height:100px;background:#111;clip-path:circle(40px at 100px 50px)"></div>' }, 5, 5), [255, 255, 255]), 'clip-path clips');
  // conic gradient: right side red-ish quadrant vs left side blue
  assert.ok(near(await at({ html: '<div style="width:200px;height:100px;background:conic-gradient(#f00 0 25%,#0f0 0 50%,#00f 0 75%,#ff0 0)"></div>' }, 190, 10), [255, 0, 0]), 'conic-gradient');
  // standards mode: body gets its 8px margin and a block div fills the width; default mode has no margin
  const std = { html: '<div style="height:40px;background:#f00"></div>' };
  assert.ok(near(await at({ ...std, standards: true }, 3, 3), [255, 255, 255]) && near(await at({ ...std, standards: true }, 100, 20), [255, 0, 0]), 'standards mode applies the browser body margin');
  assert.ok(near(await at(std, 3, 3), [255, 0, 0]), 'default mode is unchanged (no body margin)');
  assert.ok(near(await at({ ...std, standards: '1' }, 3, 3), [255, 255, 255]), 'standards accepts "1" from a query string');

  // Form controls and boxes in a line of text, in the default mode. The marker box shows where the line goes on.
  const marker = '<b style="display:inline-block;width:20px;height:14px;background:#00f"></b>';
  const row = async (opts) => { const { png } = await renderPng({ width: 200, height: 60, background: '#ffffff', css: 'body{margin:0}', ...opts }); const d = decodePng(png); const px = (x, y) => [...d.px.subarray((y * d.w + x) * 4, (y * d.w + x) * 4 + 3)]; const box = (c) => { let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) if (near(px(x, y), c, 3)) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return x1 < 0 ? null : { x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }; }; return { px, box }; };
  const ACCENT = [0, 117, 255], BLUE = [0, 0, 255], RED = [255, 0, 0];
  const beside = (a, b) => a && b && b.x0 > a.x0 + a.w - 1 && b.y0 < a.y0 + a.h && a.y0 < b.y0 + b.h;
  const check = await row({ html: `<div><input type="checkbox" checked /> ${marker}</div>` });
  assert.ok(beside(check.box(ACCENT), check.box(BLUE)), 'a real checkbox draws, and the text goes on beside it');
  assert.deepEqual([check.box(ACCENT).w, check.box(ACCENT).h], [13, 13], 'the checkbox has its default size');
  const cls = '.checkbox{display:inline;width:14px;height:14px;margin:4px 0 0 4px;background-color:#fff;border-radius:3px}';
  const styled = await row({ html: `<div><input type="checkbox" class="checkbox" checked /> ${marker}</div>`, css: 'body{margin:0}' + cls });
  assert.ok(beside(styled.box(ACCENT), styled.box(BLUE)), 'a background on a checkbox does not wipe out its native look');
  for (const tag of ['p', 'span', 'div']) {
    const r = await row({ html: `<div><${tag} class="box"></${tag}> ${marker}</div>`, css: 'body{margin:0}.box{display:inline-block;width:14px;height:14px;margin:0;background:#f00}' });
    assert.ok(beside(r.box(RED), r.box(BLUE)), `an empty inline-block <${tag}> stays on the line`);
    assert.deepEqual([r.box(RED).w, r.box(RED).h], [14, 14], `an empty inline-block <${tag}> has its CSS size`);
  }
  const inline = await row({ html: `<div>a <p style="display:inline">b</p> ${marker}</div>` });
  assert.ok(inline.box(BLUE).y0 < 16, 'display:inline on a <p> does not break the line');
  const linked = await row({ html: `<a href="#"><img width="20" height="20" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'%3E%3Crect width='1' height='1' fill='red'/%3E%3C/svg%3E"></a>` });
  assert.ok(linked.box(RED)?.w >= 18, 'an image inside a link draws');
  const input = await row({ html: '<input type="text" value="x" style="font-family:Inter">' });
  assert.ok(input.box([118, 118, 118])?.w > 100, 'a text field has its default border and width');
  const table = await row({ html: '<table style="border-spacing:0"><tr><td style="width:30px;height:20px;padding:0;background:#f00"></td><td style="width:30px;height:20px;padding:0;background:#00f"></td></tr></table>' });
  assert.ok(beside(table.box(RED), table.box(BLUE)), 'table cells stand side by side');
  // Used to take minutes: every level of nesting doubled the time.
  const t0 = performance.now();
  await renderPng({ html: '<b>'.repeat(300) + 'deep' + '</b>'.repeat(300), width: 200, height: 60, standards: true });
  assert.ok(performance.now() - t0 < 5000, 'deeply nested inline tags stay fast');
}
// @keyframes: sampled at the time of each frame, in GIFs and in videos; a still shows the base styles
{
  const ff = (await import('@ffmpeg-installer/ffmpeg')).default.path;
  const dir = mkdtempSync(join(tmpdir(), 'hcf-kf-'));
  const html = '<div style="height:100%;background:#fff"><div class="bar"></div></div>', css = '.bar{width:20px;height:40px;background:#f00;animation:grow 1s linear infinite}@keyframes grow{from{width:20px}to{width:160px}}';
  const width = (f) => { let n = 0; for (let x = 0; x < f.w; x++) if (f.px[x * 4] > 180 && f.px[x * 4 + 1] < 90) n++; return n; };
  for (const format of ['gif', 'mp4']) {
    const { body } = await renderImage({ html, css, format, width: 160, height: 40, fps: 4, frameCount: 4, duration: 1 });
    writeFileSync(join(dir, 'a.' + format), body);
    execFileSync(ff, ['-v', 'error', '-i', join(dir, 'a.' + format), '-vsync', '0', join(dir, format + '-%d.png')]);
    const w = [1, 2, 3, 4].map((i) => width(decodePng(readFileSync(join(dir, `${format}-${i}.png`)))));
    assert.ok(w.every((v, i) => Math.abs(v - (20 + 35 * i)) <= 3), `${format}: the bar should grow 20, 55, 90, 125, got ${w}`);
  }
  assert.equal(width(decodePng((await renderPng({ html, css, width: 160, height: 40 })).png)), 20, 'a still shows the base styles');
  rmSync(dir, { recursive: true, force: true });
}
console.log('engine tests ok');
