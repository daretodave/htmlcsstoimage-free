import { Redis } from '@upstash/redis';

// Reads UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN from the environment.
// Returns null when unconfigured so the API keeps working (open, unmetered) without a database.
// (globalThis.__HCF_REDIS__ is a test seam: scripts/workers-test.ts installs an in-memory fake before importing anything.)
export const redis: Redis | null = (globalThis as any).__HCF_REDIS__ ??
  (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN ? Redis.fromEnv() : null);
