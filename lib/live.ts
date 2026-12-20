// The shared hero card: one public HTML + CSS card that every visitor on the home page edits together, live.
// State lives in Redis (current card, the last 40 edits, and who is here right now). Everything a visitor can type is
// text-only on purpose: no images, links, fonts or SVG, so a render can never fetch anything from anywhere, and the same
// safe-for-work filter the gallery uses runs on every edit. A restore button on every history entry makes vandalism a
// one-click fix for the next visitor.
import { createHash } from 'node:crypto';
import { redis } from './redis.js';
import { isSafeText, SAFE_MESSAGE } from './safety.js';

export const MAX_FIELD = 2000;
export const HISTORY = 40;
const HERE_WINDOW_MS = 30_000;

export const DEFAULT_CARD = {
  html: '<div class="card"><div class="tag">LIVE · EVERYONE EDITS THIS</div><h1>Hello, internet.</h1><p>Change a word. Change a colour. Everyone on this page sees it.</p></div>',
  css: '.card{height:100%;padding:34px;background:linear-gradient(135deg,#7c3aed,#ff7a59);color:#fff;justify-content:center}\n.tag{font-size:13px;font-weight:700;letter-spacing:.2em;opacity:.85}\nh1{font-size:58px;line-height:1;margin:12px 0 10px;letter-spacing:-2px}\np{font-size:21px;margin:0;opacity:.92;max-width:460px}',
};

export type Card = { v: number; html: string; css: string; by: string; at: number; what: string };
export type FeedItem = { v: number; by: string; at: number; what: string };

const ADJ = ['Quiet', 'Brave', 'Sunny', 'Curious', 'Sleepy', 'Swift', 'Gentle', 'Lucky', 'Mellow', 'Bold', 'Cosmic', 'Cozy', 'Witty', 'Calm', 'Jolly', 'Clever'];
const ANI = ['Otter', 'Falcon', 'Panda', 'Fox', 'Heron', 'Lynx', 'Koala', 'Gecko', 'Badger', 'Whale', 'Robin', 'Moose', 'Newt', 'Ibis', 'Yak', 'Wren'];

export const validId = (id: unknown): id is string => typeof id === 'string' && /^[a-z0-9]{8,24}$/.test(id);

/** A friendly anonymous name that is always the same for one visitor id. */
export function nameFor(id: string): string {
  const h = createHash('sha256').update('live:' + id).digest();
  return `${ADJ[h[0] % ADJ.length]} ${ANI[h[1] % ANI.length]}`;
}

/** Throws a user-facing message when the card is not acceptable. */
export function validate(html: unknown, css: unknown): { html: string; css: string } {
  if (typeof html !== 'string' || typeof css !== 'string') throw new Error('Send the card as html and css text.');
  if (!html.trim()) throw new Error('The card needs some HTML.');
  if (html.length > MAX_FIELD || css.length > MAX_FIELD) throw new Error(`Keep each part under ${MAX_FIELD} characters.`);
  const all = html + '\n' + css;
  if (/<\s*(script|iframe|object|embed|link|meta|base|img|image|video|audio|source|svg|form|input|style\b[^>]*\bsrc)/i.test(html)) throw new Error('This card is text and CSS only: no images, scripts, SVG or embeds.');
  if (/url\s*\(|@import|@font-face|\bsrc\s*=|\bhref\s*=|https?:|\/\/|data:|javascript:|expression\s*\(/i.test(all)) throw new Error('No links, images or url() here: text and CSS only.');
  // Hex colours like #a55 would read as words once digits are mapped to letters, so they are not part of the text check.
  if (!isSafeText(all.replace(/#[0-9a-fA-F]{3,8}\b/g, ''))) throw new Error(SAFE_MESSAGE);
  return { html, css };
}

const now = () => Date.now();
const asCard = (c: any): Card => ({ v: 0, html: DEFAULT_CARD.html, css: DEFAULT_CARD.css, by: 'The hcf team', at: 0, what: 'the starting card', ...(c ?? {}) });

export async function getState(): Promise<{ card: Card; here: number; feed: FeedItem[]; now: number }> {
  if (!redis) throw new Error('off');
  const t = now();
  const [cur, here, hist] = await Promise.all([
    redis.get<Card>('live:card'),
    redis.zcount('live:here', t - HERE_WINDOW_MS, '+inf'),
    redis.lrange<Card>('live:hist', 0, 7),
  ]);
  return {
    card: asCard(cur),
    here: Number(here ?? 0),
    feed: (hist ?? []).map((h) => ({ v: h.v, by: h.by, at: h.at, what: h.what })),
    now: t,
  };
}

/** Marks a visitor as present and returns how many are here (everyone seen in the last 30 s). */
export async function ping(id: string): Promise<{ here: number; you: string }> {
  if (!redis) throw new Error('off');
  const t = now();
  await redis.zadd('live:here', { score: t, member: id });
  await redis.zremrangebyscore('live:here', 0, t - HERE_WINDOW_MS * 4);
  const here = await redis.zcount('live:here', t - HERE_WINDOW_MS, '+inf');
  return { here: Number(here ?? 1), you: nameFor(id) };
}

export class LiveError extends Error { constructor(public status: number, msg: string) { super(msg); } }

async function throttle(ipHash: string) {
  if (!redis) return;
  // one edit every 3 s, at most 24 in 10 minutes, per network address
  const gap = await redis.set(`live:gap:${ipHash}`, 1, { nx: true, ex: 3 });
  if (!gap) throw new LiveError(429, 'Easy there: one edit every few seconds.');
  const bucket = Math.floor(now() / 600_000);
  const n = await redis.incr(`live:rl:${ipHash}:${bucket}`);
  if (n === 1) await redis.expire(`live:rl:${ipHash}:${bucket}`, 700);
  if (n > 24) throw new LiveError(429, 'That is a lot of edits. Take a breather and try again in a few minutes.');
}

/** Replaces the card (or restores an earlier version). The newest edit always wins; `conflict` tells the editor someone beat them to it. */
export async function edit(ip: string, id: string, input: { html?: unknown; css?: unknown; base?: unknown; restore?: unknown }) {
  if (!redis) throw new Error('off');
  let html: string, css: string, what: string;
  if (input.restore !== undefined && input.restore !== null) {
    const v = Number(input.restore);
    if (!Number.isInteger(v) || v < 0) throw new LiveError(400, 'Unknown version.');
    if (v === 0) { html = DEFAULT_CARD.html; css = DEFAULT_CARD.css; what = 'reset the card'; }
    else {
      const all = (await redis.lrange<Card>('live:hist', 0, HISTORY - 1)) ?? [];
      const hit = all.find((h) => h.v === v);
      if (!hit) throw new LiveError(404, 'That version has scrolled out of history.');
      ({ html, css } = validate(hit.html, hit.css));
      what = `restored version ${v}`;
    }
  } else {
    try { ({ html, css } = validate(input.html, input.css)); } catch (e: any) { throw new LiveError(422, e.message); }
    what = '';
  }
  await throttle(createHash('sha256').update(ip).digest('hex').slice(0, 24));
  const prev = asCard(await redis.get<Card>('live:card'));
  if (!what) {
    const h = html !== prev.html, c = css !== prev.css;
    if (!h && !c) throw new LiveError(409, 'Nothing changed.');
    what = h && c ? 'edited the HTML and CSS' : h ? 'edited the HTML' : 'edited the CSS';
  }
  const v = await redis.incr('live:v');
  const next: Card = { v, html, css, by: nameFor(id), at: now(), what };
  await Promise.all([redis.set('live:card', next), redis.lpush('live:hist', next)]);
  await redis.ltrim('live:hist', 0, HISTORY - 1);
  const base = input.base === undefined ? undefined : Number(input.base);
  return { card: next, conflict: base !== undefined && base !== prev.v };
}
