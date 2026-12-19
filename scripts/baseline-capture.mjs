// Captures the reference corpus with the PREVIOUS pipeline (Satori + resvg). Only runs against that pipeline's lib/ (git 8338f2e).
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { renderImage } from '../lib/render.js';
import { pngCases, LINK_INFO, GIF_CASE } from './fidelity-corpus.mjs';
const out = 'test/baseline/';
mkdirSync(out, { recursive: true });
for (const c of pngCases) {
  const { body } = await renderImage({ ...c });
  writeFileSync(out + c.name + '.png', body); console.log(c.name, body.length);
}
// link card: use the real builder with the page lookup + image fetch stubbed out
let src = readFileSync('lib/linkcard.js', 'utf8')
  .replace("import { safeFetch, imageDataUri } from './net.js';", '')
  .replace("import { renderImage } from './render.js';", "import { renderImage } from './render.js';")
  .replace('const info = await pageInfo(target);', 'const info = globalThis.__LINK_INFO;')
  .replace('imageDataUri(u, max).then(() => esc(u), () => null)', 'Promise.resolve(esc(u))');
src = src.replace(/export async function pageInfo[\s\S]*?\n}\n/, '');
writeFileSync('lib/_lc_baseline.js', src);
globalThis.__LINK_INFO = LINK_INFO;
const { renderLinkCard } = await import('../lib/_lc_baseline.js');
const lc = await renderLinkCard('https://example.com/post');
writeFileSync(out + 'linkcard.png', lc.body); console.log('linkcard', lc.body.length);
import('node:fs').then((fs) => fs.rmSync('lib/_lc_baseline.js'));
const g = await renderImage({ ...GIF_CASE });
writeFileSync(out + GIF_CASE.name + '.gif', g.body); console.log('gif', g.body.length);
