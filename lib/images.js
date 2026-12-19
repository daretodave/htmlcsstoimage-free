// Environment-neutral image inlining shared by the Node pipeline and the browser build.
// The renderer only understands data: URIs, so every other <img src> / url() is resolved to one first.
export const TRANSPARENT = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
export const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

const ENT = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' };
const unescapeAttr = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|amp|quot|apos|lt|gt);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e.toLowerCase()]));

async function replaceAsync(str, re, fn) {
  const jobs = [];
  str.replace(re, (...a) => (jobs.push(fn(...a)), ''));
  const out = await Promise.all(jobs);
  let i = 0;
  return str.replace(re, () => out[i++]);
}

/**
 * Replaces every non-data `<img src>` and CSS `url(...)` (style attributes, <style> blocks, `css`) with the data URI
 * that `toDataUri(url)` resolves to. A rejection becomes a transparent pixel. At most `max` distinct URLs are resolved.
 * @returns {Promise<{ html: string, css: string }>}
 */
export async function inlineImages(html, css, toDataUri, max = 32) {
  const cache = new Map();
  const resolve = (url) => {
    if (/^data:/i.test(url) && !toDataUri.data) return Promise.resolve(url); // already inline (set toDataUri.data = true to transform those too)
    if (!cache.has(url)) cache.set(url, cache.size >= max ? Promise.resolve(TRANSPARENT) : Promise.resolve().then(() => toDataUri(url)).catch(() => TRANSPARENT));
    return cache.get(url);
  };
  const inCss = (text) => replaceAsync(text, /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\)/gi, async (m, a, b, c) => {
    const u = unescapeAttr((a ?? b ?? c ?? '').trim());
    if (!u || u.startsWith('#')) return m;
    return 'url(' + (await resolve(u)) + ')';
  });
  html = String(html ?? ''); css = String(css ?? '');
  html = await replaceAsync(html, /(<img\b[^>]*?\bsrc\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s>"']+))/gi, async (m, pre, a, b, c) => {
    const u = unescapeAttr(a ?? b ?? c ?? '').trim();
    return u ? `${pre}"${await resolve(u)}"` : m;
  });
  html = await replaceAsync(html, /(\bstyle\s*=\s*)(?:"([^"]*)"|'([^']*)')/gi, async (m, pre, a, b) => {
    const dq = a !== undefined, v = await inCss(a ?? b);
    return pre + (dq ? `"${v}"` : `'${v}'`);
  });
  html = await replaceAsync(html, /(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, async (m, o, body, c) => o + (await inCss(body)) + c);
  css = await inCss(css);
  return { html, css };
}
