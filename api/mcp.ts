import { renderImage } from '../lib/render.js';
import { renderLinkCard } from '../lib/linkcard.js';
import { gate } from '../lib/limits.js';
import { record } from '../lib/stats.js';
import { GALLERY, loadTemplate, fillTemplate, variablesOf } from '../lib/templates.js';
import { manager, runCached, FORMATS } from '../lib/workers/invoke.js';
import * as workerStore from '../lib/workers/store.js';

import { origin } from '../lib/session.js';
const DEFAULT_ORIGIN = 'https://hcf.kit.dave.blue';
const O = () => origin();
const PROTOCOL = '2025-06-18';

const INSTRUCTIONS = `htmlcsstoimage.app: free image generation for AI agents. HTML/CSS in, PNG/SVG/GIF out. No keys, no signup.

WORKERS (key holders): worker_list and worker_run call the user's own TypeScript Workers (custom images, optionally written with Claude inside). Needs the header Authorization: Bearer hcf_... for a key attached to their account.

BEST USE, EPIC PR IMAGES: when the user opens or describes a pull request, release, or changelog, call render_template with template "pr-banner" (title, repo, number, additions, deletions, author). It returns the image AND a permanent URL. Put that URL in the PR description as markdown: ![](URL). GitHub caches it; there is nothing to upload or commit.

OTHER RECIPES
- Social/OG card for a blog post or page: render_template "og-card" (title, subtitle, site).
- Quote card: "quote". Big number for a dashboard or changelog: "stat". Call list_templates to see all variables.
- Preview of a web page: url_card (a styled browser-window card built from the page's title, description and og:image. It is not a pixel screenshot).
- Custom design: write HTML+CSS yourself and call render_image (PNG) or render_svg. Call css_support first: this is not a browser, but most static CSS works.
- Animation: render_gif with {{t}} (0..1 progress), {{i}}, {{n}} placeholders and math like {{ t*360 }} or {{ sin(t*6.283)*20 }}. Keep it to about 24 frames.
- When you only need a link (README, email, markdown), use get_image_url or the URL from a render tool. Do not paste base64.

TIPS: set width/height (1200x630 for OG/PR, 1080x1080 for social squares). Put boxes side by side with display:flex or display:grid, and leave text with inline tags as it is. Always show the user the rendered image and the URL.`;

const CSS_SUPPORT = `The renderer is not a browser, but most static CSS works (it is checked against real Chrome).
WORKS: flexbox; CSS grid (templates, areas, repeat(), minmax(), auto-flow); text with inline-block, inline-flex and padded inline elements in the line, vertical-align, ellipsis, line-clamp; tables; float (with standards:true); icons and images next to text; multi-column; form controls (checkbox, radio, input, select, button, progress...); @keyframes, sampled per frame of a GIF or video; position relative/absolute/fixed; calc()/min()/max()/clamp(); modern colors (hsl, oklch, color-mix()); custom properties; @media (against the image size), @supports, @container; selectors incl. :not() :is() :has() :nth-child() and attribute operators; ::before/::after with content and counters; linear/radial/conic gradients; background-clip:text; blend modes; filter and backdrop-filter; clip-path; masks; box-shadow/text-shadow; all border styles, border-image, outline; 2D and 3D transforms; inline <svg> and SVG images; @font-face with data: fonts (WOFF2 too); CSS nesting; text-wrap:balance; text decorations and stroke; remote <img src> and background-image URLs (PNG, JPEG, WebP, GIF).
DOES NOT WORK YET: JavaScript; CSS transitions; web fonts from a URL (Inter 400/700 is bundled); emoji glyphs; :hover and other user-state pseudo-classes never match.
RULES: by default block elements are stacked like a flex column, so put boxes side by side with display:flex or display:grid; width and height do nothing on display:inline, use inline-block; pass standards:true for browser-style block layout (body margin, margin collapsing, list markers, float); set height:100% on a root element to fill a fixed height.
GIF: {{t}} (0..1), {{i}}, {{n}} placeholders plus math: + - * / % ( ) sin cos abs round floor ceil sqrt min max pi.`;

const props = {
  html: { type: 'string', description: 'HTML markup. <style> blocks are honored.' },
  css: { type: 'string', description: 'Optional extra CSS.' },
  width: { type: 'integer', minimum: 16, maximum: 4000, description: 'Pixels. Default 1200.' },
  height: { type: 'integer', minimum: 16, maximum: 4000, description: 'Pixels. Default: auto.' },
  standards: { type: 'boolean', description: 'Browser-style block layout: body margin, margin collapsing, list markers, float. Default false (block elements are stacked like a flex column).' },
};
const RO = { readOnlyHint: true, openWorldHint: false };

const TOOLS = [
  { name: 'render_template', description: 'Render a built-in template (pr-banner, og-card, quote, stat, or a saved id) with values. Best way to make polished PR/OG/social images fast. Returns the image and a permanent URL to embed.',
    inputSchema: { type: 'object', required: ['template'], properties: { template: { type: 'string', description: 'Template id, e.g. "pr-banner".' }, values: { type: 'object', additionalProperties: { type: 'string' }, description: 'Template variables, e.g. {"title":"...","repo":"acme/web","number":"42","additions":"120","deletions":"8","author":"octocat"}' }, width: props.width, height: props.height } }, annotations: RO },
  { name: 'list_templates', description: 'List built-in templates with their variables and defaults.', inputSchema: { type: 'object', properties: {} }, annotations: RO },
  { name: 'render_image', description: 'Render custom HTML/CSS to a PNG. Returns the image plus a permanent URL. Most static CSS works; call css_support for the short list of gaps.',
    inputSchema: { type: 'object', required: ['html'], properties: { ...props, scale: { type: 'number', minimum: 0.25, maximum: 4 }, background: { type: 'string', description: 'CSS color. Default transparent.' } } }, annotations: RO },
  { name: 'render_gif', description: 'Render an animated GIF from HTML/CSS using {{t}} (0..1), {{i}}, {{n}} placeholders and math like {{ t*360 }}. Or pass frames: an array of HTML strings. Max 60 frames, 1000px.',
    inputSchema: { type: 'object', properties: { ...props, frames: { type: 'array', items: { type: 'string' }, description: 'Explicit HTML per frame (alternative to {{t}}).' }, frameCount: { type: 'integer', minimum: 2, maximum: 60, description: 'Default 24.' }, fps: { type: 'integer', minimum: 1, maximum: 30, description: 'Default 12.' }, background: { type: 'string', description: 'GIF has no alpha; default #ffffff.' } } }, annotations: RO },
  { name: 'url_card', description: 'Make a browser-window preview card of any public web page from its title, description and og:image. Not a pixel screenshot. Returns the image plus a URL.',
    inputSchema: { type: 'object', required: ['url'], properties: { url: { type: 'string' }, theme: { type: 'string', enum: ['dark', 'light'] } } }, annotations: { readOnlyHint: true, openWorldHint: true } },
  { name: 'render_svg', description: 'Render HTML/CSS to SVG markup: a valid SVG that embeds the rendered PNG as an <image> (not vector, text is not selectable). Returns the SVG source as text.',
    inputSchema: { type: 'object', required: ['html'], properties: props }, annotations: RO },
  { name: 'get_image_url', description: 'Build a cacheable GET URL that renders this HTML on request, for <img src>, og:image, emails or markdown. Does not render.',
    inputSchema: { type: 'object', required: ['html'], properties: { ...props, format: { type: 'string', enum: ['png', 'svg'] } } }, annotations: RO },
  { name: 'worker_list', description: 'List your Workers: TypeScript functions on htmlcsstoimage.app that render an image, GIF or video when their URL is called (made in the dashboard or with the hcf CLI). Needs your secret key (Authorization: Bearer hcf_...) that is attached to your account.', inputSchema: { type: 'object', properties: {} }, annotations: RO },
  { name: 'worker_run', description: 'Run one of your Workers and return the image it makes. Pass its name and any parameters it reads from ctx.params. Needs your secret key (Authorization: Bearer hcf_...). Results use the worker cache settings; a Claude-powered worker spends from your 50 Claude calls a day.',
    inputSchema: { type: 'object', required: ['name'], properties: { name: { type: 'string', description: 'Worker name, e.g. "oneshot".' }, params: { type: 'object', additionalProperties: { type: 'string' }, description: 'Parameters, e.g. {"prompt":"a neon sunrise poster"}' }, format: { type: 'string', enum: ['png', 'gif', 'mp4', 'webm', 'svg'], description: 'Default png.' } } }, annotations: { readOnlyHint: false, openWorldHint: true } },
  { name: 'foundry_list', description: 'Browse The Foundry: free, hand-reviewed TypeScript Workers shared by the community (each turns a URL into an image, GIF or video). Optional search text or tag. No key needed. Returns title, author, tags, the page URL and the CLI command to fork it (hcf worker fork <handle>/<name>).', inputSchema: { type: 'object', properties: { query: { type: 'string', description: 'Search text.' }, tag: { type: 'string' }, sort: { type: 'string', enum: ['popular', 'new'] } } }, annotations: { readOnlyHint: true, openWorldHint: false } },
  { name: 'css_support', description: 'Cheat sheet of which CSS/HTML features work. Read before writing custom markup.', inputSchema: { type: 'object', properties: {} }, annotations: RO },
];

const PROMPTS = [
  { name: 'pr_image', description: 'Create an epic header image for a pull request and embed it in the PR description.',
    arguments: [{ name: 'title', description: 'PR title', required: true }, { name: 'repo', description: 'owner/name' }, { name: 'number', description: 'PR number' }, { name: 'additions' }, { name: 'deletions' }, { name: 'author' }] },
  { name: 'og_image', description: 'Create a social/OG share image for a page or blog post.', arguments: [{ name: 'title', required: true }, { name: 'subtitle' }, { name: 'site' }] },
];

const urlFor = (a: any, format = 'png') => {
  const q = new URLSearchParams({ html: a.html, ...(a.css ? { css: a.css } : {}), ...(a.width ? { width: String(a.width) } : {}), ...(a.height ? { height: String(a.height) } : {}), ...(a.scale ? { scale: String(a.scale) } : {}), ...(a.background ? { background: a.background } : {}), ...(a.standards ? { standards: '1' } : {}), ...(format !== 'png' ? { format } : {}) });
  return `${O()}/api/render?${q}`;
};
const img = (body: Buffer, mimeType: string, text: string) => ({ content: [{ type: 'image', data: body.toString('base64'), mimeType }, { type: 'text', text }] });

async function callTool(name: string, a: any, req?: any) {
  a = a ?? {};
  if (name === 'foundry_list') {
    const { list, publicView } = await import('../lib/foundry.js');
    const items = (await list({ sort: a.sort === 'new' ? 'new' : 'popular', q: String(a.query ?? ''), tag: String(a.tag ?? ''), limit: 20 })).map(publicView);
    return { content: [{ type: 'text', text: items.length ? items.map((e) => `${e.title} by @${e.handle} (${e.likes} likes, ${e.forks} forks)${e.tags.length ? ' [' + e.tags.join(', ') + ']' : ''}: ${e.desc}\n  ${e.page}\n  fork: ${e.forkCommand}${e.secrets.length ? '  (needs secrets: ' + e.secrets.join(', ') + ')' : ''}`).join('\n') : 'Nothing in the Foundry matches that yet.' }] };
  }
  if (name === 'worker_list' || name === 'worker_run') {
    if (!workerStore.workersEnabled()) throw new Error('Workers need Redis on this deployment.');
    let who; try { who = await manager(req); } catch (e: any) { throw new Error(e.message + ' (MCP: add the header Authorization: Bearer hcf_... to the server config)'); }
    if (name === 'worker_list') {
      const list = await workerStore.listWorkers(who.sub);
      return { content: [{ type: 'text', text: list.length ? list.map((w) => `${w.name} v${w.version} (${w.settings.public ? 'public' : 'private'}, cache ${w.settings.cache}): ${O()}/w/${w.handle}/${w.name}.png`).join('\n') : 'No workers yet. Create one in the dashboard (Workers tab) or with: npx @davidkit/hcf worker new hello' }] };
    }
    const meta = await workerStore.getByName(who.sub, String(a.name ?? '').toLowerCase());
    if (!meta) throw new Error(`No worker named "${a.name}". Call worker_list.`);
    const ext = String(a.format ?? 'png'); if (!FORMATS[ext]) throw new Error('format must be png, gif, mp4, webm or svg.');
    const params: Record<string, string> = {}; for (const [k, v] of Object.entries(a.params ?? {}).slice(0, 40)) { if (/^[A-Za-z0-9_.-]{1,40}$/.test(k)) params[k] = String(v).slice(0, 4000); }
    const r = await runCached(meta, { params, ext, by: 'mcp', showDetails: true });
    if (r.status !== 200 || !Buffer.isBuffer(r.body)) throw new Error((r.body as any)?.error ?? `Worker failed (HTTP ${r.status})`);
    const url = `${O()}/w/${meta.handle}/${meta.name}.${ext}${Object.keys(params).length ? '?' + new URLSearchParams(params) : ''}`;
    const note = `${meta.name} v${meta.version}, cache: ${r.headers['x-cache'] ?? 'none'}${r.headers['x-claude-remaining'] ? ', Claude calls left today: ' + r.headers['x-claude-remaining'] : ''}. ${meta.settings.public ? 'Public URL' : 'URL (needs your key)'}: ${url}`;
    return r.headers['content-type']?.startsWith('image/') && r.headers['content-type'] !== 'image/svg+xml' ? img(r.body, r.headers['content-type'], note) : { content: [{ type: 'text', text: r.headers['content-type'] === 'image/svg+xml' ? r.body.toString('utf8') : `${r.headers['content-type']}, ${r.body.length} bytes. ${note}` }] };
  }
  if (name === 'css_support') return { content: [{ type: 'text', text: CSS_SUPPORT }] };
  if (name === 'list_templates') return { content: [{ type: 'text', text: Object.entries(GALLERY).map(([id, t]) => `${id}: ${t.description} (${t.width}x${t.height})\n  variables: ${Object.entries(t.vars ?? {}).map(([k, v]) => `${k} (default "${v}")`).join(', ')}`).join('\n\n') }] };
  if (name === 'render_template') {
    const t = await loadTemplate(String(a.template ?? ''));
    if (!t) throw new Error(`Unknown template "${a.template}". Call list_templates.`);
    const values: Record<string, string> = Object.fromEntries(Object.entries(a.values ?? {}).map(([k, v]) => [k, String(v)]));
    const { body } = await renderImage({ html: fillTemplate(t.html, values), css: fillTemplate(t.css ?? '', values, true), width: a.width ?? t.width, height: a.height ?? t.height });
    const q = new URLSearchParams(values); if (a.width) q.set('width', String(a.width)); if (a.height) q.set('height', String(a.height));
    return img(body, 'image/png', `Permanent URL (embed as markdown ![](url)): ${O()}/t/${t.id}?${q}\nVariables: ${variablesOf(t).join(', ')}`);
  }
  if (name === 'url_card') {
    if (!a.url) throw new Error('"url" is required');
    const target = /^https?:\/\//i.test(a.url) ? a.url : 'https://' + a.url;
    const { body, info } = await renderLinkCard(target, { theme: a.theme });
    return img(body, 'image/png', `Card for "${info.title}". Permanent URL: ${O()}/api/url?url=${encodeURIComponent(target)}${a.theme ? '&theme=' + a.theme : ''}`);
  }
  if (name === 'render_gif') {
    if (!a.html && !a.frames) throw new Error('Provide "html" with {{t}} placeholders, or "frames".');
    const { body } = await renderImage({ ...a, format: 'gif' });
    return img(body, 'image/gif', `Animated GIF, ${body.length} bytes.`);
  }
  if (!a.html || typeof a.html !== 'string') throw new Error('"html" is required');
  if (a.html.length + String(a.css ?? '').length > 200_000) throw new Error('Input too large (200 KB max).');
  if (name === 'get_image_url') return { content: [{ type: 'text', text: urlFor(a, a.format === 'svg' ? 'svg' : 'png') }] };
  if (name === 'render_svg') { const { body } = await renderImage({ ...a, format: 'svg' }); return { content: [{ type: 'text', text: body.toString('utf8') }] }; }
  if (name === 'render_image') { const { body } = await renderImage({ ...a, format: 'png' }); return img(body, 'image/png', `Permanent URL: ${urlFor(a)}`); }
  throw Object.assign(new Error(`Unknown tool: ${name}`), { rpc: -32602 });
}

function getPrompt(name: string, a: any = {}) {
  const user = (text: string) => ({ messages: [{ role: 'user', content: { type: 'text', text } }] });
  if (name === 'pr_image') {
    const v = Object.entries(a).filter(([, x]) => x).map(([k, x]) => `${k}=${JSON.stringify(x)}`).join(', ');
    return { description: 'Epic PR image', ...user(`Make an epic header image for this pull request using the htmlcsstoimage MCP: call render_template with template "pr-banner" and values {${v}}. Fill any missing values (repo, number, additions, deletions, author) from the current git/PR context if you can. Then show me the image and add the returned permanent URL to the top of the PR description as ![](URL).`) };
  }
  if (name === 'og_image') return { description: 'OG image', ...user(`Make a 1200x630 social share image with the htmlcsstoimage MCP: render_template "og-card" with ${Object.entries(a).map(([k, x]) => `${k}=${JSON.stringify(x)}`).join(', ')}. Show me the image and give me the og:image <meta> tag using the permanent URL.`) };
  throw Object.assign(new Error(`Unknown prompt: ${name}`), { rpc: -32602 });
}

async function handle(m: any, req: any): Promise<any | null> {
  const { id, method, params } = m ?? {};
  const ok = (result: any) => ({ jsonrpc: '2.0', id, result });
  const err = (code: number, message: string) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });
  if (id === undefined) return null;
  try {
    switch (method) {
      case 'initialize':
        return ok({ protocolVersion: PROTOCOL, capabilities: { tools: { listChanged: false }, prompts: { listChanged: false } }, serverInfo: { name: 'htmlcsstoimage', title: 'htmlcsstoimage.app: free images for PRs, OG cards & more', version: '1.1.0', websiteUrl: O() }, instructions: INSTRUCTIONS });
      case 'ping': return ok({});
      case 'tools/list': return ok({ tools: TOOLS });
      case 'prompts/list': return ok({ prompts: PROMPTS });
      case 'prompts/get':
        try { return ok(getPrompt(params?.name, params?.arguments)); } catch (e: any) { return err(e.rpc ?? -32603, e.message); }
      case 'tools/call':
        { const t0 = performance.now(); const tool = String(params?.name);
        try { const out: any = await callTool(params?.name, params?.arguments, req); if (tool !== 'css_support' && tool !== 'list_templates' && tool !== 'worker_list' && tool !== 'worker_run' && tool !== 'foundry_list') await record(req, { route: 'mcp:' + tool, ms: performance.now() - t0, status: 200, format: out?.content?.[0]?.mimeType?.split('/')[1] ?? '' }); return ok(out); }
        catch (e: any) { if (e.rpc) return err(e.rpc, e.message); await record(req, { route: 'mcp:' + tool, ms: 0, status: 422 }); return ok({ isError: true, content: [{ type: 'text', text: String(e?.message ?? e) }] }); }
        }
      default: return err(-32601, `Method not found: ${method}`);
    }
  } catch (e: any) { return err(-32603, String(e?.message ?? e)); }
}

export const config = { maxDuration: 30 };

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'content-type, accept, authorization, x-api-key, mcp-session-id, mcp-protocol-version');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method === 'GET' || req.method === 'DELETE') return res.status(405).setHeader('Allow', 'POST').json({ error: 'Stateless MCP server: POST JSON-RPC to this URL (Streamable HTTP). See https://hcf.kit.dave.blue/llms-full.txt' });
  if (req.method !== 'POST') return res.status(405).end();
  const g = await gate(req);
  for (const [k, v] of Object.entries(g.headers)) res.setHeader(k, v);
  if (!g.ok) return res.status(g.status!).json({ jsonrpc: '2.0', id: null, error: { code: -32000, message: g.error } });
  const body = req.body;
  if (body === undefined || body === null || typeof body !== 'object') return res.status(400).json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
  const batch = Array.isArray(body);
  const out = (await Promise.all((batch ? body : [body]).map((x: any) => handle(x, req)))).filter(Boolean);
  if (!out.length) return res.status(202).end();
  res.setHeader('Content-Type', 'application/json');
  res.status(200).send(JSON.stringify(batch ? out : out[0]));
}
