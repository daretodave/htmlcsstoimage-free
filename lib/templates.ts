import { createHash } from 'node:crypto';
import { redis } from './redis.js';
import { assertSafe, visibleText } from './safety.js';
import { GALLERY, fillTemplate, variablesOf, type Template } from './gallery.js';
export { GALLERY, fillTemplate, variablesOf, type Template };

export async function loadTemplate(id: string): Promise<Template | null> {
  if (GALLERY[id]) return { id, ...GALLERY[id] };
  if (!redis || !/^[A-Za-z0-9]{6,16}$/.test(id)) return null;
  const t: any = await redis.hgetall(`tpl:${id}`);
  if (!t?.html) return null;
  return { id, name: t.name || id, html: t.html, css: t.css || '', width: Number(t.width) || 1200, height: Number(t.height) || 630, format: t.format || undefined, duration: Number(t.duration) || undefined, fps: Number(t.fps) || undefined };
}

export async function saveTemplate(t: { name?: string; html: string; css?: string; width?: number; height?: number; format?: string; duration?: number; fps?: number; owner?: string }) {
  if (!redis) throw new Error('Saved templates need Redis (UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN). The built-in gallery works without it.');
  if (!t.html || typeof t.html !== 'string') throw new Error('"html" is required');
  if (t.html.length + (t.css ?? '').length > 50_000) throw new Error('Template too large (50 KB max).');
  assertSafe(String(t.name ?? ''), visibleText(t.html));
  const format = ['png', 'svg', 'gif', 'mp4', 'webm'].includes(String(t.format)) ? String(t.format) : '';
  const width = Number(t.width) || 1200, height = Number(t.height) || 630;
  const duration = Math.min(6, Math.max(0, Number(t.duration) || 0)), fps = Math.min(30, Math.max(0, Math.round(Number(t.fps) || 0)));
  // content-addressed id: saving the same design twice returns the same short URL
  const id = createHash('sha256').update(JSON.stringify([t.html, t.css ?? '', width, height, format, duration, fps])).digest('base64url').replace(/[-_]/g, 'x').slice(0, 8);
  if (!(await redis.exists(`tpl:${id}`))) await redis.hset(`tpl:${id}`, { name: String(t.name ?? 'Untitled').slice(0, 80), html: t.html, css: t.css ?? '', width, height, format, duration, fps, owner: t.owner ?? '', created: Date.now() });
  return id;
}
