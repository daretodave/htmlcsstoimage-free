// Imported FIRST by examples-test.ts: installs the in-memory Redis before any lib module reads it (static imports are hoisted), and removes real credentials.
import { FakeRedis } from './fake-redis.js';
(globalThis as any).__HCF_REDIS__ = new FakeRedis();
for (const k of Object.keys(process.env)) if (/^(UPSTASH_|MAILGUN_|ANTHROPIC_)/.test(k)) delete process.env[k];
process.env.SESSION_SECRET = 'unit-test-session-secret-0123456789';
process.env.PUBLIC_ORIGIN = 'https://hcf.test';
