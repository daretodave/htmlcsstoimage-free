// Tiny static server for dist-cdn/ + examples/ with CORS: * and application/wasm. Usage: node scripts/serve-cdn.mjs [port]
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
const port = Number(process.argv[2] || 8787);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.wasm': 'application/wasm', '.woff': 'font/woff', '.json': 'application/json', '.map': 'application/json', '.md': 'text/markdown', '.txt': 'text/plain', '.ts': 'text/plain' };
// /hcf/* -> dist-cdn/hcf/* (mirrors https://www.dave.blue/lib/hcf/), /examples/* -> examples/*
http.createServer(async (req, res) => {
  const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
  if (p.includes('..')) { res.writeHead(400).end(); return; }
  let file = p.startsWith('examples') ? p : join('dist-cdn', p);
  try { if ((await stat(file)).isDirectory()) file = join(file, 'index.html'); } catch {}
  res.setHeader('Access-Control-Allow-Origin', '*');
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
  } catch { res.writeHead(404).end('not found'); }
}).listen(port, () => console.log(`serving http://localhost:${port}/hcf/  and /examples/frontend-only/`));
