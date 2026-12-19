// Publishes the three first-party Foundry workers (hcf/stat-card, hcf/claude-poster, hcf/fetch-card), already approved. Idempotent.
//   npx tsx scripts/seed-foundry.ts --memory          dry run against an in-memory Redis (prints what it would create)
//   npx tsx --env-file=.env scripts/seed-foundry.ts --i-mean-it    writes to the Redis in UPSTASH_REDIS_REST_URL
// Refuses to touch a real Redis without --i-mean-it, because that is whatever the .env points at (usually production).
const memory = process.argv.includes('--memory');
if (memory) { const { FakeRedis } = await import('./fake-redis.js'); (globalThis as any).__HCF_REDIS__ = new FakeRedis(); }
else if (!process.argv.includes('--i-mean-it')) { console.error('Refusing to write to a real Redis without --i-mean-it. Use --memory for a dry run.'); process.exit(2); }
const { seedFoundry } = await import('../lib/foundry-seed.js');
console.log(memory ? 'seeding an in-memory Redis (nothing is saved)' : 'seeding the configured Redis');
await seedFoundry();
if (memory) { const { list } = await import('../lib/foundry.js'); console.log('listed:', (await list({ sort: 'new' })).map((e) => e.handle + '/' + e.name).join(', ')); }
process.exit(0);
