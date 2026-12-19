import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import satori from 'satori';
import { html as parseHtml } from 'satori-html';
import { Resvg } from '@resvg/resvg-js';

// Resolve next to this module (works from source, from the npm bundle, and on Vercel); cwd is the last resort.
const FONT_DIR = [fileURLToPath(new URL('../fonts/', import.meta.url)), join(process.cwd(), 'fonts')].find((d) => existsSync(join(d, 'inter-latin-400-normal.woff'))) ?? join(process.cwd(), 'fonts');
let fonts;
function loadFonts() {
  return (fonts ??= [
    { name: 'Inter', data: readFileSync(join(FONT_DIR, 'inter-latin-400-normal.woff')), weight: 400, style: 'normal' },
    { name: 'Inter', data: readFileSync(join(FONT_DIR, 'inter-latin-700-normal.woff')), weight: 700, style: 'normal' },
  ]);
}

const camel = (p) => (p.startsWith('--') ? p : p.replace(/-([a-z])/g, (_, c) => c.toUpperCase()));

// "a:b; c:d" -> { a: 'b', c: 'd' }
export function parseDeclarations(text) {
  const out = {};
  for (const decl of String(text).split(';')) {
    const i = decl.indexOf(':');
    if (i < 1) continue;
    const prop = decl.slice(0, i).trim();
    const val = decl.slice(i + 1).replace(/!important/g, '').trim();
    if (prop && val) out[camel(prop)] = /^-?\d+(\.\d+)?$/.test(val) && prop !== 'font-weight' && prop !== 'line-height' && prop !== 'opacity' && prop !== 'flex' && prop !== 'flex-grow' && prop !== 'flex-shrink' && prop !== 'z-index' ? Number(val) : val;
  }
  return out;
}

// Tiny stylesheet parser: supports tag, .class, #id, compound (a.b#c), selector lists,
// and descendant (a b) / child (a > b) combinators. No pseudo-classes or media queries.
function parseStylesheet(css) {
  const rules = [];
  const clean = String(css).replace(/\/\*[\s\S]*?\*\//g, '');
  const re = /([^{}@]+)\{([^{}]*)\}/g;
  let m, order = 0;
  while ((m = re.exec(clean))) {
    const style = parseDeclarations(m[2]);
    for (const sel of m[1].split(',')) {
      const s = sel.trim();
      if (!s || /[:\[*+~]/.test(s)) continue;
      const parts = s.replace(/\s*>\s*/g, ' > ').split(/\s+/);
      const chain = [];
      for (let i = 0; i < parts.length; i++) {
        if (parts[i] === '>') continue;
        chain.push({ child: parts[i - 1] === '>', ...parseCompound(parts[i]) });
      }
      const spec = chain.reduce((n, c) => n + (c.id ? 100 : 0) + c.classes.length * 10 + (c.tag ? 1 : 0), 0);
      rules.push({ chain, style, spec, order: order++ });
    }
  }
  return rules.sort((a, b) => a.spec - b.spec || a.order - b.order);
}

function parseCompound(s) {
  const tag = (s.match(/^[a-zA-Z][\w-]*/) || [])[0];
  const id = (s.match(/#([\w-]+)/) || [])[1];
  const classes = [...s.matchAll(/\.([\w-]+)/g)].map((x) => x[1]);
  return { tag, id, classes };
}

function matches(c, node) {
  if (typeof node !== 'object') return false;
  const cls = String(node.props.class ?? '').split(/\s+/);
  return (!c.tag || c.tag === node.type) && (!c.id || c.id === node.props.id) && c.classes.every((k) => cls.includes(k));
}

function ruleMatches(chain, node, ancestors) {
  const last = chain.length - 1;
  if (!matches(chain[last], node)) return false;
  let a = ancestors.length - 1;
  for (let i = last - 1; i >= 0; i--) {
    const needDirect = chain[i + 1].child;
    let found = false;
    while (a >= 0) {
      const ok = matches(chain[i], ancestors[a--]);
      if (ok) { found = true; break; }
      if (needDirect) return false;
    }
    if (!found) return false;
  }
  return true;
}

// Browser-ish defaults so ordinary HTML looks right in Satori's flexbox world.
const UA = {
  h1: { fontSize: 32, fontWeight: 700, margin: '21px 0' },
  h2: { fontSize: 24, fontWeight: 700, margin: '19px 0' },
  h3: { fontSize: 19, fontWeight: 700, margin: '18px 0' },
  h4: { fontSize: 16, fontWeight: 700, margin: '21px 0' },
  h5: { fontSize: 13, fontWeight: 700, margin: '22px 0' },
  h6: { fontSize: 11, fontWeight: 700, margin: '24px 0' },
  p: { margin: '16px 0' },
  b: { fontWeight: 700 },
  strong: { fontWeight: 700 },
  i: { fontStyle: 'italic' },
  em: { fontStyle: 'italic' },
  u: { textDecoration: 'underline' },
  a: { textDecoration: 'underline' },
  ul: { margin: '16px 0', paddingLeft: 24 },
  ol: { margin: '16px 0', paddingLeft: 24 },
};
const BLOCKY = new Set(['div', 'section', 'article', 'header', 'footer', 'main', 'nav', 'aside', 'ul', 'ol', 'li', 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'figure', 'body']);
const INLINE = new Set(['span', 'b', 'strong', 'i', 'em', 'u', 'a', 'code', 'small', 'mark']);

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', copy: '©', reg: '®', hellip: '…', mdash: '—', ndash: '–', larr: '←', rarr: '→', hearts: '♥' };
export const decodeEntities = (t) =>
  t.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') { const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); try { return String.fromCodePoint(n); } catch { return m; } }
    return NAMED[e.toLowerCase()] ?? m;
  });

function prepare(node, rules, ancestors = []) {
  if (typeof node === 'string') return decodeEntities(node);
  if (typeof node !== 'object' || node === null) return node;
  const props = { ...node.props };
  delete props.tw; delete props.class_; 
  const inline = typeof props.style === 'string' ? parseDeclarations(props.style) : props.style || {};
  const fromSheet = {};
  for (const r of rules) if (ruleMatches(r.chain, node, ancestors)) Object.assign(fromSheet, r.style);
  const style = { ...(UA[node.type] || {}), ...fromSheet, ...inline };
  const rawKids = [].concat(props.children ?? []);
  const inlineOnly = rawKids.length > 0 && rawKids.every((k) => typeof k !== 'object' || INLINE.has(k.type) || k.type === 'br');
  if (BLOCKY.has(node.type) && !style.display && !inlineOnly) {
    style.display = 'flex';
    style.flexDirection ??= 'column';
  }
  if (node.type === 'body' || node.type === 'html') node.type = 'div';
  const kids = [].concat(props.children ?? []);
  const nextAnc = [...ancestors, { type: node.type, props: { ...props, style } }];
  // Satori needs explicit flex when an inline-only node holds several children.
  props.children = kids.map((k) => prepare(k, rules, nextAnc));
  if (props.children.length === 1) props.children = props.children[0];
  if (props.children.length === 0) delete props.children;
  if (props.children !== undefined && !style.display && !INLINE.has(node.type) && [].concat(props.children).length > 1 && !inlineOnly) style.display = 'flex';
  props.style = style;
  return { type: node.type === 'body' ? 'div' : node.type, props };
}

const TRANSPARENT = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

// Remote images are fetched here (SSRF-guarded) and inlined as data URIs, so Satori never fetches arbitrary URLs.
async function inlineImages(node) {
  if (typeof node !== 'object' || node === null) return node;
  const { imageDataUri } = await import('./net.js');
  const safe = (u) => (u.startsWith('data:') ? u : imageDataUri(u).catch(() => TRANSPARENT));
  const walk = async (n) => {
    if (typeof n !== 'object' || n === null) return;
    const p = n.props;
    if (n.type === 'img' && typeof p.src === 'string') p.src = await safe(p.src);
    const bg = p.style?.backgroundImage;
    if (typeof bg === 'string' && /url\(/i.test(bg)) {
      const urls = [...bg.matchAll(/url\((['"]?)([^'")]+)\1\)/gi)];
      let out = bg;
      for (const m of urls) out = out.replace(m[0], 'url(' + (await safe(m[2])) + ')');
      p.style.backgroundImage = out;
    }
    for (const c of [].concat(p.children ?? [])) await walk(c);
  };
  await walk(node);
  return node;
}

export async function renderImage(opts) {
  if (opts.format === 'gif') { const { renderGif } = await import('./gif.js'); return renderGif(opts); }
  if (opts.format === 'mp4' || opts.format === 'webm') { const { renderVideo } = await import('./video.js'); return renderVideo(opts); }
  const { svg, scale } = await buildSvg(opts);
  if (opts.format === 'svg') return { body: Buffer.from(svg), type: 'image/svg+xml' };
  const png = new Resvg(svg, { fitTo: { mode: 'zoom', value: scale }, background: undefined }).render().asPng();
  return { body: Buffer.from(png), type: 'image/png' };
}

export async function buildSvg({ html = '', css = '', width = 1200, height, scale = 1, background }) {
  width = clamp(Number(width) || 1200, 16, 4000);
  if (height != null && height !== '') height = clamp(Number(height) || 630, 16, 4000);
  else height = undefined;
  scale = clamp(Number(scale) || 1, 0.25, 4);

  // Pull <style> blocks out of the HTML into the stylesheet.
  const styleBlocks = [];
  html = String(html).replace(/<style[^>]*>([\s\S]*?)<\/style>/gi, (_, c) => (styleBlocks.push(c), ''));
  const rules = parseStylesheet([...styleBlocks, css].join('\n'));

  // The parser trims whitespace around inline tags; keep a visible space there.
  const IN = 'span|b|strong|i|em|u|a|code|small|mark';
  html = html
    .replace(new RegExp('([^>\\s])[ \\t]+(<(?:' + IN + ')[\\s>])', 'gi'), '$1\u00a0$2')
    .replace(new RegExp('(</(?:' + IN + ')>)[ \\t]+([^<\\s])', 'gi'), '$1\u00a0$2');
  const parsed = parseHtml(html);
  // satori-html wraps content in a 100%x100% root; unwrap so sizing is under the user's control.
  const content = [].concat(parsed.props.children ?? []);
  const root = {
    type: 'div',
    props: {
      style: { display: 'flex', flexDirection: 'column', width: '100%', ...(height ? { height: '100%' } : {}), ...(background ? { backgroundColor: background } : {}), fontFamily: 'Inter' },
      children: content,
    },
  };
  const tree = prepare(root, rules);
  await inlineImages(tree);
  const svg = await satori(tree, { width, ...(height ? { height } : {}), fonts: loadFonts() });
  return { svg, scale, width, height };
}

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
