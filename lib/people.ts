import { readSession } from './session.js';
import { redis } from './redis.js';
import { hash, extractKey } from './limits.js';

/** Who is acting: a signed-in account (GitHub login becomes the public handle) or just a free token (anon-xxxxxx). */
export type Person = { handle: string; kind: 'github' | 'account' | 'anon'; avatar?: string; owner: string };

export const HANDLE_RE = /^[a-z0-9][a-z0-9-]{0,38}$/;

export async function personOf(req: any): Promise<Person | null> {
  const s: any = readSession(req);
  if (s) {
    const login = String(s.login ?? '').toLowerCase();
    if (HANDLE_RE.test(login)) return { handle: login, kind: 'github', avatar: `https://github.com/${login}.png?size=96`, owner: 'acct:' + s.sub };
    return { handle: 'user-' + String(s.sub).slice(0, 6), kind: 'account', avatar: s.avatar, owner: 'acct:' + s.sub };
  }
  const key = extractKey(req);
  if (key && redis && (await redis.exists('key:' + hash(key)))) return { handle: 'anon-' + hash(key).slice(0, 6), kind: 'anon', owner: 'key:' + hash(key) };
  return null;
}
