// Self-host: `npm start`. Same handlers as the Vercel functions, plain Node http server.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
import render from '../api/render.js';
import keys from '../api/keys.js';
import mcp from '../api/mcp.js';

const PORT = Number(process.env.PORT ?? 3000);
const PUBLIC = join(process.cwd(), 'public');
const ROUTES: Record<string, any> = { '/api/render': render, '/api/keys': keys, '/api/mcp': mcp, '/mcp': mcp };
const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml' };

http.createServer(async (req: any, res: any) => {
  const url = new URL(req.url, 'http://x');
  const handler = ROUTES[url.pathname];
  if (handler) {
    res.status = (c: number) => { res.statusCode = c; return res; };
    res.json = (o: any) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
    res.send = (b: any) => res.end(b);
    if (req.method === 'POST') {
      const chunks: Buffer[] = []; for await (const c of req) chunks.push(c);
      try { req.body = JSON.parse(Buffer.concat(chunks).toString() || '{}'); } catch { req.body = undefined; }
    }
    try { return await handler(req, res); } catch (e: any) { res.statusCode = 500; return res.end(String(e?.message ?? e)); }
  }
  const rel = normalize(url.pathname === '/' ? '/index.html' : url.pathname).replace(/^(\.\.[/\\])+/, '');
  try {
    const data = await readFile(join(PUBLIC, rel));
    res.setHeader('Content-Type', TYPES[extname(rel)] ?? 'application/octet-stream');
    res.end(data);
  } catch { res.statusCode = 404; res.end('Not found'); }
}).listen(PORT, () => console.log(`htmlcsstoimage-free on http://localhost:${PORT}  (rate limits ${process.env.UPSTASH_REDIS_REST_URL ? 'ON' : 'OFF: unlimited'})`));
