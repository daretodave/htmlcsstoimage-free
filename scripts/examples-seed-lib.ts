// Seeds the first-party example content: 50 approved Foundry workers and 50 approved community templates, all under the handle "hcf".
// Idempotent: workers are keyed by their stable name (publishFirstParty updates in place, likes and forks are kept), templates by their
// content-addressed id plus a slug pointer, so editing a template retires the old id instead of listing both. Needs lib/redis.ts to have a Redis.
import { redis } from '../lib/redis.js';
import { publishFirstParty } from '../lib/foundry.js';
import { saveTemplate } from '../lib/templates.js';
import { decide } from '../lib/community.js';
import { assertSafe } from '../lib/safety.js';
import { EXAMPLE_WORKERS } from '../lib/examples/workers.js';
import { EXAMPLE_TEMPLATES } from '../lib/examples/templates.js';
import { runExample } from './examples-lib.js';

export const HANDLE = 'hcf';
export type SeedReport = { workers: { created: number; updated: number; images: number }; templates: { created: number; updated: number; retired: number } };

export async function seedExamples(o: { log?: (s: string) => void; only?: string[] } = {}): Promise<SeedReport> {
  if (!redis) throw new Error('No Redis: set UPSTASH_REDIS_REST_URL/TOKEN, or run with --memory.');
  const log = o.log ?? (() => {});
  const want = (n: string) => !o.only?.length || o.only.includes(n);
  const rep: SeedReport = { workers: { created: 0, updated: 0, images: 0 }, templates: { created: 0, updated: 0, retired: 0 } };
  await redis.set(`w:handle:${HANDLE}`, 'foundry:first-party', { nx: true }); // keep the handle from being claimed by a GitHub login

  // ---- Foundry workers: the sample image is drawn now (animations as one still frame), with recorded fetch/Claude answers: no credits, no network
  for (const w of EXAMPLE_WORKERS) {
    if (!want(w.name)) continue;
    const r = await runExample(w, { params: w.params, still: 0.3 });
    if (!r.ok) throw new Error(`worker ${w.name} failed to render its sample: ${r.error}`);
    const out = await publishFirstParty({ handle: HANDLE, name: w.name, title: w.title, desc: w.description, tags: w.tags, source: w.source, params: w.params, image: r.body });
    rep.workers[out.fresh ? 'created' : 'updated']++; rep.workers.images++;
    log(`  ${out.fresh ? 'created' : 'updated'} ${HANDLE}/${w.name} (${w.category}, sample ${Math.round(r.body!.length / 1024)} KB)`);
  }

  // ---- community templates
  const base = Date.now();
  for (const [i, t] of EXAMPLE_TEMPLATES.entries()) {
    if (!want(t.slug)) continue;
    assertSafe(t.title, t.description);
    const id = await saveTemplate({ name: t.title, html: t.html, css: t.css, width: t.width, height: t.height, format: t.format, duration: t.duration, fps: t.fps, owner: 'first-party:' + HANDLE });
    const ptr = `seed:tpl:${HANDLE}:${t.slug}`;
    const prev = await redis.get<string>(ptr);
    if (prev && prev !== String(id)) { await decide(String(prev), 'reject'); rep.templates.retired++; log(`  retired old ${t.slug} (${prev})`); }
    await redis.set(ptr, id);
    const existing: any = await redis.hgetall(`sub:${id}`);
    const fields = { title: t.title, desc: t.description, handle: HANDLE, kind: 'account', avatar: '', w: t.width, h: t.height, fmt: t.format };
    if (existing?.status) await redis.hset(`sub:${id}`, fields);
    else await redis.hset(`sub:${id}`, { ...fields, created: base - i * 1000, status: 'pending', likes: 0 }); // earlier in the list = newer
    await decide(id, 'approve'); // approved the way the review link does it: zsets for new, popular and the author page
    const fresh = !existing?.status;
    rep.templates[fresh ? 'created' : 'updated']++;
    log(`  ${fresh ? 'created' : 'updated'} template ${t.slug} -> /t/${id} (${t.format} ${t.width}x${t.height})`);
  }
  return rep;
}
