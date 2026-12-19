import { readSession, sameOrigin } from '../lib/session.js';
import { dashboard, createKey, revokeKey, rotateKey, setOrigins, claimKey } from '../lib/accounts.js';
import { issueLimit } from '../lib/limits.js';

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store');
  const s = readSession(req);
  if (!s) return res.status(401).json({ error: 'Sign in required.' });
  try {
    if (req.method === 'GET') return res.status(200).json(await dashboard(s.sub));
    if (req.method !== 'POST') return res.status(405).json({ error: 'GET or POST' });
    if (!sameOrigin(req)) return res.status(403).json({ error: 'Cross-origin request blocked.' });
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    switch (b.action) {
      case 'create': { const { key, id } = await createKey(s.sub, s.email, b); return res.status(201).json({ key, id }); }
      case 'claim': { await issueLimit(req, 'claim', 20); return res.status(200).json(await claimKey(s.sub, s.email, String(b.code ?? ''), b.name)); }
      case 'revoke': return res.status(200).json(await revokeKey(s.sub, String(b.id)));
      case 'rotate': return res.status(200).json(await rotateKey(s.sub, s.email, String(b.id)));
      case 'origins': return res.status(200).json(await setOrigins(s.sub, String(b.id), b.origins));
      default: return res.status(400).json({ error: 'Unknown action' });
    }
  } catch (e: any) { res.status(400).json({ error: String(e?.message ?? e) }); }
}
