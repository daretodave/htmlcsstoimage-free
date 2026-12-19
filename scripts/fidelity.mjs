// Fidelity of the current renderer against the reference corpus rendered by the previous JS SVG renderer
// (test/baseline). Usage: npx tsx scripts/fidelity.mjs [--max <percent>]   Writes side-by-side diffs to out/fidelity/.
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { renderImage } from '../lib/render.js';
import { renderLinkCard, linkCardSource } from '../lib/linkcard.js';
import { pngCases, LINK_INFO, GIF_CASE } from './fidelity-corpus.mjs';
import { comparePng, diffImage } from './png.mjs';

// Differences that are intentional (see README, "Differences from the previous renderer"); they are listed but not gated.
const EXPECTED = { linkcard: 'URL card redesigned on purpose (split layout, themes); no longer comparable to the old baseline', entities: 'full Inter coverage (arrow glyph) + 1px auto-height rounding', 'ua-defaults-scale2': 'no list markers, auto-height rounding', images: 'SVG data-URI images are not rendered', 'inline-spans': 'old pipeline dropped spaces between inline tags' };
const max = Number(process.argv[process.argv.indexOf('--max') + 1]) || null;
mkdirSync('out/fidelity', { recursive: true });
const rows = [];
async function check(name, buf) {
  const base = readFileSync(`test/baseline/${name}.png`);
  const r = comparePng(base, buf);
  writeFileSync(`out/fidelity/${name}.png`, buf); writeFileSync(`out/fidelity/${name}.diff.png`, diffImage(r));
  rows.push({ case: name, 'differs %': +r.pct.toFixed(3), '>32 %': +r.strongPct.toFixed(3), '>96 %': +r.grossPct.toFixed(3), note: (r.sizeMismatch ?? '') + (EXPECTED[name] ? ' [expected: ' + EXPECTED[name] + ']' : '') });
}
for (const c of pngCases) await check(c.name, (await renderImage({ ...c })).body);
{
  const { html, css } = linkCardSource(LINK_INFO, { width: 1200, height: 630, theme: 'dark' });
  await check('linkcard', (await renderImage({ html, css, width: 1200, height: 630 })).body);
}
// GIF: decode both with ffmpeg and compare frame by frame
{
  const ff = (await import('@ffmpeg-installer/ffmpeg')).default.path;
  const dir = mkdtempSync(join(tmpdir(), 'hcf-fid-'));
  const { body } = await renderImage({ ...GIF_CASE });
  writeFileSync(join(dir, 'new.gif'), body); writeFileSync(join(dir, 'old.gif'), readFileSync(`test/baseline/${GIF_CASE.name}.gif`));
  for (const k of ['old', 'new']) execFileSync(ff, ['-v', 'error', '-i', join(dir, k + '.gif'), '-vsync', '0', join(dir, k + '-%02d.png')]);
  const frames = readdirSync(dir).filter((f) => /^old-\d+\.png$/.test(f)).length;
  const newFrames = readdirSync(dir).filter((f) => /^new-\d+\.png$/.test(f)).length;
  let pct = 0, strong = 0, gross = 0;
  for (let i = 1; i <= Math.min(frames, newFrames); i++) { const r = comparePng(readFileSync(join(dir, `old-${String(i).padStart(2, '0')}.png`)), readFileSync(join(dir, `new-${String(i).padStart(2, '0')}.png`))); pct = Math.max(pct, r.pct); strong = Math.max(strong, r.strongPct); gross = Math.max(gross, r.grossPct); if (i === Math.ceil(frames / 2)) writeFileSync('out/fidelity/gif-spin.diff.png', diffImage(r)); }
  rows.push({ case: `gif-spin (${newFrames}/${frames} frames, worst frame)`, 'differs %': +pct.toFixed(3), '>32 %': +strong.toFixed(3), '>96 %': +gross.toFixed(3), note: frames === newFrames ? '' : 'frame count differs' });
  writeFileSync('out/fidelity/gif-spin.gif', body);
  rmSync(dir, { recursive: true, force: true });
}
console.table(rows);
const worst = [...rows].sort((a, b) => b['>96 %'] - a['>96 %'] || b['>32 %'] - a['>32 %']).slice(0, 3).map((r) => r.case);
console.log('worst by >96 %:', worst.join(', '), '(see out/fidelity/<name>.diff.png: baseline | current | difference)');
if (max != null && rows.some((r) => r['>96 %'] > max && !r.note.includes('[expected'))) { console.error(`gross (>96) mismatch above ${max}%`); process.exit(1); }
