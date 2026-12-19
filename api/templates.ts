import { gate, issueLimit } from '../lib/limits.js';
import { GALLERY, saveTemplate, variablesOf } from '../lib/templates.js';

import { origin } from '../lib/session.js';

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type, authorization, x-api-key');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'GET') {
      res.setHeader('Cache-Control', 'public, s-maxage=3600');
      return res.status(200).json({ templates: Object.entries(GALLERY).map(([id, t]) => ({ id, name: t.name, description: t.description, width: t.width, height: t.height, variables: variablesOf(t), defaults: t.vars, url: `${origin()}/t/${id}` })) });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'GET to list, POST to save {name, html, css, width, height}' });
    const g = await gate(req, { secretOnly: true });
    if (!g.ok) return res.status(g.status!).json({ error: g.error });
    await issueLimit(req, 'tpl', 10);
    const id = await saveTemplate(req.body ?? {});
    res.status(201).json({ id, url: `${origin()}/t/${id}`, variables: variablesOf(req.body), note: 'Send values as query params: /t/' + id + '?title=Hello' });
  } catch (e: any) { res.status(400).json({ error: String(e?.message ?? e) }); }
}
