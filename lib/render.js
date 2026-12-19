import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { buildTree, inlineImagesWith } from './prepare.js';
export { parseDeclarations, decodeEntities } from './prepare.js';


// Resolve next to this module (works from source, from the npm bundle, and on Vercel); cwd is the last resort.
const FONT_DIR = [fileURLToPath(new URL('../fonts/', import.meta.url)), join(process.cwd(), 'fonts')].find((d) => existsSync(join(d, 'inter-latin-400-normal.woff'))) ?? join(process.cwd(), 'fonts');
let fonts;
function loadFonts() {
  return (fonts ??= [
    { name: 'Inter', data: readFileSync(join(FONT_DIR, 'inter-latin-400-normal.woff')), weight: 400, style: 'normal' },
    { name: 'Inter', data: readFileSync(join(FONT_DIR, 'inter-latin-700-normal.woff')), weight: 700, style: 'normal' },
  ]);
}

// Remote images are fetched here (SSRF-guarded) and inlined as data URIs, so Satori never fetches arbitrary URLs.
async function inlineImages(node) {
  if (typeof node !== 'object' || node === null) return node;
  const { imageDataUri } = await import('./net.js');
  return inlineImagesWith(node, imageDataUri);
}

export async function renderImage(opts) {
  if (opts.format === 'gif') { const { renderGif } = await import('./gif.js'); return renderGif(opts); }
  if (opts.format === 'mp4' || opts.format === 'webm') { const { renderVideo } = await import('./video.js'); return renderVideo(opts); }
  const { svg, scale } = await buildSvg(opts);
  if (opts.format === 'svg') return { body: Buffer.from(svg), type: 'image/svg+xml' };
  const png = new Resvg(svg, { fitTo: { mode: 'zoom', value: scale }, background: undefined }).render().asPng();
  return { body: Buffer.from(png), type: 'image/png' };
}

/** Renders and returns a `data:` URL (data:image/png;base64,... by default; svg and gif work too). */
export async function renderDataURL(opts) {
  const { body, type } = await renderImage(opts);
  return `data:${type};base64,${Buffer.from(body).toString('base64')}`;
}

export async function buildSvg({ html = '', css = '', width = 1200, height, scale = 1, background }) {
  const { tree, width: w, height: h, scale: s } = buildTree({ html, css, width, height, scale, background });
  width = w; height = h; scale = s;
  await inlineImages(tree);
  const svg = await satori(tree, { width, ...(height ? { height } : {}), fonts: loadFonts() });
  return { svg, scale, width, height };
}
