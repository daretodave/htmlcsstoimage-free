import { personOf, HANDLE_RE } from '../lib/people.js';
import { submit, decide, list, like, getSub, checkReviewSig } from '../lib/community.js';
import { gate, issueLimit } from '../lib/limits.js';

export const config = { maxDuration: 20 };
const esc = (s: any) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

function reviewPage(s: any, id: string, sig: string) {
  const fmt = s.fmt === 'png' ? 'png' : 'gif', extra = fmt === 'png' ? '' : '&frameCount=10&fps=10';
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Review template</title>
<style>body{margin:0;background:#0e0f13;color:#e8e9ee;font:16px/1.5 system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;padding:20px}.c{max-width:620px;width:100%;background:#16181f;border:1px solid #272a35;border-radius:16px;padding:22px}h1{margin:0 0 4px;font-size:22px}p{color:#9aa0b0;margin:4px 0}img{width:100%;border-radius:10px;margin:14px 0;background:#000}button{font:600 15px inherit;border:0;border-radius:10px;padding:12px 22px;cursor:pointer;color:#fff;margin-right:10px}.ok{background:#16a34a}.no{background:#b91c1c}code{background:#0b0c10;padding:2px 6px;border-radius:5px}#r{margin-top:14px;font-weight:600}</style>
<div class="c"><h1>${esc(s.title)}</h1><p>by <b>@${esc(s.handle)}</b> (${esc(s.kind)}) · ${s.w}×${s.h} · ${esc(s.fmt)} · status <code>${esc(s.status)}</code></p><p>${esc(s.desc) || '<i>no description</i>'}</p>
<img src="/t/${esc(id)}?format=${fmt}${extra}" alt="preview">
<button class="ok" id="a">Approve</button><button class="no" id="n">Reject</button><div id="r"></div></div>
<script>for (const [id,d] of [['a','approve'],['n','reject']]) document.getElementById(id).onclick = async () => { const r = await fetch('/api/community', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'review', id: ${JSON.stringify(id)}, sig: ${JSON.stringify(sig)}, decision: d }) }); const j = await r.json(); document.getElementById('r').textContent = r.ok ? 'Done: ' + j.status : 'Error: ' + j.error; };</script>`;
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type, authorization, x-api-key');
  if (req.method === 'OPTIONS') return res.status(204).end();
  const q = new URL(req.url, 'http://x').searchParams;
  try {
    if (req.method === 'GET') {
      const action = q.get('action') ?? 'list';
      if (action === 'review') {
        const id = q.get('id') ?? '', sig = q.get('sig') ?? '';
        if (!checkReviewSig(id, sig)) return res.status(403).send('Invalid review link.');
        const s = await getSub(id); if (!s) return res.status(404).send('Unknown submission.');
        res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.setHeader('Cache-Control', 'no-store');
        return res.status(200).send(reviewPage(s, id, sig));
      }
      if (action === 'me') {
        res.setHeader('Cache-Control', 'no-store');
        const p = await personOf(req); return res.status(200).json({ person: p ? { handle: p.handle, kind: p.kind, avatar: p.avatar } : null });
      }
      const handle = (q.get('handle') ?? '').toLowerCase();
      if (handle && !HANDLE_RE.test(handle)) return res.status(400).json({ error: 'Bad handle.' });
      res.setHeader('Cache-Control', 'public, s-maxage=15, stale-while-revalidate=60');
      const items = await list({ sort: q.get('sort') ?? 'popular', handle: handle || undefined, limit: Number(q.get('limit')) || 36, q: q.get('q') ?? '' });
      return res.status(200).json({ items, handle: handle || null, totalLikes: handle ? items.reduce((a, s) => a + s.likes, 0) : undefined });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'GET or POST' });
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    if (b.action === 'review') {
      if (!checkReviewSig(String(b.id), String(b.sig))) return res.status(403).json({ error: 'Invalid review link.' });
      if (b.decision !== 'approve' && b.decision !== 'reject') return res.status(400).json({ error: 'approve or reject' });
      return res.status(200).json(await decide(String(b.id), b.decision));
    }
    if (b.action === 'like') {
      try { await issueLimit(req, 'like', 120); } catch { return res.status(429).json({ error: 'Slow down.' }); }
      return res.status(200).json(await like(String(b.id), String(b.vid)));
    }
    if (b.action === 'submit') {
      const g = await gate(req, { secretOnly: true }); if (!g.ok) return res.status(g.status!).json({ error: g.error });
      const person = await personOf(req);
      if (!person) return res.status(401).json({ error: 'Make a free token first (the sandbox does it for you) or sign in.' });
      try { await issueLimit(req, 'submit', 6); } catch { return res.status(429).json({ error: 'A few submissions per hour, please.' }); }
      const out = await submit(person, b);
      return res.status(201).json({ ...out, handle: person.handle, note: out.duplicate ? 'This design was already submitted.' : 'Thanks! Every template is reviewed by hand before it is listed.' });
    }
    return res.status(400).json({ error: 'Unknown action.' });
  } catch (e: any) { res.status(400).json({ error: String(e?.message ?? e) }); }
}
