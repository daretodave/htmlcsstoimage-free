import { gate, issueLimit, extractKey, hash } from '../lib/limits.js';
import { GALLERY, saveTemplate, variablesOf, loadTemplate } from '../lib/templates.js';

import { origin } from '../lib/session.js';

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type, authorization, x-api-key');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'GET') {
      const one = new URL(req.url, 'http://x').searchParams.get('id');
      if (one) { const tpl = await loadTemplate(one); if (!tpl) return res.status(404).json({ error: 'Not found' }); res.setHeader('Cache-Control', 'public, s-maxage=60'); return res.status(200).json({ id: one, name: tpl.name, html: tpl.html, css: tpl.css, width: tpl.width, height: tpl.height, format: tpl.format, duration: tpl.duration, fps: tpl.fps }); }
      res.setHeader('Cache-Control', 'public, s-maxage=3600');
      return res.status(200).json({ templates: Object.entries(GALLERY).map(([id, t]) => ({ id, name: t.name, description: t.description, width: t.width, height: t.height, variables: variablesOf(t), defaults: t.vars, url: `${origin()}/t/${id}` })) });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'GET to list, POST to save {name, html, css, width, height}' });
    const g = await gate(req, { secretOnly: true });
    if (!g.ok) return res.status(g.status!).json({ error: g.error });
    await issueLimit(req, 'tpl', 40);
    const key = extractKey(req);
    const id = await saveTemplate({ ...(req.body ?? {}), owner: key ? hash(key) : undefined });
    res.status(201).json({ id, url: `${origin()}/t/${id}`, format: req.body?.format, variables: variablesOf(req.body), note: 'Send values as query params: /t/' + id + '?title=Hello' });
  } catch (e: any) { res.status(400).json({ error: String(e?.message ?? e) }); }
}
