import { transform } from 'sucrase';
import { LIMITS } from './types.js';

export class CompileError extends Error {
  constructor(message: string, public line?: number, public column?: number) { super(message); this.name = 'CompileError'; }
}

/** TypeScript -> JavaScript (types erased, `export default` turned into exports.default). Line numbers are preserved. */
export function compileWorker(source: string): string {
  if (typeof source !== 'string' || !source.trim()) throw new CompileError('The worker is empty. It must export a default function.');
  if (Buffer.byteLength(source) > LIMITS.sourceBytes) throw new CompileError(`The worker is too large (${Math.round(Buffer.byteLength(source) / 1024)} KB, limit ${LIMITS.sourceBytes / 1024} KB).`);
  const lines = source.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*import\s+(?!type\b)[\w{*'"]/.test(lines[i])) throw new CompileError('import statements are not available in workers (and there is no require). Everything you need is on the ctx object (ctx.render, ctx.fetch, ctx.claude, ...).', i + 1, 1);
  }
  let js: string;
  try { js = transform(source, { transforms: ['typescript', 'imports'], disableESTransforms: true, filePath: 'worker.ts' }).code; }
  catch (e: any) {
    const m = String(e?.message ?? e).match(/^(.*?)\s*\((\d+):(\d+)\)\s*$/s);
    const msg = (m ? m[1] : String(e?.message ?? e)).replace(/^.*?:\s*(?=Unexpected|Missing|Expected|Unterminated)/, '');
    throw new CompileError(msg, m ? Number(m[2]) : e?.loc?.line, m ? Number(m[3]) : e?.loc?.column);
  }
  if (!/\bexports\.\s*default\b|module\.exports\b/.test(js)) throw new CompileError('A worker must export a default function: export default async function (ctx: Ctx) { ... }', 1, 1);
  return js;
}
