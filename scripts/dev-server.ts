// Local server on an IN-MEMORY Redis (never your real database), seeded with the Foundry samples, mail in dry-run mode.
//   npx tsx scripts/dev-server.ts [port]          ANTHROPIC_API_KEY is read from .env if present (real Claude calls), nothing else is
import { FakeRedis } from './fake-redis.js';
try { process.loadEnvFile('.env'); } catch {}
for (const k of Object.keys(process.env)) if (/^(UPSTASH_|MAILGUN_)/.test(k)) delete process.env[k];
(globalThis as any).__HCF_REDIS__ = new FakeRedis();
process.env.REVIEW_EMAIL_DRY = '1';
const port = Number(process.argv[2] ?? 3014);
process.env.PUBLIC_ORIGIN = `http://127.0.0.1:${port}`;
const { seedFoundry } = await import('../lib/foundry-seed.js');
await seedFoundry();
const { startServer } = await import('../cli/serve.js');
await startServer({ port, host: '127.0.0.1' });
