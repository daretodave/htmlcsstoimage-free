// Approximate Vercel function bundle size: files traced by @vercel/nft for an entry + vercel.json includeFiles.
import { nodeFileTrace } from '@vercel/nft';
import { statSync, readFileSync } from 'node:fs';
import { globSync } from 'node:fs';
const entry = process.argv[2] ?? 'api/render.ts';
const { fileList } = await nodeFileTrace([entry], { base: process.cwd(), processCwd: process.cwd() });
const files = new Set([...fileList].map((f) => f.replace(/\\/g, '/')));
const inc = JSON.parse(readFileSync('vercel.json', 'utf8')).functions?.[entry]?.includeFiles;
if (inc) for (const g of String(inc).replace(/^\{|\}$/g, '').split(',')) for (const f of globSync(g)) if (statSync(f).isFile()) files.add(f.replace(/\\/g, '/'));
let total = 0; const by = {};
for (const f of files) { let s = 0; try { s = statSync(f).size; } catch {} total += s; const k = f.startsWith('node_modules/') ? f.split('/').slice(0, f.startsWith('node_modules/@') ? 3 : 2).join('/') : f.split('/')[0]; by[k] = (by[k] ?? 0) + s; }
const top = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k}=${(v / 1048576).toFixed(2)}MB`);
console.log(`${entry}: ${(total / 1048576).toFixed(1)} MB, ${files.size} files; top: ${top.join(', ')}`);
