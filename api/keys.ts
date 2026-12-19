import { issueKey, manageKey } from '../lib/limits.js';

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  const b = req.body && typeof req.body === 'object' ? req.body : {};
  try {
    if (req.method === 'POST') {
      const type = b.type === 'public' ? 'public' : 'secret';
      const { key, origins, token } = await issueKey(req, String(b.email ?? '').trim(), { type, origins: b.origins });
      return res.status(201).json(type === 'public'
        ? { key, type, origins, managementToken: token, note: 'Publishable key: safe to ship in browser code, but only works from the allowed origins and can only render images. Save the managementToken privately (shown once): it revokes the key or changes its origins.' }
        : { key, type, note: 'Secret key: keep it server-side. Save it now; it is not shown again. Send as "Authorization: Bearer <key>", "x-api-key", or ?key=.' });
    }
    if (req.method === 'DELETE') return res.status(200).json(await manageKey(String(b.token ?? ''), 'revoke'));
    if (req.method === 'PATCH') return res.status(200).json(await manageKey(String(b.token ?? ''), 'origins', b.origins));
    return res.status(405).json({ error: 'POST {"email","type":"secret|public","origins":[...]} · DELETE/PATCH {"token", "origins"?}' });
  } catch (e: any) { res.status(400).json({ error: String(e?.message ?? e) }); }
}
