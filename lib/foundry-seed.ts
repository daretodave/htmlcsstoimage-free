// First-party Foundry entries ("Stat card", "Claude poster", "Fetch JSON to card"), already approved. Idempotent: running it again updates them in place
// (likes and forks are kept). Sample images are drawn once here with canned Claude/fetch answers, so seeding spends no credits and needs no network.
import { renderImage } from './render.js';
import { runSandbox } from './workers/sandbox.js';
import { compileWorker } from './workers/compile.js';
import { cleanRender } from './workers/run.js';
import { SAMPLES } from './workers/samples.js';
import { publishFirstParty } from './foundry.js';

const CANNED_CLAUDE = 'HEADLINE: BAKER OF FIRE\nTAGLINE: Fresh dragon bread, hot every dawn\nCOLOR1: #1a0b2e\nCOLOR2: #ff7a59\nCOLOR3: #7c3aed';
const CANNED_FETCH = { total: 1284093, ms: 5421889 };

export async function seedFoundry(log: (s: string) => void = console.log) {
  const out: { name: string; id: string; fresh: boolean; image: boolean }[] = [];
  for (const s of SAMPLES) {
    let image: Buffer | undefined;
    const res = await runSandbox({
      js: compileWorker(s.source), params: s.params, format: 'png', worker: { name: s.id, version: 1, owner: 'hcf' }, secret: () => undefined, redact: (x) => x,
      ops: {
        render: async (a) => { const c = cleanRender(a); const { body, type } = await renderImage(c); const buf = Buffer.from(body); return { body: buf, type, format: 'png', width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) }; },
        claude: async () => CANNED_CLAUDE,
        fetch: async () => ({ status: 200, headers: { 'content-type': 'application/json' }, body: JSON.stringify(CANNED_FETCH) }),
        cacheGet: async () => null, cacheSet: async () => null,
      },
    });
    if (res.ok) image = res.render!.body; else log(`  sample image for ${s.id} failed: ${res.error?.message}`);
    const r = await publishFirstParty({ handle: 'hcf', name: s.id, title: s.title, desc: s.blurb, tags: s.tags, source: s.source, params: s.params, image });
    out.push({ name: s.id, ...r, image: !!image });
    log(`  ${r.fresh ? 'created' : 'updated'} hcf/${s.id}${image ? ` (sample ${Math.round(image.length / 1024)} KB)` : ' (no sample image)'}`);
  }
  return out;
}
