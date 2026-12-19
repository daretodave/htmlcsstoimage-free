// Seeds the 50 example Foundry workers and 50 example community templates (handle "hcf"), already approved. Idempotent: run it again to update.
//   npx tsx scripts/seed-examples.ts                    in-memory Redis (default, same as --memory): prints what it would do, saves nothing
//   npx tsx --env-file=.env scripts/seed-examples.ts --prod --i-mean-it     writes to the Redis in UPSTASH_REDIS_REST_URL (usually PRODUCTION)
//   --only=name,slug   only those entries
// --prod needs --i-mean-it AND UPSTASH_REDIS_REST_URL in the environment; without both it refuses and touches nothing.
const argv = process.argv.slice(2);
const prod = argv.includes('--prod');
const only = (argv.find((a) => a.startsWith('--only='))?.slice(7) ?? '').split(',').filter(Boolean);
if (prod && argv.includes('--memory')) { console.error('Pick one of --memory and --prod.'); process.exit(2); }
if (prod) {
  if (!argv.includes('--i-mean-it')) { console.error('Refusing to write to a real Redis without --i-mean-it (this is whatever UPSTASH_REDIS_REST_URL points at, usually production).'); process.exit(2); }
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) { console.error('Refusing: UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN are not set. Use: npx tsx --env-file=.env scripts/seed-examples.ts --prod --i-mean-it'); process.exit(2); }
} else {
  // memory mode: never let a stray .env or shell variable point this run at a real database
  for (const k of Object.keys(process.env)) if (/^(UPSTASH_|MAILGUN_)/.test(k)) delete process.env[k];
  const { FakeRedis } = await import('./fake-redis.js'); (globalThis as any).__HCF_REDIS__ = new FakeRedis();
}
const { seedExamples } = await import('./examples-seed-lib.js');
console.log(prod ? `seeding the configured Redis (${new URL(process.env.UPSTASH_REDIS_REST_URL!).host})` : 'seeding an in-memory Redis (nothing is saved)');
const rep = await seedExamples({ log: console.log, only });
console.log(`workers:   ${rep.workers.created} created, ${rep.workers.updated} updated, ${rep.workers.images} sample images`);
console.log(`templates: ${rep.templates.created} created, ${rep.templates.updated} updated, ${rep.templates.retired} retired`);
if (!prod && !only.length) {
  const f = await import('../lib/foundry.js'), c = await import('../lib/community.js');
  console.log(`listed in the Foundry: ${(await f.list({ sort: 'new', limit: 100 })).length}, listed on /templates: ${(await c.list({ sort: 'new', limit: 60 })).length}`);
}
process.exit(0);
