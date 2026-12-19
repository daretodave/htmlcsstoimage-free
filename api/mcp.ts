import { renderImage } from '../lib/render.js';
import { gate } from '../lib/limits.js';

const ORIGIN = 'https://htmlcsstoimage.app';
const PROTOCOL = '2025-06-18';

const CSS_SUPPORT = `Satori renders a CSS subset (no browser).
WORKS: flexbox (display:flex, flex-direction, justify-content, align-items, gap, flex-wrap), position relative/absolute, width/height/padding/margin, linear/radial gradients, box-shadow, border, border-radius, transform, opacity, overflow:hidden, font-size/weight/style, line-height, letter-spacing, text-align, text-shadow, text-overflow, remote <img src> and background-image URLs, inline <svg>.
DOES NOT WORK: CSS grid, float, calc(), pseudo-elements/classes (:hover, ::before), media queries, JavaScript, custom web fonts (Inter 400/700 is bundled).
RULES: elements with several children need display:flex (block elements default to flex column); set height:100% on a root element to fill a fixed height; selectors in <style>/css: tag, .class, #id, lists, descendant and child combinators.`;

const props = {
  html: { type: 'string', description: 'HTML markup. <style> blocks are honored.' },
  css: { type: 'string', description: 'Optional extra CSS.' },
  width: { type: 'integer', minimum: 16, maximum: 4000, description: 'Pixels. Default 1200.' },
  height: { type: 'integer', minimum: 16, maximum: 4000, description: 'Pixels. Default: auto.' },
};

const TOOLS = [
  { name: 'render_image', description: 'Render HTML/CSS to a PNG image. Returns the image plus a permanent URL. Free; uses Satori, so only a CSS subset works (call css_support to see it).',
    inputSchema: { type: 'object', required: ['html'], properties: { ...props, scale: { type: 'number', minimum: 0.25, maximum: 4 }, background: { type: 'string', description: 'CSS color. Default transparent.' } } }, annotations: { readOnlyHint: true, openWorldHint: false } },
  { name: 'render_svg', description: 'Render HTML/CSS to SVG markup (text converted to paths). Returns the SVG source as text.',
    inputSchema: { type: 'object', required: ['html'], properties: props }, annotations: { readOnlyHint: true, openWorldHint: false } },
  { name: 'get_image_url', description: 'Build a cacheable GET URL that renders this HTML as an image on request, for <img src>, og:image, emails or markdown. Does not render.',
    inputSchema: { type: 'object', required: ['html'], properties: { ...props, format: { type: 'string', enum: ['png', 'svg'] } } }, annotations: { readOnlyHint: true, openWorldHint: false } },
  { name: 'css_support', description: 'Cheat sheet of which CSS/HTML features work and common layout rules. Read before writing complex markup.',
    inputSchema: { type: 'object', properties: {} }, annotations: { readOnlyHint: true, openWorldHint: false } },
];

const urlFor = (a: any, format = 'png') => {
  const q = new URLSearchParams({ html: a.html, ...(a.css ? { css: a.css } : {}), ...(a.width ? { width: String(a.width) } : {}), ...(a.height ? { height: String(a.height) } : {}), ...(a.scale ? { scale: String(a.scale) } : {}), ...(a.background ? { background: a.background } : {}), ...(format !== 'png' ? { format } : {}) });
  return `${ORIGIN}/api/render?${q}`;
};

async function callTool(name: string, a: any) {
  if (name === 'css_support') return { content: [{ type: 'text', text: CSS_SUPPORT }] };
  if (!a?.html || typeof a.html !== 'string') throw new Error('"html" is required');
  if (a.html.length + String(a.css ?? '').length > 200_000) throw new Error('Input too large (200 KB max).');
  if (name === 'get_image_url') return { content: [{ type: 'text', text: urlFor(a, a.format === 'svg' ? 'svg' : 'png') }] };
  if (name === 'render_svg') {
    const { body } = await renderImage({ ...a, format: 'svg' });
    return { content: [{ type: 'text', text: body.toString('utf8') }] };
  }
  if (name === 'render_image') {
    const { body } = await renderImage({ ...a, format: 'png' });
    return { content: [{ type: 'image', data: body.toString('base64'), mimeType: 'image/png' }, { type: 'text', text: `Permanent URL: ${urlFor(a)}` }] };
  }
  throw Object.assign(new Error(`Unknown tool: ${name}`), { rpc: -32602 });
}

async function handle(m: any): Promise<any | null> {
  const { id, method, params } = m ?? {};
  const ok = (result: any) => ({ jsonrpc: '2.0', id, result });
  const err = (code: number, message: string) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });
  if (id === undefined) return null; // notification
  try {
    switch (method) {
      case 'initialize':
        return ok({ protocolVersion: PROTOCOL, capabilities: { tools: { listChanged: false } }, serverInfo: { name: 'htmlcsstoimage', title: 'htmlcsstoimage.app', version: '1.0.0' },
          instructions: 'Free HTML/CSS to image. Call css_support first for the supported CSS subset, then render_image. Use get_image_url when you only need a link.' });
      case 'ping': return ok({});
      case 'tools/list': return ok({ tools: TOOLS });
      case 'tools/call':
        try { return ok(await callTool(params?.name, params?.arguments)); }
        catch (e: any) { if (e.rpc) return err(e.rpc, e.message); return ok({ isError: true, content: [{ type: 'text', text: String(e?.message ?? e) }] }); }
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
  if (req.method === 'GET' || req.method === 'DELETE') return res.status(405).setHeader('Allow', 'POST').json({ error: 'Stateless MCP server: POST JSON-RPC to this URL (Streamable HTTP). See https://htmlcsstoimage.app/llms-full.txt' });
  if (req.method !== 'POST') return res.status(405).end();
  const g = await gate(req);
  for (const [k, v] of Object.entries(g.headers)) res.setHeader(k, v);
  if (!g.ok) return res.status(g.status!).json({ jsonrpc: '2.0', id: null, error: { code: -32000, message: g.error } });
  const body = req.body;
  if (body === undefined || body === null || typeof body !== 'object') return res.status(400).json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
  const batch = Array.isArray(body);
  const out = (await Promise.all((batch ? body : [body]).map(handle))).filter(Boolean);
  if (!out.length) return res.status(202).end();
  res.setHeader('Content-Type', 'application/json');
  res.status(200).send(JSON.stringify(batch ? out : out[0]));
}
