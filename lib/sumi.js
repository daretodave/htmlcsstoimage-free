// Loads the Sumi rendering engine (WebAssembly) once per process and hands out the shared instance.
// The wasm and fonts are read from disk: vendor/sumi next to this module's parent (works from source, from the esbuild
// bundles in dist/, and on Vercel via includeFiles), with <cwd>/vendor/sumi as the last resort.
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Sumi from '../vendor/sumi/sumi.js';

const DIR = [fileURLToPath(new URL('../vendor/sumi/', import.meta.url)), join(process.cwd(), 'vendor', 'sumi')].find((d) => existsSync(join(d, 'sumi_bg.wasm'))) ?? join(process.cwd(), 'vendor', 'sumi');

let ready;
/** Resolves to the initialised Sumi API (wasm compiled and Inter 400/700 registered). Cached; a failed load can be retried. */
export function engine() {
  return (ready ??= (async () => {
    const wasm = await WebAssembly.compile(readFileSync(join(DIR, 'sumi_bg.wasm')));
    await Sumi.init({
      wasmBytes: wasm,
      fonts: [
        { name: 'Inter', bytes: readFileSync(join(DIR, 'fonts', 'Inter-400.ttf')), weight: 400 },
        { name: 'Inter', bytes: readFileSync(join(DIR, 'fonts', 'Inter-700.ttf')), weight: 700 },
      ],
      eager: true,
    });
    return Sumi;
  })().catch((e) => { ready = undefined; throw e; }));
}
