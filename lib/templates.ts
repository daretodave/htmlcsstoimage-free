import { randomBytes } from 'node:crypto';
import { redis } from './redis.js';
import { GALLERY, fillTemplate, variablesOf, type Template } from './gallery.js';
export { GALLERY, fillTemplate, variablesOf, type Template };

export async function loadTemplate(id: string): Promise<Template | null> {
  if (GALLERY[id]) return { id, ...GALLERY[id] };
  if (!redis || !/^[A-Za-z0-9]{6,16}$/.test(id)) return null;
  const t: any = await redis.hgetall(`tpl:${id}`);
  if (!t?.html) return null;
  return { id, name: t.name || id, html: t.html, css: t.css || '', width: Number(t.width) || 1200, height: Number(t.height) || 630 };
}

export async function saveTemplate(t: { name?: string; html: string; css?: string; width?: number; height?: number }) {
  if (!redis) throw new Error('Saved templates need Redis (UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN). The built-in gallery works without it.');
  if (!t.html || typeof t.html !== 'string') throw new Error('"html" is required');
  if (t.html.length + (t.css ?? '').length > 50_000) throw new Error('Template too large (50 KB max).');
  const id = randomBytes(6).toString('base64url').replace(/[-_]/g, 'x').slice(0, 8);
  await redis.hset(`tpl:${id}`, { name: String(t.name ?? 'Untitled').slice(0, 80), html: t.html, css: t.css ?? '', width: Number(t.width) || 1200, height: Number(t.height) || 630, created: Date.now() });
  return id;
}
