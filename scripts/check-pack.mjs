import { execSync } from 'node:child_process';
const out = JSON.parse(execSync('npm pack --dry-run --json --ignore-scripts', { encoding: 'utf8' }))[0];
const names = out.files.map((f) => f.path);
for (const need of ['dist/cli.js', 'dist/index.js', 'dist/index.d.ts', 'vendor/sumi/sumi.js', 'vendor/sumi/sumi_bg.wasm', 'vendor/sumi/fonts/Inter-400.ttf', 'vendor/sumi/LICENSE', 'public/index.html', 'public/workers-ide.js', 'public/workers-inputs.js', 'README.md', 'LICENSE']) if (!names.includes(need)) { console.error('missing from package: ' + need); process.exit(1); }
const bad = names.filter((n) => /(^|\/)\.env|node_modules|\.test\./.test(n));
if (bad.length) { console.error('should not ship: ' + bad.join(', ')); process.exit(1); }
console.log(`pack ok: ${names.length} files, ${(out.size / 1024).toFixed(0)} KB packed, ${(out.unpackedSize / 1024).toFixed(0)} KB unpacked`);
