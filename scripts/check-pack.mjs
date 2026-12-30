import { execFileSync, execSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const out = JSON.parse(execSync('npm pack --dry-run --json --ignore-scripts', { encoding: 'utf8' }))[0];
const names = out.files.map((f) => f.path);
for (const need of ['dist/cli.js', 'dist/index.js', 'dist/index.d.ts', 'vendor/sumi/sumi.js', 'vendor/sumi/sumi_bg.wasm', 'vendor/sumi/fonts/Inter-400.ttf', 'vendor/sumi/LICENSE', 'public/index.html', 'public/workers-ide.js', 'public/workers-inputs.js', 'README.md', 'LICENSE']) if (!names.includes(need)) { console.error('missing from package: ' + need); process.exit(1); }
const bad = names.filter((n) => /(^|\/)\.env|node_modules|\.test\./.test(n));
if (bad.length) { console.error('should not ship: ' + bad.join(', ')); process.exit(1); }
console.log(`pack ok: ${names.length} files, ${(out.size / 1024).toFixed(0)} KB packed, ${(out.unpackedSize / 1024).toFixed(0)} KB unpacked`);

// The built CLI: reads stdin, writes a PNG and leaves with exit code 0 (execFileSync throws otherwise).
const dir = mkdtempSync(join(tmpdir(), 'hcf-pack-'));
for (let i = 0; i < 3; i++) {
  execFileSync(process.execPath, ['dist/cli.js', 'convert', '-', '-o', join(dir, 'a.png'), '--width', '300', '--height', '40'], { input: '<label><input type="checkbox" checked> it works</label>', stdio: ['pipe', 'ignore', 'pipe'] });
  if (readFileSync(join(dir, 'a.png')).toString('latin1', 1, 4) !== 'PNG') { console.error('the CLI did not write a PNG'); process.exit(1); }
}
rmSync(dir, { recursive: true, force: true });
console.log('cli ok');
