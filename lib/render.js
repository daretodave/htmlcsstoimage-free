import { engine } from './sumi.js';
import { inlineImages } from './images.js';
import { normalizeOptions, svgFromPng } from './options.js';
export { normalizeOptions };

// Remote images are fetched here (SSRF-guarded) and inlined as data URIs, so the renderer never fetches arbitrary URLs.
/** Pass the same `memo` map across frames so each remote image is fetched once. */
export async function nodeInline(html, css, memo = new Map()) {
  if (!/<img\b|url\(/i.test(html + css)) return { html, css };
  const { imageDataUri } = await import('./net.js');
  return inlineImages(html, css, (u) => (memo.has(u) ? memo.get(u) : (memo.set(u, imageDataUri(u)), memo.get(u))));
}

/** HTML -> PNG bytes through Sumi, plus the pixel size and scale. Shared by PNG, SVG and video output. */
export async function renderPng({ html = '', css = '', memo, ...rest }) {
  const o = normalizeOptions(rest);
  const [Sumi, src] = await Promise.all([engine(), nodeInline(String(html), String(css), memo)]);
  const png = Buffer.from(await Sumi.render(src.html, { ...o, css: src.css }));
  return { png, width: png.readUInt32BE(16), height: png.readUInt32BE(20), scale: o.scale };
}

export async function renderImage(opts) {
  if (opts.format === 'gif') { const { renderGif } = await import('./gif.js'); return renderGif(opts); }
  if (opts.format === 'mp4' || opts.format === 'webm') { const { renderVideo } = await import('./video.js'); return renderVideo(opts); }
  const { png, width, height, scale } = await renderPng(opts);
  if (opts.format === 'svg') return { body: Buffer.from(svgFromPng(png.toString('base64'), width, height, scale)), type: 'image/svg+xml' };
  return { body: png, type: 'image/png' };
}

/** Renders and returns a `data:` URL (data:image/png;base64,... by default; svg, gif and video work too). */
export async function renderDataURL(opts) {
  const { body, type } = await renderImage(opts);
  return `data:${type};base64,${Buffer.from(body).toString('base64')}`;
}
