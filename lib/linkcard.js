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
export async function renderLinkCard(target, { width = 1200, height = 630, theme = 'dark', layout = 'auto', format = 'png', scale = 1 } = {}) {
  const info = await pageInfo(target);
  // Plain URLs: the renderer fetches + inlines them through the SSRF-guarded fetcher.
  const ok = (u, max) => (u ? imageDataUri(u, max).then(() => esc(u), () => null) : null);
  const [img, icon] = await Promise.all([ok(info.image, 3_000_000), ok(info.icon, 300_000)]);
  const { html, css } = linkCardSource(info, { width, height, theme, layout }, img, icon);
  const out = await renderImage({ html, css, width, height, format, scale });
  return { ...out, info };
}

// ---------- design helpers ----------
const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const hex2 = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
function hsl(h, s, l) { s /= 100; l /= 100; const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return '#' + hex2(f(0) * 255) + hex2(f(8) * 255) + hex2(f(4) * 255); }
function rgb(hex) { let h = hex.replace('#', ''); if (h.length === 3) h = [...h].map((c) => c + c).join(''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
const rgba = (hex, a) => { const [r, g, b] = rgb(hex); return `rgba(${r},${g},${b},${a})`; };
const lum = (hex) => { const [r, g, b] = rgb(hex); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };

/** Accent from the site's theme-color, else a stable, vivid colour derived from the host so every site gets its own look. */
function accents(info) {
  const tc = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(info.color ?? '') ? info.color : null;
  if (tc && lum(tc) > 0.12 && lum(tc) < 0.92) { const [r, g, b] = rgb(tc); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx - mn > 40) return [tc, hsl((hash(info.host) % 60) + 250, 70, 62)]; }
  const h = hash(info.host) % 360;
  return [hsl(h, 82, 60), hsl((h + 48) % 360, 78, 62)];
}

/** Drop the site-name suffix, the description that some sites repeat inside og:title, and other duplicated noise. */
function cleanTitle(info) {
  let t = info.title.replace(/\s+/g, ' ').trim();
  const site = (info.site || '').toLowerCase(), root = info.host.split('.').slice(-2, -1)[0] ?? info.host;
  const d = (info.description || '').toLowerCase().replace(/\s+/g, ' ').slice(0, 28);
  if (d.length >= 20) { const i = t.toLowerCase().indexOf(d); if (i > 8) t = t.slice(0, i).replace(/[\s:–—|·-]+$/, ''); }
  for (const sep of [' | ', ' - ', ' – ', ' — ', ' · ']) {
    const parts = t.split(sep);
    if (parts.length > 1) {
      const last = parts[parts.length - 1].toLowerCase(), first = parts[0].toLowerCase();
      if (last === site || last === root || last === info.host || (site && last.includes(site))) t = parts.slice(0, -1).join(sep);
      else if (first === site || first === root) t = parts.slice(1).join(sep);
    }
  }
  return t.trim() || info.title;
}
function cleanDesc(info, title) {
  let d = (info.description || '').replace(/\s+/g, ' ').trim();
  const m = d.match(/\s[-–—]\s([\w./@-]+)$/);
  if (m && title.toLowerCase().includes(m[1].toLowerCase())) d = d.slice(0, m.index).trim();   // "... - owner/repo" tails
  return d;
}

/** Greedy word wrap at an average glyph width, returns the largest size that fits `maxLines`, truncating with an ellipsis as a last resort. */
function fit(text, boxW, sizes, maxLines, ratio = 0.53) {
  const wrap = (size) => {
    const cap = Math.max(4, Math.floor(boxW / (size * ratio))), lines = []; let cur = '';
    for (const w of text.split(' ')) {
      if (w.length > cap) { if (cur) lines.push(cur); lines.push(w.slice(0, cap)); cur = ''; continue; }
      if ((cur + ' ' + w).trim().length > cap) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim();
    }
    if (cur) lines.push(cur);
    return { lines, cap };
  };
  for (const size of sizes) { const { lines } = wrap(size); if (lines.length <= maxLines) return { size, text }; }
  const size = sizes[sizes.length - 1], { lines, cap } = wrap(size);
  const kept = lines.slice(0, maxLines); let last = kept[maxLines - 1];
  if (last.length > cap - 1) last = last.slice(0, cap - 1);
  kept[maxLines - 1] = last.replace(/[\s,.;:–—-]+$/, '') + '\u2026';
  return { size, text: kept.join(' ') };
}

/** The card's HTML + CSS. `img` / `icon` are the (escaped) image sources to use, or null to leave them out. Pure, no network. */
export function linkCardSource(info, { width = 1200, height = 630, theme = 'dark', layout = 'auto' } = {}, img = info.image ? esc(info.image) : null, icon = info.icon ? esc(info.icon) : null) {
  const u = Math.min(width / 1200, height / 630), px = (n) => Math.max(1, Math.round(n * u)) + 'px';
  const T = ['light', 'aurora', 'midnight'].includes(theme) ? theme : 'dark';
  const [ac, ac2] = accents(info);
  const P = {
    dark:     { canvas: '#07080c', win: '#12141b', bar: '#191c25', addr: '#0a0b10', fg: '#ffffff', mut: '#a8aebf', line: 'rgba(255,255,255,.09)', glow: 0.42 },
    midnight: { canvas: '#02030a', win: '#0b0e1a', bar: '#11152a', addr: '#060812', fg: '#f4f6ff', mut: '#9aa3c7', line: 'rgba(140,160,255,.14)', glow: 0.55 },
    light:    { canvas: '#e9ecf4', win: '#ffffff', bar: '#f0f2f8', addr: '#ffffff', fg: '#0e1016', mut: '#586074', line: 'rgba(15,20,40,.09)', glow: 0.28 },
    aurora:   { canvas: `linear-gradient(135deg,${ac},${ac2})`, win: '#0d0f16', bar: '#151824', addr: '#080a10', fg: '#ffffff', mut: '#b2b8cc', line: 'rgba(255,255,255,.10)', glow: 0 },
  }[T];
  const canvasBg = T === 'aurora' ? P.canvas : `radial-gradient(70% 90% at 6% 0%,${rgba(ac, P.glow)},rgba(0,0,0,0) 62%),radial-gradient(60% 80% at 100% 100%,${rgba(ac2, P.glow * 0.85)},rgba(0,0,0,0) 60%),${P.canvas}`;

  const title = cleanTitle(info), desc = cleanDesc(info, title);
  const stack = layout === 'stack' || (layout === 'auto' && width / height < 1.25);
  const pad = 34, barH = 52, inner = 46;                                   // design units
  const winW = (width / u) - pad * 2, pageW = winW - inner * 2;
  const artW = stack ? pageW : Math.round(pageW * 0.44), gap = 44;
  const textW = stack ? pageW : pageW - artW - gap;
  const t = fit(title, textW, stack ? [64, 56, 48, 42] : [62, 54, 47, 41], 3);
  const dsc = desc ? fit(desc, textW, stack ? [30, 27, 24] : [25, 23], 3, 0.5) : null;
  const siteName = (info.site || info.host.replace(/\.[a-z]{2,}$/i, '')).slice(0, 28);
  const initial = esc((siteName.match(/[A-Za-z0-9]/)?.[0] ?? '#').toUpperCase());
  let path = ''; try { const x = new URL(info.url); path = (x.pathname + x.search).replace(/\/$/, ''); } catch {}
  if (path.length > 34) path = path.slice(0, 33) + '\u2026';

  const badge = icon
    ? `<div class="badge ic"><div class="icw"><img src="${icon}"></div></div>`
    : `<div class="badge mono">${initial}</div>`;
  const frameH = stack ? Math.round(artW / 1.7) : Math.round(artW / 1.91);
  const art = img
    ? `<div class="ghost"></div><div class="frame"><img src="${img}"></div>`
    : `<div class="ghost"></div><div class="frame fb"><div class="ring r1"></div><div class="ring r2"></div><div class="big">${initial}</div></div>`;

  const html = `<div class="bg"><div class="win">
  <div class="bar"><i class="d r"></i><i class="d y"></i><i class="d g"></i><div class="addr"><span class="lock"></span>${esc(info.host)}</div></div>
  <div class="page">
    <div class="txt">
      <div class="site">${badge}<span>${esc(siteName)}</span></div>
      <h1>${esc(t.text)}</h1>
      ${dsc ? `<p>${esc(dsc.text)}</p>` : ''}
      <div class="foot"><span class="chip"><i></i>${esc(info.host)}</span>${path ? `<span class="path">${esc(path)}</span>` : ''}</div>
    </div>
    <div class="art">${art}</div>
  </div></div></div>`;

  const css = `.bg{height:100%;box-sizing:border-box;padding:${px(pad)};background:${canvasBg}}
.win{flex:1;border-radius:${px(24)};overflow:hidden;background:${P.win};box-shadow:0 ${px(34)} ${px(90)} rgba(0,0,0,${T === 'light' ? .22 : .6}),0 0 0 1px ${P.line}}
.bar{height:${px(barH)};flex-direction:row;align-items:center;padding:0 ${px(20)};background:${P.bar};border-bottom:1px solid ${P.line}}
.d{width:${px(13)};height:${px(13)};border-radius:50%;margin-right:${px(8)}}.r{background:#ff5f57}.y{background:#febc2e}.g{background:#28c840}
.addr{margin-left:${px(16)};flex:1;height:${px(32)};border-radius:${px(16)};background:${P.addr};color:${P.mut};font-size:${px(19)};padding:0 ${px(18)};justify-content:center;flex-direction:row;align-items:center;border:1px solid ${P.line}}
.lock{width:${px(9)};height:${px(9)};border-radius:50%;background:#28c840;margin-right:${px(10)}}
.page{flex:1;flex-direction:${stack ? 'column-reverse' : 'row'};align-items:${stack ? 'stretch' : 'center'};justify-content:${stack ? 'center' : 'space-between'};padding:${px(inner)};background:radial-gradient(60% 70% at 100% 0%,${rgba(ac, T === 'light' ? .10 : .16)},rgba(0,0,0,0) 65%)}
.txt{width:${px(textW)};flex-direction:column;justify-content:center;${stack ? `margin-top:${px(26)};` : ''}}
.site{flex-direction:row;align-items:center;margin-bottom:${px(stack ? 16 : 22)};font-size:${px(stack ? 26 : 22)};font-weight:700;letter-spacing:${px(3)};text-transform:uppercase;color:${ac}}
.badge{width:${px(44)};height:${px(44)};border-radius:${px(13)};margin-right:${px(14)};align-items:center;justify-content:center;flex-direction:column}
.ic{background:#fff;box-shadow:0 0 0 1px ${P.line}}.icw{width:${px(30)};height:${px(30)}}.icw img{width:100%;height:100%}.mono{background:linear-gradient(135deg,${ac},${ac2});color:#fff;font-size:${px(26)};font-weight:800;letter-spacing:0}
h1{font-size:${px(t.size)};line-height:1.06;letter-spacing:${px(-t.size * 0.03)};margin:0;color:${P.fg};font-weight:800}
p{font-size:${px(dsc ? dsc.size : 24)};line-height:1.42;margin:${px(stack ? 18 : 20)} 0 0;color:${P.mut}}
.foot{flex-direction:row;align-items:center;margin-top:${px(stack ? 26 : 30)}}
.chip{flex-direction:row;align-items:center;height:${px(38)};padding:0 ${px(16)};border-radius:${px(19)};background:${rgba(ac, .16)};color:${P.fg};font-size:${px(19)};font-weight:700;border:1px solid ${rgba(ac, .35)}}
.chip i{width:${px(9)};height:${px(9)};border-radius:50%;background:${ac};margin-right:${px(10)}}
.path{margin-left:${px(16)};color:${P.mut};font-size:${px(19)}}
.art{width:${px(artW)};align-items:center;justify-content:center;position:relative;${stack ? '' : `height:${px(frameH + 56)};`}}
.ghost{position:absolute;width:${px(artW - 34)};height:${px(frameH)};border-radius:${px(22)};background:linear-gradient(135deg,${ac},${ac2});transform:rotate(${stack ? 1.2 : 4.5}deg);opacity:.9;box-shadow:0 ${px(20)} ${px(50)} ${rgba(ac, .35)}}
.frame{width:${px(artW - 34)};height:${px(frameH)};border-radius:${px(20)};overflow:hidden;background:${P.bar};box-shadow:0 ${px(26)} ${px(60)} rgba(0,0,0,.5),0 0 0 ${px(2)} ${T === 'light' ? '#fff' : 'rgba(255,255,255,.14)'};transform:rotate(${stack ? -0.6 : -1.8}deg);position:relative}
.frame img{width:100%;height:100%;object-fit:cover}
.fb{align-items:center;justify-content:center;background:linear-gradient(135deg,${rgba(ac, .95)},${rgba(ac2, .95)})}
.ring{position:absolute;border-radius:50%;border:${px(2)} solid rgba(255,255,255,.28)}.r1{width:${px(frameH * 1.1)};height:${px(frameH * 1.1)};left:${px((artW - 34) * 0.52)};top:${px(-frameH * 0.25)}}.r2{width:${px(frameH * 0.62)};height:${px(frameH * 0.62)};left:${px(-frameH * 0.12)};top:${px(frameH * 0.58)}}
.big{font-size:${px(frameH * 0.62)};font-weight:800;color:#fff;letter-spacing:-0.04em;opacity:.96}`;
  return { html, css };
}
