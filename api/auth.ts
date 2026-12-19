import { randomBytes, createHash } from 'node:crypto';
import { signSession, readSession, parseCookies, setCookie, origin } from '../lib/session.js';
import { redis } from '../lib/redis.js';

const P: Record<string, any> = {
  github: { auth: 'https://github.com/login/oauth/authorize', token: 'https://github.com/login/oauth/access_token', scope: 'read:user user:email', id: 'GITHUB_CLIENT_ID', secret: 'GITHUB_CLIENT_SECRET' },
  google: { auth: 'https://accounts.google.com/o/oauth2/v2/auth', token: 'https://oauth2.googleapis.com/token', scope: 'openid email profile', id: 'GOOGLE_CLIENT_ID', secret: 'GOOGLE_CLIENT_SECRET' },
};
const configured = (n: string) => !!(process.env[P[n].id] && process.env[P[n].secret]);
const redirectUri = (n: string) => `${origin()}/api/auth/${n}/callback`;
const fail = (res: any, msg: string) => { res.status(302).setHeader('Location', '/dashboard?error=' + encodeURIComponent(msg)); res.end(); };

async function profile(provider: string, access: string) {
  if (provider === 'github') {
    const h = { authorization: `Bearer ${access}`, accept: 'application/vnd.github+json', 'user-agent': 'htmlcsstoimage.app' };
    const u: any = await (await fetch('https://api.github.com/user', { headers: h })).json();
    const emails: any[] = await (await fetch('https://api.github.com/user/emails', { headers: h })).json();
    const e = Array.isArray(emails) ? (emails.find((x) => x.primary && x.verified) ?? emails.find((x) => x.verified)) : null;
    if (!e) throw new Error('Your GitHub account has no verified email.');
    return { email: e.email, name: u.name || u.login, avatar: u.avatar_url, login: String(u.login || '') };
  }
  const u: any = await (await fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: { authorization: `Bearer ${access}` } })).json();
  if (!u.email || !u.email_verified) throw new Error('Your Google account email is not verified.');
  return { email: u.email, name: u.name, avatar: u.picture };
}

export default async function handler(req: any, res: any) {
  const q = new URL(req.url, 'http://x').searchParams;
  const provider = q.get('provider') ?? '', action = q.get('action') ?? '';
  res.setHeader('Cache-Control', 'no-store');
  if (action === 'me') {
    const s = readSession(req);
    return res.status(200).json({ user: s ? { email: s.email, name: s.name, avatar: s.avatar, provider: s.provider } : null, providers: { github: configured('github'), google: configured('google') }, storage: !!redis });
  }
  if (action === 'logout') { res.setHeader('Set-Cookie', setCookie('hcf_session', '', 0)); res.status(302).setHeader('Location', '/dashboard'); return res.end(); }
  if (!P[provider]) return res.status(404).json({ error: 'Unknown provider' });
  if (!configured(provider)) return fail(res, `${provider} sign-in is not configured yet`);
  if (!redis) return fail(res, 'Accounts need Redis on this deployment');

  if (action === 'login') {
    const state = randomBytes(16).toString('base64url');
    res.setHeader('Set-Cookie', setCookie('hcf_oauth', state, 600));
    const url = new URL(P[provider].auth);
    url.search = new URLSearchParams({ client_id: process.env[P[provider].id]!, redirect_uri: redirectUri(provider), scope: P[provider].scope, state, response_type: 'code', ...(provider === 'google' ? { prompt: 'select_account' } : {}) }).toString();
    res.status(302).setHeader('Location', url.href); return res.end();
  }
  if (action === 'callback') {
    try {
      const state = q.get('state'), code = q.get('code');
      if (q.get('error')) return fail(res, 'Sign-in was cancelled');
      if (!code || !state || state !== parseCookies(req.headers.cookie).hcf_oauth) return fail(res, 'Sign-in expired. Try again.');
      const tr: any = await (await fetch(P[provider].token, { method: 'POST', headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: process.env[P[provider].id]!, client_secret: process.env[P[provider].secret]!, code, redirect_uri: redirectUri(provider), grant_type: 'authorization_code' }) })).json();
      if (!tr.access_token) return fail(res, 'Could not complete sign-in');
      const p = await profile(provider, tr.access_token);
      const sub = createHash('sha256').update(p.email.toLowerCase()).digest('hex').slice(0, 24); // one account per verified email, across providers
      await redis.hset(`acct:${sub}`, { email: p.email.toLowerCase(), name: p.name ?? '', avatar: p.avatar ?? '', provider, last: Date.now(), ...((p as any).login ? { login: (p as any).login } : {}) });
      await redis.hsetnx(`acct:${sub}`, 'created', Date.now());
      res.setHeader('Set-Cookie', [setCookie('hcf_session', signSession({ sub, email: p.email.toLowerCase(), name: p.name, avatar: p.avatar, provider, login: (p as any).login }), 30 * 86400), setCookie('hcf_oauth', '', 0)]);
      res.status(302).setHeader('Location', '/dashboard'); return res.end();
    } catch (e: any) { return fail(res, String(e?.message ?? 'Sign-in failed')); }
  }
  return res.status(404).json({ error: 'Unknown action' });
}
