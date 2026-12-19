// Builds the CDN / npm browser bundle: dist-cdn/hcf/hcf.js + Sumi wasm + fonts, mirrors it into browser/ (npm) and public/lib/hcf (hosted copy).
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

// The small (no JPEG/WebP decoders) wasm; JPEG/WebP/SVG images are re-encoded to PNG by the browser before rendering.
copyFileSync('vendor/sumi-web/sumi_bg.wasm', out + '/sumi_bg.wasm');
for (const f of ['Inter-400.ttf', 'Inter-700.ttf', 'OFL.txt']) copyFileSync('vendor/sumi/fonts/' + f, out + '/fonts/' + f);
writeFileSync(out + '/fonts/README.txt', 'Inter 400/700 (TTF). Copyright The Inter Project Authors. SIL Open Font License 1.1, see OFL.txt.\n');
copyFileSync('browser-src/hcf.d.ts', out + '/hcf.d.ts');
for (const f of ['index.html', 'README.md']) if (existsSync('browser-src/' + f)) copyFileSync('browser-src/' + f, out + '/' + f);
copyFileSync('LICENSE', out + '/LICENSE');
copyFileSync('vendor/sumi/LICENSE', out + '/LICENSE-Sumi.txt');

// npm package folder: same files + package.json (kept in git), no playground
const npmFiles = ['hcf.js', 'hcf.js.map', 'hcf.d.ts', 'sumi_bg.wasm', 'LICENSE', 'LICENSE-Sumi.txt'];
rmSync('browser/fonts', { recursive: true, force: true });
for (const f of npmFiles) copyFileSync(out + '/' + f, 'browser/' + f);
cpSync(out + '/fonts', 'browser/fonts', { recursive: true });

// hosted copy served at /lib/hcf/ (committed)
rmSync('public/lib/hcf', { recursive: true, force: true });
cpSync(out, 'public/lib/hcf', { recursive: true });
rmSync('public/lib/hcf/hcf.js.map', { force: true });
rmSync('public/lib/hcf/sizes.json', { force: true });

const sizes = {};
for (const f of ['hcf.js', 'sumi_bg.wasm', 'fonts/Inter-400.ttf', 'fonts/Inter-700.ttf']) {
  const b = readFileSync(out + '/' + f);
  sizes[f] = { raw: b.length, gzip: gzipSync(b, { level: 9 }).length, br: brotliCompressSync(b).length };
}
writeFileSync(out + '/sizes.json', JSON.stringify(sizes, null, 1) + '\n');
console.table(sizes);
