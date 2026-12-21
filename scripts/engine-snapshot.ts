// Renders every example template and gallery template to a PNG with the vendored engine and writes one PNG per item plus hashes.json.
// Run before and after swapping vendor/sumi to see exactly what changed.   npx tsx scripts/engine-snapshot.ts <outDir>
import './examples-env.js';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { EXAMPLE_TEMPLATES } from '../lib/examples/templates.js';
import { GALLERY } from '../lib/gallery.js';
import { renderTemplatePng } from './examples-lib.js';

const out = process.argv[2];
if (!out) throw new Error('usage: engine-snapshot <outDir>');
mkdirSync(out, { recursive: true });
const hashes: Record<string, string> = {};
const items: [string, any][] = [
  ...(EXAMPLE_TEMPLATES as any[]).map((t, i): [string, any] => ['ex-' + String(t.slug ?? t.id ?? t.name ?? i), t]),
  ...Object.entries(GALLERY as Record<string, any>).map(([k, t]): [string, any] => ['gal-' + k, { format: 'png', css: '', ...t }]),
];
for (const [raw, t] of items) {
  const name = raw.replace(/[^a-z0-9-]+/gi, '_');
  try { const png = await renderTemplatePng(t); writeFileSync(`${out}/${name}.png`, png); hashes[name] = createHash('sha1').update(png).digest('hex'); }
  catch (e: any) { hashes[name] = 'ERROR ' + String(e?.message ?? e).slice(0, 100); }
}
writeFileSync(`${out}/hashes.json`, JSON.stringify(hashes, null, 1));
console.log(Object.keys(hashes).length, 'items;', Object.values(hashes).filter((h) => h.startsWith('ERROR')).length, 'errors ->', out);
