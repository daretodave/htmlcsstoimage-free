// The whole app as a Node server: `htmlcsstoimage-free serve`. Same handlers as the Vercel functions.
import http from 'node:http';
import https from 'node:https';
import { readFile, access } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import render from '../api/render.js';
import keys from '../api/keys.js';
import mcp from '../api/mcp.js';
import tpl from '../api/t.js';
import tpls from '../api/templates.js';
import urlcard from '../api/url.js';
import auth from '../api/auth.js';
import dash from '../api/dashboard.js';
import stats from '../api/stats.js';
import suggest from '../api/suggest.js';
import count from '../api/count.js';
import og from '../api/og.js';
import avatar from '../api/avatar.js';
import gallery from '../api/gallery.js';
import oneshot from '../api/oneshot.js';
import community from '../api/community.js';
import workers from '../api/workers.js';

export type ServeOptions = { port?: number; host?: string; domain?: string; cert?: string; key?: string };

const DEFAULT_ORIGIN = 'https://hcf.kit.dave.blue';
const ROUTES: Record<string, any> = { '/api/render': render, '/api/keys': keys, '/api/mcp': mcp, '/mcp': mcp, '/api/t': tpl, '/api/templates': tpls, '/api/url': urlcard, '/api/auth': auth, '/api/dashboard': dash, '/api/stats': stats, '/api/suggest': suggest, '/api/count': count, '/api/og': og, '/api/avatar': avatar, '/api/gallery': gallery, '/api/oneshot': oneshot, '/api/community': community, '/api/workers': workers };
const TYPES: Record<string, string> = { '.js': 'text/javascript; charset=utf-8', '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.ico': 'image/x-icon' };
const REWRITE = new Set(['.html', '.txt', '.json', '.xml', '.svg']);

async function findPublic(): Promise<string> {
  for (const d of [fileURLToPath(new URL('../public/', import.meta.url)), join(process.cwd(), 'public')]) {
    try { await access(join(d, 'index.html')); return d; } catch {}
  }
  throw new Error('Could not find the public/ folder next to this package.');
}

export async function startServer(o: ServeOptions = {}) {
  const port = o.port ?? Number(process.env.PORT ?? 3000);
  const host = o.host ?? process.env.HOST ?? '127.0.0.1';
  const tls = !!(o.cert && o.key);
  const shown = host === '0.0.0.0' || host === '::' ? 'localhost' : host;
  // Public origin = what browsers/OAuth/MCP clients use to reach this server.
  const publicOrigin = o.domain
    ? (/^https?:\/\//.test(o.domain) ? o.domain : `${/^(localhost|127\.|\d+\.\d+\.\d+\.\d+)/.test(o.domain) && !tls ? 'http' : 'https'}://${o.domain}`).replace(/\/$/, '')
    : (process.env.PUBLIC_ORIGIN ?? `${tls ? 'https' : 'http'}://${shown}:${port}`).replace(/\/$/, '');
  process.env.PUBLIC_ORIGIN = publicOrigin;
  const PUBLIC = await findPublic();

  const handle = async (req: any, res: any) => {
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/healthz') { res.statusCode = 200; return res.end('ok'); }
    if (url.pathname === '/og-live.png') { url.pathname = '/api/og'; req.url = url.pathname + url.search; }
    if (url.pathname === '/sumi-live.svg') { url.pathname = '/api/avatar'; req.url = url.pathname + url.search; }
    const wm = url.pathname.match(/^\/w\/([\w-]+)\/([\w.-]+)$/);
    if (wm) { url.pathname = '/api/workers'; url.searchParams.set('__o', wm[1]); url.searchParams.set('__f', wm[2]); req.url = url.pathname + url.search; }
    const tm = url.pathname.match(/^\/t\/([\w-]+)$/);
    const am = url.pathname.match(/^\/api\/auth\/(\w+)\/(\w+)$/);
    if (am) { url.pathname = '/api/auth'; url.searchParams.set('provider', am[1]); url.searchParams.set('action', am[2]); req.url = url.pathname + url.search; }
    if (tm) { url.pathname = '/api/t'; url.searchParams.set('id', tm[1]); req.url = url.pathname + url.search; }
    const handler = ROUTES[url.pathname];
    if (handler) {
      res.status = (c: number) => { res.statusCode = c; return res; };
      res.json = (v: any) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(v)); };
      res.send = (b: any) => res.end(b);
      if (['POST', 'PATCH', 'DELETE', 'PUT'].includes(req.method)) {
        const chunks: Buffer[] = []; let n = 0;
        for await (const c of req) { n += c.length; if (n > 1_000_000) { res.statusCode = 413; return res.end('Payload too large'); } chunks.push(c); }
        try { req.body = JSON.parse(Buffer.concat(chunks).toString() || '{}'); } catch { req.body = undefined; }
      }
      try { return await handler(req, res); } catch (e: any) { res.statusCode = 500; return res.end(String(e?.message ?? e)); }
    }
    let p = url.pathname === '/' ? '/index.html' : url.pathname;
    if (['/dashboard', '/privacy', '/terms', '/templates'].includes(p)) p += '.html';
    if (/^\/foundry(\/[a-z0-9-]+){0,2}\/?$/i.test(p)) p = '/foundry.html';
    if (/^\/u\/[a-z0-9-]+$/i.test(p)) p = '/templates.html';
    const rel = normalize(p).replace(/^(\.\.[/\\])+/, '');
    try {
      let data: Buffer | string = await readFile(join(PUBLIC, rel));
      const ext = extname(rel);
      res.setHeader('Content-Type', TYPES[ext] ?? 'application/octet-stream');
      if (REWRITE.has(ext) && publicOrigin !== DEFAULT_ORIGIN) data = data.toString('utf8').split(DEFAULT_ORIGIN).join(publicOrigin);
      res.end(data);
    } catch {
      // the hero video/poster are not shipped in the npm package (size): fall back to the hosted copy
      if (/^\/hero(-poster)?\.(mp4|webm|jpg)$/.test(p) || p.startsWith('/lib/')) { res.statusCode = 302; res.setHeader('Location', DEFAULT_ORIGIN + p); return res.end(); }
      res.statusCode = 404; res.end('Not found');
    }
  };

  const server = tls ? https.createServer({ cert: readFileSync(o.cert!), key: readFileSync(o.key!) }, handle) : http.createServer(handle);
  await new Promise<void>((ok, bad) => { server.once('error', bad); server.listen(port, host, ok); });
  const limits = process.env.UPSTASH_REDIS_REST_URL ? 'ON (Upstash Redis)' : 'OFF (unlimited)';
  const accounts = process.env.SESSION_SECRET && process.env.UPSTASH_REDIS_REST_URL ? 'available' : 'off (needs Redis + SESSION_SECRET + OAuth credentials)';
  console.log(`\n  htmlcsstoimage-free\n  listening   ${tls ? 'https' : 'http'}://${host}:${port}\n  public URL  ${publicOrigin}\n  rate limits ${limits}\n  accounts    ${accounts}\n  health      ${tls ? 'https' : 'http'}://${shown}:${port}/healthz\n`);
  return server;
}
