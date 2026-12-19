import { createHmac, timingSafeEqual } from 'node:crypto';
import { redis } from './redis.js';
import { saveTemplate } from './templates.js';
import { assertSafe, visibleText } from './safety.js';
import { sendMail } from './mail.js';
import { origin } from './session.js';
import type { Person } from './people.js';

export type Sub = { id: string; title: string; desc: string; handle: string; kind: string; avatar: string; w: number; h: number; fmt: string; created: number; status: 'pending' | 'approved' | 'rejected'; likes: number };

const R = () => { if (!redis) throw new Error('Community templates need Redis on this deployment.'); return redis; };
const secret = () => process.env.SESSION_SECRET || 'dev-only';
const REVIEWER = () => process.env.REVIEW_EMAIL || 'me@dave.blue';

export const reviewSig = (id: string) => createHmac('sha256', secret()).update('review:' + id).digest('base64url').slice(0, 32);
export function checkReviewSig(id: string, sig: string) { const a = Buffer.from(reviewSig(id)), b = Buffer.from(String(sig ?? '')); return a.length === b.length && timingSafeEqual(a, b); }

const asSub = (id: string, h: any): Sub => ({ id, title: h.title, desc: h.desc || '', handle: h.handle, kind: h.kind, avatar: h.avatar || '', w: Number(h.w), h: Number(h.h), fmt: h.fmt || 'png', created: Number(h.created), status: h.status, likes: Number(h.likes || 0) });

/** Save the design as a template and put it in the review queue. */
export async function submit(person: Person, b: any) {
  const r = R();
  const title = String(b.title ?? '').trim(), desc = String(b.description ?? '').trim();
  if (title.length < 3 || title.length > 60) throw new Error('Give it a title of 3 to 60 characters.');
  if (desc.length > 220) throw new Error('Keep the description under 220 characters.');
  if (!String(b.html ?? '').includes("class='s'") && !String(b.html ?? '').includes('class="s"') && String(b.html ?? '').length < 10) throw new Error('Nothing to submit yet.');
  assertSafe(title, desc, visibleText(String(b.html ?? '')));
  const fmt = ['png', 'gif', 'mp4', 'webm'].includes(b.format) ? b.format : 'png';
  const id = await saveTemplate({ name: title, html: b.html, css: b.css, width: b.width, height: b.height, format: fmt, duration: b.duration, fps: b.fps, owner: person.owner });
  const existing: any = await r.hgetall(`sub:${id}`);
  if (existing?.status) return { id, status: existing.status as string, duplicate: true };
  const created = Date.now();
  await r.hset(`sub:${id}`, { title, desc, handle: person.handle, kind: person.kind, avatar: person.avatar ?? '', w: Number(b.width) || 1200, h: Number(b.height) || 630, fmt, created, status: 'pending', likes: 0 });
  await r.zadd('sub:pending', { score: created, member: id });
  const base = origin(), sig = reviewSig(id);
  const prev = `${base}/t/${id}?format=${fmt === 'png' ? 'png' : 'gif'}${fmt === 'png' ? '' : '&frameCount=10&fps=10'}`;
  await sendMail({
    to: REVIEWER(), subject: `Template to review: ${title} (@${person.handle})`,
    text: `New community template.\n\nTitle: ${title}\nBy: @${person.handle} (${person.kind})\nDescription: ${desc || '-'}\nFormat: ${fmt}, ${b.width}x${b.height}\n\nPreview: ${prev}\n\nReview (approve or reject): ${base}/api/community?action=review&id=${id}&sig=${sig}\n`,
    html: `<p><b>${title.replace(/</g, '&lt;')}</b> by <b>@${person.handle}</b> (${person.kind})</p><p>${desc.replace(/</g, '&lt;') || '<i>no description</i>'}</p><p><img src="${prev}" width="480" style="border-radius:8px"></p><p><a href="${base}/api/community?action=review&id=${id}&sig=${sig}" style="background:#7c3aed;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Review (approve / reject)</a></p>`,
  });
  return { id, status: 'pending', duplicate: false };
}

export async function decide(id: string, decision: 'approve' | 'reject') {
  const r = R();
  const h: any = await r.hgetall(`sub:${id}`);
  if (!h?.status) throw new Error('Unknown submission.');
  if (decision === 'approve') {
    await r.hset(`sub:${id}`, { status: 'approved', reviewed: Date.now() });
    await r.zrem('sub:pending', id);
    await r.zadd('sub:approved', { score: Number(h.created), member: id });
    await r.zadd('sub:pop', { score: Number(h.likes || 0), member: id });
    await r.zadd(`subuser:${h.handle}`, { score: Number(h.created), member: id });
  } else {
    await r.hset(`sub:${id}`, { status: 'rejected', reviewed: Date.now() });
    await r.zrem('sub:pending', id); await r.zrem('sub:approved', id); await r.zrem('sub:pop', id); await r.zrem(`subuser:${h.handle}`, id);
  }
  return { id, status: decision === 'approve' ? 'approved' : 'rejected', title: h.title };
}

export async function getSub(id: string): Promise<Sub | null> { const h: any = await R().hgetall(`sub:${id}`); return h?.status ? asSub(id, h) : null; }

/** Approved templates, newest or most liked; optionally one person's. */
export async function list(o: { sort?: string; handle?: string; limit?: number; q?: string } = {}) {
  const r = R(), limit = Math.min(60, Math.max(1, o.limit ?? 36));
  const key = o.handle ? `subuser:${o.handle}` : o.sort === 'new' ? 'sub:approved' : 'sub:pop';
  const ids = ((await r.zrange(key, 0, 199, { rev: true })) as string[]) ?? [];
  if (!ids.length) return [];
  const p = r.pipeline(); ids.forEach((id) => p.hgetall(`sub:${id}`));
  const rows = ((await p.exec()) as any[]).map((h, i) => (h?.status === 'approved' ? asSub(ids[i], h) : null)).filter(Boolean) as Sub[];
  const q = (o.q ?? '').toLowerCase().trim();
  return (q ? rows.filter((s) => (s.title + ' ' + s.desc + ' ' + s.handle).toLowerCase().includes(q)) : rows).slice(0, limit);
}

/** Thumbs up: one per visitor id, toggles. */
export async function like(id: string, vid: string) {
  const r = R();
  if (!/^[A-Za-z0-9-]{8,64}$/.test(vid)) throw new Error('Bad visitor id.');
  const h: any = await r.hgetall(`sub:${id}`);
  if (h?.status !== 'approved') throw new Error('Only approved templates can be liked.');
  const had = (await r.sismember(`sublikes:${id}`, vid)) === 1;
  if (had) await r.srem(`sublikes:${id}`, vid); else await r.sadd(`sublikes:${id}`, vid);
  const likes = Number(await r.scard(`sublikes:${id}`));
  await r.hset(`sub:${id}`, { likes }); await r.zadd('sub:pop', { score: likes, member: id });
  return { liked: !had, likes };
}
