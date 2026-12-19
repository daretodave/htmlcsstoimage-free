import { issueKey } from '../lib/limits.js';

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST {"email": "..."}' });
  try {
    const key = await issueKey(req, String(req.body?.email ?? '').trim());
    res.status(201).json({ key, note: 'Save this now; it is not shown again. Send as "Authorization: Bearer <key>", "x-api-key", or ?key=.' });
  } catch (e: any) {
    res.status(400).json({ error: String(e?.message ?? e) });
  }
}
