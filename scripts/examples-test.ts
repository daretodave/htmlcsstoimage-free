// The 50 example workers + 50 example templates: every worker compiles, type-checks against Ctx, runs inside the sandbox limits with no input and
// with its sample params (recorded fetch/Claude fixtures, plus failure modes), renders something, passes the SFW check; every template renders;
// animations really animate, loop seamlessly and encode within limits; the seed is idempotent. Runs against an in-memory Redis. `npm test` runs it.
//   npx tsx scripts/examples-test.ts [--only=name,slug,...] [--quick]      (--quick skips the seed round trip)
import './examples-env.js'; // first: in-memory Redis, no real credentials
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { EXAMPLE_WORKERS } from '../lib/examples/workers.js';
import { EXAMPLE_TEMPLATES } from '../lib/examples/templates.js';
import { CTX_DTS, LIMITS } from '../lib/workers/types.js';
import { compileWorker } from '../lib/workers/compile.js';
import { demoExecute, DEMO } from '../lib/workers/demo.js';
import { assertSafe, visibleText } from '../lib/safety.js';
import { cleanTags } from '../lib/foundry.js';
import { NAME_RE } from '../lib/workers/store.js';
import { fillTemplate } from '../lib/gallery.js';
import { runExample, renderTemplateReal, renderTemplatePng, templateRenderOpts, stillFrame, frameInfo, ink, isBlank, diffRatio, type RunResult } from './examples-lib.js';

const args = process.argv.slice(2);
const only = (args.find((a) => a.startsWith('--only='))?.slice(7) ?? '').split(',').filter(Boolean);
const quick = args.includes('--quick');
let pass = 0, failed = 0;
const ok = (name: string, cond: any, detail?: any) => { if (cond) pass++; else { failed++; console.log('  FAIL', name, detail !== undefined ? (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 500) : ''); } };
const section = (s: string) => console.log('\n' + s);
const pick = <T>(xs: T[], name: (x: T) => string) => xs.filter((x) => !only.length || only.includes(name(x)));
const sha = (s: string) => createHash('sha1').update(s).digest('hex');

// CSS/HTML the renderer cannot draw (or that would break the "only Inter, nothing remote" rule). Checked on every markup string a worker or template produces.
const FORBIDDEN: [RegExp, string][] = [
  [/display\s*:\s*(inline-)?grid|grid-template/i, 'grid'], [/float\s*:\s*(left|right)/i, 'float'], [/calc\(/i, 'calc()'], [/::?(before|after|hover|focus|first-line)/i, 'pseudo-element'],
  [/<svg|<canvas|<video|<iframe|<script/i, 'svg/canvas/video/iframe/script'], [/<(ul|ol|li)[\s>]/i, 'list markers'], [/@media|@keyframes|@font-face|@import/i, 'at-rule'], [/\bfilter\s*:|backdrop-filter/i, 'filter'],
  [/conic-gradient/i, 'conic-gradient (not drawn)'], [/var\(--|--[a-z-]+\s*:/i, 'css variables'], [/url\(\s*['"]?https?:|<img[^>]+src=["']?https?:|src=["']https?:/i, 'remote image'],
  [/font-family\s*:(?![^;}"]*\binter\b)/i, 'font other than Inter'], [/javascript:|on(click|load|error)\s*=/i, 'script hooks'], [/emoji|[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u, 'emoji glyph'],
];
const forbidden = (markup: string) => FORBIDDEN.filter(([re]) => re.test(markup)).map(([, n]) => n);

// ------------------------------------------------------------------ type-check the worker sources against the real Ctx declarations (tsc CLI: TypeScript 7 has no JS API)
function typecheck(items: { name: string; source: string }[]): Record<string, string[]> {
  const dir = 'out/typecheck-' + process.pid; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir + '/w', { recursive: true });
  writeFileSync(dir + '/ctx.d.ts', CTX_DTS);
  for (const it of items) writeFileSync(`${dir}/w/${it.name}.ts`, it.source);
  writeFileSync(dir + '/tsconfig.json', JSON.stringify({ compilerOptions: { target: 'ES2022', lib: ['ES2022'], module: 'ESNext', moduleResolution: 'Bundler', strict: true, noEmit: true, skipLibCheck: false, types: [] }, include: ['ctx.d.ts', 'w/*.ts'] }));
  let out = '';
  try { execFileSync(process.execPath, ['node_modules/typescript/lib/tsc.js', '-p', dir], { encoding: 'utf8', stdio: 'pipe' }); } catch (e: any) { out = String(e.stdout ?? '') + String(e.stderr ?? ''); }
  rmSync(dir, { recursive: true, force: true });
  const errs: Record<string, string[]> = {};
  for (const line of out.split('\n')) { const m = line.match(/^(?:w|out[\\/]typecheck-\d+[\\/]w)[\\/](.+?)\.ts\((\d+),(\d+)\): (error .*)$/) ?? line.match(/^(ctx)\.d\.ts\((\d+),(\d+)\): (error .*)$/); if (m) (errs[m[1]] ??= []).push(`${m[2]}:${m[3]} ${m[4]}`); }
  return errs;
}

// ================================================================== workers
const W = pick(EXAMPLE_WORKERS, (w) => w.name);
section(`workers (${W.length})`);
if (!only.length) {
  ok('50 workers', EXAMPLE_WORKERS.length === 50, EXAMPLE_WORKERS.length);
  const cat = (c: string) => EXAMPLE_WORKERS.filter((w) => w.category === c).length;
  ok('mix: >=12 stat, >=8 social, >=6 badge, >=6 dataviz, 8 animated, 5 fetch, 5 claude', cat('stat') >= 12 && cat('social') >= 8 && cat('badge') >= 6 && cat('dataviz') >= 6 && cat('animated') === 8 && cat('fetch') === 5 && cat('claude') === 5, { stat: cat('stat'), social: cat('social'), badge: cat('badge'), dataviz: cat('dataviz'), animated: cat('animated'), fetch: cat('fetch'), claude: cat('claude') });
  ok('names unique', new Set(EXAMPLE_WORKERS.map((w) => w.name)).size === EXAMPLE_WORKERS.length);
  ok('Foundry ids unique (fp-<name> cut to 24 chars)', new Set(EXAMPLE_WORKERS.map((w) => ('fp-' + w.name).slice(0, 24))).size === EXAMPLE_WORKERS.length);
  ok('titles unique', new Set(EXAMPLE_WORKERS.map((w) => w.title.toLowerCase())).size === EXAMPLE_WORKERS.length);
  ok('sources unique', new Set(EXAMPLE_WORKERS.map((w) => sha(w.source))).size === EXAMPLE_WORKERS.length);
}
const tc = typecheck(W.map((w) => ({ name: w.name, source: w.source })));
if (tc.ctx) ok('ctx.d.ts itself compiles', false, tc.ctx);
for (const w of W) {
  const tag = w.name;
  const bytes = Buffer.byteLength(w.source);
  ok(`${tag}: name is a valid worker name (<= 21 chars)`, NAME_RE.test(w.name) && w.name.length <= 21 && w.name.length >= 3, w.name);
  ok(`${tag}: title 3-60 chars`, w.title.length >= 3 && w.title.length <= 60, w.title);
  ok(`${tag}: description 20-200 chars`, w.description.length >= 20 && w.description.length <= 200, w.description.length);
  let tags: string[] = []; try { tags = cleanTags(w.tags); } catch (e: any) { ok(`${tag}: tags valid`, false, e.message); }
  ok(`${tag}: 2-4 tags`, tags.length >= 2 && tags.length <= 4, w.tags);
  ok(`${tag}: source <= 8 KB (the demo limit)`, bytes <= DEMO.sourceBytes, bytes);
  ok(`${tag}: source is String.raw-safe (no backtick, no dollar-brace)`, !w.source.includes('`') && !w.source.includes('${'));
  ok(`${tag}: starts with a comment saying what it is`, /^\/\//.test(w.source));
  ok(`${tag}: typed as Ctx`, /\(ctx: Ctx\): Promise<Result>/.test(w.source));
  ok(`${tag}: type-checks against Ctx`, !tc[tag], tc[tag]);
  ok(`${tag}: params are small`, Object.keys(w.params).length <= 8 && Object.entries(w.params).every(([k, v]) => /^[A-Za-z0-9_.-]{1,40}$/.test(k) && v.length <= 200));
  try { assertSafe(w.title, w.description, w.tags.join(' '), w.source, ...Object.values(w.params), w.fixtures?.claude ?? '', JSON.stringify(w.fixtures?.fetch ?? {})); ok(`${tag}: safe for work (text)`, true); } catch (e: any) { ok(`${tag}: safe for work (text)`, false, e.message); }
  let js = ''; try { js = compileWorker(w.source); ok(`${tag}: compiles`, true); } catch (e: any) { ok(`${tag}: compiles`, false, e.message); continue; }
  const usesFetch = /ctx\.fetch\(/.test(w.source), usesClaude = /ctx\.claude\(/.test(w.source);
  ok(`${tag}: needsFetch matches ctx.fetch usage`, !!w.needsFetch === usesFetch);
  ok(`${tag}: category matches ctx.claude usage`, (w.category === 'claude') === usesClaude);
  ok(`${tag}: category fetch matches`, (w.category === 'fetch') === usesFetch);
  if (usesClaude) { ok(`${tag}: claude worker recommends cache: input`, w.cache === 'input' && /cache.{0,12}input/i.test(w.source.split('\n').slice(0, 6).join('\n'))); ok(`${tag}: has a canned Claude reply`, !!w.fixtures?.claude); }
  if (usesFetch) ok(`${tag}: has fetch fixtures`, !!w.fixtures?.fetch && Object.keys(w.fixtures.fetch).length > 0);

  const checkRun = (label: string, r: RunResult, o: { animated?: boolean } = {}) => {
    ok(`${tag}: ${label}: runs`, r.ok, r.error);
    if (!r.ok) return false;
    ok(`${tag}: ${label}: cpu < 1.5 s (${r.cpuMs} ms)`, r.cpuMs < 1500, r.cpuMs);
    for (const rn of r.renders) {
      const bad = forbidden(rn.opts.html + ' ' + (rn.opts.css ?? '')); ok(`${tag}: ${label}: only supported CSS`, bad.length === 0, bad);
      ok(`${tag}: ${label}: no leftover templating`, o.animated || !/\{\{/.test(rn.opts.html + (rn.opts.css ?? '')));
    }
    return true;
  };
  const cat = w.category === 'animated';
  const modes: [string, Parameters<typeof runExample>[1]][] = [['no input', { params: {} }], ['sample params', { params: w.params }]];
  for (const [label, o] of modes) {
    const r = await runExample(w, { ...o, still: 0.3 });
    if (!checkRun(label, r, { animated: cat })) continue;
    ok(`${tag}: ${label}: not blank`, !isBlank(r.body!), ink(r.body!));
    ok(`${tag}: ${label}: one render`, r.renders.length === 1, r.renders.length);
    if (label === 'sample params') ok(`${tag}: sample image fits the Foundry (<= 500 KB)`, r.body!.length <= 500_000, r.body!.length);
  }
  if (usesFetch) {
    const r = await runExample(w, { params: w.params, still: 0.3 });
    const hosts = new Set(r.fetched.map((u) => new URL(u).hostname));
    ok(`${tag}: fetches only the documented public APIs over https`, r.fetched.length > 0 && r.fetched.every((u) => u.startsWith('https://')) && [...hosts].every((h) => ['api.github.com', 'registry.npmjs.org', 'en.wikipedia.org', 'hacker-news.firebaseio.com', 'api.open-meteo.com'].includes(h)), r.fetched);
    for (const m of ['fail', 'garbage'] as const) {
      const f = await runExample(w, { params: w.params, fetch: m, still: 0.3 });
      ok(`${tag}: fetch ${m} falls back to a nice image`, f.ok && !isBlank(f.body!), f.error);
    }
  }
  if (usesClaude) {
    for (const m of ['fail', 'garbage'] as const) {
      const f = await runExample(w, { params: w.params, claude: m, still: 0.3 });
      ok(`${tag}: claude ${m} falls back to a nice image`, f.ok && !isBlank(f.body!), f.error);
    }
    const one = await runExample(w, { params: w.params, still: 0.3 });
    ok(`${tag}: at most one Claude call`, one.claudeSaid.length <= 1, one.claudeSaid.length);
  }
  if (!cat && !usesFetch && !usesClaude) {
    for (const params of [{}, w.params]) {
      const d = await demoExecute('examples-test', js, params);
      ok(`${tag}: passes through the real anonymous-demo limits`, d.body.ok === true, d.body.error);
    }
  }
  if (!cat) { const r = await runExample(w, { params: w.params }); ok(`${tag}: static: png only`, r.ok && r.renders.every((x) => x.opts.format === 'png') && r.format === 'png', r.renders.map((x) => x.opts.format)); }
  if (cat) {
    // real encode as GIF (what the URL .gif returns), then the same worker as MP4
    const g = await runExample(w, { params: w.params });
    if (checkRun('gif', g, { animated: true })) {
      const rn = g.renders[0], c = rn.opts, fi = frameInfo(c);
      ok(`${tag}: a gif or mp4`, c.format === 'gif' || c.format === 'mp4', c.format);
      ok(`${tag}: small: <= 480 px`, c.width <= 480 && (c.height ?? 480) <= 480, [c.width, c.height]);
      ok(`${tag}: short: <= 2 s, <= 20 fps, <= 60 frames`, fi.seconds <= 2.001 && fi.fps <= 20 && fi.n <= 60, fi);
      ok(`${tag}: gif body is a GIF`, g.body!.subarray(0, 6).toString('latin1').startsWith('GIF8'), g.body!.subarray(0, 6).toString());
      ok(`${tag}: encodes in < 6 s (${rn.ms} ms) and fits the response cap (${Math.round(rn.bytes / 1024)} KB)`, rn.ms < 6000 && rn.bytes < LIMITS.maxResponseBytes, [rn.ms, rn.bytes]);
      ok(`${tag}: gif <= 1.5 MB`, rn.bytes <= 1_500_000, rn.bytes);
      const f0 = await stillFrame(c, 0), f5 = await stillFrame(c, 0.5), f1 = await stillFrame(c, 1);
      ok(`${tag}: frame is not blank`, !isBlank(f0) && !isBlank(f5));
      ok(`${tag}: it animates (frame 0 vs middle differ)`, diffRatio(f0, f5) > 0.002, diffRatio(f0, f5));
      if (!w.noLoopCheck) ok(`${tag}: loops seamlessly (t=1 equals t=0)`, diffRatio(f0, f1) < 0.004, diffRatio(f0, f1));
    }
    const m = await runExampleFormat(w, 'mp4');
    ok(`${tag}: mp4 variant renders (ftyp box)`, m.ok && m.body!.subarray(4, 8).toString('latin1') === 'ftyp', m.error);
  }
}

// ================================================================== templates
const T = pick(EXAMPLE_TEMPLATES, (t) => t.slug);
section(`templates (${T.length})`);
if (!only.length) {
  ok('50 templates', EXAMPLE_TEMPLATES.length === 50, EXAMPLE_TEMPLATES.length);
  const cat = (c: string) => EXAMPLE_TEMPLATES.filter((t) => t.category === c).length;
  ok('mix: 10 og, 8 social, 6 document, 6 banner, 4 badge, 6 data, 6 animated, 4 misc', cat('og') === 10 && cat('social') === 8 && cat('document') === 6 && cat('banner') === 6 && cat('badge') === 4 && cat('data') === 6 && cat('animated') === 6 && cat('misc') === 4, { og: cat('og'), social: cat('social'), document: cat('document'), banner: cat('banner'), badge: cat('badge'), data: cat('data'), animated: cat('animated'), misc: cat('misc') });
  ok('slugs unique', new Set(EXAMPLE_TEMPLATES.map((t) => t.slug)).size === EXAMPLE_TEMPLATES.length);
  ok('titles unique', new Set(EXAMPLE_TEMPLATES.map((t) => t.title.toLowerCase())).size === EXAMPLE_TEMPLATES.length);
  ok('designs unique (html+css)', new Set(EXAMPLE_TEMPLATES.map((t) => sha(t.html + t.css))).size === EXAMPLE_TEMPLATES.length);
  ok('animated: 3 gif + 3 mp4', EXAMPLE_TEMPLATES.filter((t) => t.format === 'gif').length === 3 && EXAMPLE_TEMPLATES.filter((t) => t.format === 'mp4').length === 3);
}
for (const t of T) {
  const tag = t.slug;
  ok(`${tag}: slug is tidy`, /^[a-z0-9-]{3,40}$/.test(t.slug), t.slug);
  ok(`${tag}: title 3-60 chars`, t.title.length >= 3 && t.title.length <= 60, t.title);
  ok(`${tag}: description 20-220 chars`, t.description.length >= 20 && t.description.length <= 220, t.description.length);
  ok(`${tag}: html + css <= 50 KB`, t.html.length + t.css.length <= 50_000, t.html.length + t.css.length);
  ok(`${tag}: size 16-4000`, t.width >= 16 && t.width <= 4000 && t.height >= 16 && t.height <= 4000, [t.width, t.height]);
  const o = templateRenderOpts(t);
  try { assertSafe(t.title, t.description, visibleText(o.html), ...[...(t.html + t.css).matchAll(/\{\{\s*[A-Za-z_][\w-]*\s*\|([^}]*)\}\}/g)].map((m) => m[1])); ok(`${tag}: safe for work`, true); } catch (e: any) { ok(`${tag}: safe for work`, false, e.message); }
  const bad = forbidden(t.html + ' ' + t.css); ok(`${tag}: only supported CSS, only Inter, nothing remote`, bad.length === 0, bad);
  ok(`${tag}: has editable {{variables}}`, /\{\{\s*[A-Za-z_][\w-]*\s*\|/.test(t.html), 'no {{name|default}} in html');
  const png = await renderTemplatePng(t, 0.3);
  ok(`${tag}: renders`, png.readUInt32BE(16) === t.width && png.readUInt32BE(20) === t.height, [png.readUInt32BE(16), png.readUInt32BE(20)]);
  ok(`${tag}: not blank`, !isBlank(png), ink(png));
  ok(`${tag}: no unfilled variables left`, !/\{\{\s*[A-Za-z_][\w-]*\s*(\|[^}]*)?\}\}/.test(o.html.replace(/\{\{\s*(t|i|n|s)\s*\}\}/g, '')));
  if (t.format === 'png') { ok(`${tag}: png template has no animation`, !/\{\{\s*[^}]*\bt\b/.test(t.html + t.css)); continue; }
  const c = { ...o };
  const fi = frameInfo(c);
  ok(`${tag}: small: <= 640 px, <= 3 s, <= 20 fps`, t.width <= 640 && t.height <= 640 && fi.seconds <= 3.001 && fi.fps <= 20, { w: t.width, h: t.height, fi });
  const real = await renderTemplateReal(t);
  ok(`${tag}: encodes in < 10 s (${real.ms} ms) under the response cap (${Math.round(real.body.length / 1024)} KB)`, real.ms < 10_000 && real.body.length < LIMITS.maxResponseBytes, [real.ms, real.body.length]);
  ok(`${tag}: right container`, t.format === 'gif' ? real.body.subarray(0, 4).toString('latin1') === 'GIF8' : real.body.subarray(4, 8).toString('latin1') === 'ftyp');
  const f0 = await stillFrame(c, 0), f5 = await stillFrame(c, 0.5), f1 = await stillFrame(c, 1);
  ok(`${tag}: it animates`, diffRatio(f0, f5) > 0.002, diffRatio(f0, f5));
  if (!t.noLoopCheck) ok(`${tag}: loops seamlessly (t=1 equals t=0)`, diffRatio(f0, f1) < 0.004, diffRatio(f0, f1));
}

// ================================================================== the seed (memory only)
if (!quick && !only.length) {
  section('seed (in-memory Redis)');
  const { seedExamples } = await import('./examples-seed-lib.js');
  const foundry = await import('../lib/foundry.js'), community = await import('../lib/community.js');
  const a = await seedExamples();
  ok('first run creates 50 workers and 50 templates', a.workers.created === 50 && a.templates.created === 50 && a.workers.images === 50, a);
  const b = await seedExamples();
  ok('second run updates, creates nothing', b.workers.created === 0 && b.workers.updated === 50 && b.templates.created === 0 && b.templates.updated === 50 && b.templates.retired === 0, b);
  const fl = await foundry.list({ sort: 'new', limit: 100 }), cl = await community.list({ sort: 'new', limit: 60 });
  ok('Foundry lists exactly 50 approved first-party entries, with sample images', fl.length === 50 && fl.every((e) => e.handle === 'hcf' && e.kind === 'first-party' && e.status === 'approved' && e.img), { n: fl.length });
  ok('/templates lists exactly 50 approved entries by hcf', cl.length === 50 && cl.every((s) => s.handle === 'hcf' && s.status === 'approved'), { n: cl.length });
  ok('Foundry flags: fetch workers marked, claude workers marked', fl.filter((e) => e.fetches).length === 5 && fl.filter((e) => e.claude).length === 5, [fl.filter((e) => e.fetches).length, fl.filter((e) => e.claude).length]);
  const first = fl[0]; const img = await foundry.getImage(first.id); ok('a sample image is a PNG', !!img && img.subarray(1, 4).toString() === 'PNG');
  const { redis } = await import('../lib/redis.js');
  ok('the handle hcf is reserved', (await redis!.get('w:handle:hcf')) === 'foundry:first-party');
  // editing a template retires its old id instead of listing both
  const t0 = EXAMPLE_TEMPLATES[0], keep = t0.html;
  t0.html = keep + '<!-- edited -->';
  const c = await seedExamples({ only: [t0.slug] }); t0.html = keep;
  ok('an edited template replaces its old entry', c.templates.created === 1 && c.templates.retired === 1, c);
  ok('still exactly 50 templates listed', (await community.list({ sort: 'new', limit: 60 })).length === 50);
  // likes survive a re-seed
  const w0 = fl[0]; await foundry.like(w0.id, 'v:testvisitor1'); await seedExamples({ only: [w0.name] });
  ok('likes survive a re-seed', (await foundry.getById(w0.id))!.likes === 1);
}

async function runExampleFormat(w: (typeof EXAMPLE_WORKERS)[number], format: 'mp4') {
  // same worker asked for .mp4: reuse the runner but with ctx.format = mp4
  const { runExampleAs } = await import('./examples-lib.js');
  return runExampleAs(w, format);
}

console.log(`\n${pass} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
