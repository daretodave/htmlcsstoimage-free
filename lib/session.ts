import { createHmac, timingSafeEqual } from 'node:crypto';

export type Session = { sub: string; email: string; name?: string; avatar?: string; provider: string; login?: string; exp: number };
const secret = () => { const s = process.env.SESSION_SECRET; if (!s || s.length < 16) throw new Error('SESSION_SECRET is not configured'); return s; };
const mac = (p: string) => createHmac('sha256', secret()).update(p).digest('base64url');

export function signSession(s: Omit<Session, 'exp'>, days = 30): string {
  const p = Buffer.from(JSON.stringify({ ...s, exp: Date.now() + days * 86400_000 })).toString('base64url');
  return p + '.' + mac(p);
}
export function readSession(req: any): Session | null {
  try {
    const tok = parseCookies(req.headers?.cookie).hcf_session;
    if (!tok) return null;
    const [p, m] = tok.split('.');
    const a = Buffer.from(m ?? ''), b = Buffer.from(mac(p));
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    const s: Session = JSON.parse(Buffer.from(p, 'base64url').toString());
    return s.exp > Date.now() ? s : null;
  } catch { return null; }
}
export function parseCookies(h?: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of String(h ?? '').split(/;\s*/)) { const i = part.indexOf('='); if (i > 0) out[part.slice(0, i)] = decodeURIComponent(part.slice(i + 1)); }
  return out;
}
export const setCookie = (name: string, val: string, maxAge: number) =>
  `${name}=${encodeURIComponent(val)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
export const origin = () => (process.env.PUBLIC_ORIGIN || 'https://htmlcsstoimage.app').replace(/\/$/, '');
/** State-changing requests must come from our own origin (cookie auth + SameSite=Lax + this). */
export function sameOrigin(req: any): boolean {
  const o = req.headers?.origin;
  return !!o && o.replace(/\/$/, '') === origin();
}
