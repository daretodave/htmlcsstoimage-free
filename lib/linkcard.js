import { safeFetch, imageDataUri } from './net.js';
import { renderImage } from './render.js';

const decode = (s = '') => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (m, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }[e.toLowerCase()] ?? (e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : m))).trim();
const esc = (s = '') => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function meta(html, ...keys) {
  for (const k of keys) {
    const re = new RegExp(`<meta[^>]+(?:property|name)=["']${k}["'][^>]*>`, 'i');
    const tag = html.match(re)?.[0];
    const c = tag && tag.match(/content=("([^"]*)"|'([^']*)')/i);
    if (c) return decode(c[2] ?? c[3]);
  }
}

export async function pageInfo(target) {
  const r = await safeFetch(target, { maxBytes: 1_500_000, accept: 'text/html,application/xhtml+xml' });
  if (!/html|xml/i.test(r.contentType)) throw new Error('That URL is not an HTML page.');
  const html = r.body.toString('utf8').slice(0, 600_000);
  const head = html.slice(0, html.search(/<\/head>/i) > 0 ? html.search(/<\/head>/i) : 100_000);
  const abs = (u) => { try { return new URL(decode(u), r.url).href; } catch { return undefined; } };
  const title = meta(head, 'og:title', 'twitter:title') ?? decode(head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '');
  const icon = head.match(/<link[^>]+rel=["'][^"']*icon[^"']*["'][^>]*>/i)?.[0]?.match(/href=["']([^"']+)["']/i)?.[1];
  return {
    url: r.url, host: new URL(r.url).hostname.replace(/^www\./, ''),
    title: (title || new URL(r.url).hostname).slice(0, 140),
    description: (meta(head, 'og:description', 'twitter:description', 'description') ?? '').slice(0, 220),
    site: meta(head, 'og:site_name'),
    image: abs(meta(head, 'og:image', 'og:image:url', 'twitter:image', 'twitter:image:src') ?? ''),
    icon: abs(icon ?? '/favicon.ico'),
    color: meta(head, 'theme-color'),
  };
}

/** "URL screenshot": a browser-window card built from the page's own metadata. */
export async function renderLinkCard(target, { width = 1200, height = 630, theme = 'dark', format = 'png', scale = 1 } = {}) {
  const info = await pageInfo(target);
  // Plain URLs: the renderer fetches + inlines them through the SSRF-guarded fetcher.
  const ok = (u, max) => (u ? imageDataUri(u, max).then(() => esc(u), () => null) : null);
  const [img, icon] = await Promise.all([ok(info.image, 3_000_000), ok(info.icon, 300_000)]);
  const { html, css } = linkCardSource(info, { width, height, theme }, img, icon);
  const out = await renderImage({ html, css, width, height, format, scale });
  return { ...out, info };
}

/** The card's HTML + CSS. `img` / `icon` are the (escaped) image sources to use, or null to leave them out. Pure, no network. */
export function linkCardSource(info, { width = 1200, height = 630, theme = 'dark' } = {}, img = info.image ? esc(info.image) : null, icon = info.icon ? esc(info.icon) : null) {
  const dark = theme !== 'light';
  const accent = /^#[0-9a-f]{3,8}$/i.test(info.color ?? '') ? info.color : '#7c3aed';
  const fg = dark ? '#fff' : '#111';
  const html = `<div class="bg"><div class="win">
  <div class="bar"><i class="d r"></i><i class="d y"></i><i class="d g"></i><div class="addr">${esc(info.host)}</div></div>
  <div class="page">
    ${img ? `<img class="hero" src="${img}" width="${width - 80}" height="${height - 80 - 56}">` : `<div class="hero fallback"></div>`}
    <div class="shade"></div>
    <div class="cap">
      <div class="site">${icon ? `<img class="ico" src="${icon}" width="36" height="36">` : ''}<span>${esc(info.site || info.host)}</span></div>
      <h1>${esc(info.title)}</h1>
      ${info.description ? `<p>${esc(info.description)}</p>` : ''}
    </div>
  </div></div></div>`;
  const css = `.bg{height:100%;padding:40px;background:linear-gradient(135deg,${accent},${dark ? '#0e0f13' : '#fff'})}
.win{height:100%;border-radius:20px;overflow:hidden;background:${dark ? '#14161c' : '#fff'};box-shadow:0 30px 80px rgba(0,0,0,.45);position:relative}
.bar{height:56px;flex-direction:row;align-items:center;padding:0 20px;background:${dark ? '#1c1f27' : '#eceef3'}}
.d{width:14px;height:14px;border-radius:50%;margin-right:9px}.r{background:#ff5f57}.y{background:#febc2e}.g{background:#28c840}
.addr{margin-left:18px;flex:1;height:34px;border-radius:17px;background:${dark ? '#0e0f13' : '#fff'};color:${dark ? '#9aa0b0' : '#555'};font-size:20px;padding:0 18px;justify-content:center}
.page{flex:1;position:relative}
.hero{position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover}
.fallback{background:linear-gradient(135deg,${accent},#0e0f13)}
.shade{position:absolute;left:0;right:0;bottom:0;height:75%;background:linear-gradient(180deg,rgba(0,0,0,0),rgba(0,0,0,.82))}
.cap{position:absolute;left:0;right:0;bottom:0;padding:36px 44px;color:#fff}
.site{flex-direction:row;align-items:center;font-size:26px;font-weight:700;opacity:.9;margin-bottom:10px}.ico{border-radius:8px;margin-right:12px}
h1{font-size:${info.title.length > 60 ? 46 : 60}px;line-height:1.08;letter-spacing:-1.5px;margin:0;color:#fff}
p{font-size:26px;line-height:1.35;margin:12px 0 0;opacity:.85;color:#fff}`;
  return { html, css };
}
