// Builds the CDN / npm browser bundle: dist-cdn/hcf/hcf.js + wasm + fonts, and mirrors it into browser/.
import { build } from 'esbuild';
import { rmSync, mkdirSync, copyFileSync, readFileSync, writeFileSync, cpSync, existsSync } from 'node:fs';
import { gzipSync, brotliCompressSync } from 'node:zlib';

const out = 'dist-cdn/hcf';
rmSync('dist-cdn', { recursive: true, force: true });
mkdirSync(out + '/fonts', { recursive: true });

await build({
  entryPoints: ['browser-src/hcf.js'], outfile: out + '/hcf.js', bundle: true, minify: true, sourcemap: true,
  platform: 'browser', format: 'esm', target: 'es2022', legalComments: 'none', logLevel: 'warning',
});

copyFileSync('node_modules/satori/layout.wasm', out + '/layout.wasm');
copyFileSync('node_modules/@resvg/resvg-wasm/index_bg.wasm', out + '/resvg.wasm');
for (const f of ['inter-latin-400-normal.woff', 'inter-latin-700-normal.woff']) copyFileSync('fonts/' + f, out + '/fonts/' + f);
copyFileSync('node_modules/@fontsource/inter/LICENSE', out + '/fonts/LICENSE-Inter-OFL.txt');
writeFileSync(out + '/fonts/README.txt', 'Inter (latin 400/700, WOFF) from @fontsource/inter. Copyright The Inter Project Authors. SIL Open Font License 1.1, see LICENSE-Inter-OFL.txt.\nSatori reads TTF/OTF/WOFF (not WOFF2).\n');
copyFileSync('browser-src/hcf.d.ts', out + '/hcf.d.ts');
for (const f of ['index.html', 'README.md']) if (existsSync('browser-src/' + f)) copyFileSync('browser-src/' + f, out + '/' + f);
copyFileSync('LICENSE', out + '/LICENSE');

// npm package folder: same files + package.json (kept in git), no playground
const npmFiles = ['hcf.js', 'hcf.js.map', 'hcf.d.ts', 'layout.wasm', 'resvg.wasm', 'LICENSE'];
for (const f of npmFiles) copyFileSync(out + '/' + f, 'browser/' + f);
cpSync(out + '/fonts', 'browser/fonts', { recursive: true });

const sizes = {};
for (const f of ['hcf.js', 'layout.wasm', 'resvg.wasm', 'fonts/inter-latin-400-normal.woff', 'fonts/inter-latin-700-normal.woff']) {
  const b = readFileSync(out + '/' + f);
  sizes[f] = { raw: b.length, gzip: gzipSync(b, { level: 9 }).length, br: brotliCompressSync(b).length };
}
writeFileSync(out + '/sizes.json', JSON.stringify(sizes, null, 1) + '\n');
console.table(sizes);
