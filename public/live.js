// The shared hero card on the home page: one public HTML + CSS card that everyone on the page edits together, live.
// Polls /api/live (edge-cached 1 s, so any number of viewers is cheap) while the card is on screen and the tab is visible,
// pings presence every 12 s, and renders the preview through the normal render API (identical input = one cached render for everyone).
(() => {
  const $ = (i) => document.getElementById(i);
  const root = $('vhlive');
  if (!root) return;
  const API = '/api/live';
  const MAX = 2000;

  let id = '';
  try { id = localStorage.getItem('hcf_live_id') || ''; } catch {}
  if (!/^[a-z0-9]{8,24}$/.test(id)) {
    id = Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => (b % 36).toString(36)).join('');
    try { localStorage.setItem('hcf_live_id', id); } catch {}
  }

  const ta = $('lvta'), img = $('lvimg'), stage = $('lvstage'), msg = $('lvmsg'), pub = $('lvpub'), cnt = $('lvcnt');
  let cur = null;                 // the card the server has
  let draft = { html: '', css: '' };
  let tab = 'html';
  let dirty = false;
  let skew = 0;                   // server clock minus ours, so "12s ago" is right even when the visitor's clock is off
  let inView = false, shownV = -1, busy = false, started = false, timer = 0, pingTimer = 0, lastFeed = '';
  let pending = null;             // a newer card that arrived while the visitor had an unpublished draft

  const ago = (at) => {
    const s = Math.max(0, Math.round((Date.now() + skew - at) / 1000));
    if (s < 5) return 'just now';
    if (s < 60) return s + 's ago';
    if (s < 3600) return Math.floor(s / 60) + 'm ago';
    if (s < 86400) return Math.floor(s / 3600) + 'h ago';
    return Math.floor(s / 86400) + 'd ago';
  };
  const say = (text, kind) => { msg.textContent = text || ''; msg.className = 'lv-msg' + (kind ? ' ' + kind : ''); };
  const post = async (body) => {
    const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, ...body }) });
    const j = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, j };
  };

  function previewUrl(c) {
    return '/api/render?' + new URLSearchParams({ html: c.html, css: c.css, width: '600', height: '315' });
  }
  function showImage(c) {
    if (c.v === shownV) return;
    shownV = c.v;
    const n = new Image();
    n.onload = () => { img.src = n.src; stage.classList.remove('flash'); void stage.offsetWidth; if (c.v > 0) stage.classList.add('flash'); };
    n.onerror = () => say('That version would not render. Fix it or restore an earlier one.', 'err');
    n.src = previewUrl(c);
  }

  function syncEditor() {
    ta.value = draft[tab];
    cnt.textContent = ta.value.length + ' / ' + MAX;
    pub.disabled = !dirty;
    root.querySelectorAll('.lv-tabs button[data-t]').forEach((b) => b.classList.toggle('on', b.dataset.t === tab));
  }

  function renderFeed(feed) {
    const key = JSON.stringify(feed) + ':' + Math.floor((Date.now() + skew) / 5000);
    if (key === lastFeed) return;
    lastFeed = key;
    const ol = $('lvfeed');
    ol.textContent = '';
    for (const f of feed) {
      const li = document.createElement('li');
      const b = document.createElement('b'); b.textContent = f.by;
      li.append(b, ' ' + f.what + ' ');
      const t = document.createElement('time'); t.textContent = ago(f.at); li.append(t);
      if (f.v !== cur.v) {
        const r = document.createElement('button');
        r.type = 'button'; r.textContent = 'Restore'; r.title = 'Make this version the live card again';
        r.addEventListener('click', () => restore(f.v, r));
        li.append(r);
      }
      ol.append(li);
    }
  }

  function apply(s) {
    if (typeof s.now === 'number') skew = s.now - Date.now();
    const incoming = { v: s.v, html: s.html, css: s.css, by: s.by, at: s.at, what: s.what };
    const changed = !cur || incoming.v !== cur.v;
    cur = incoming;
    $('lvhere').textContent = s.here > 0 ? '● ' + s.here + ' here now' : '● live';
    $('lvby').textContent = cur.at ? cur.by + ' ' + cur.what + ' · ' + ago(cur.at) : 'The starting card';
    showImage(cur);
    if (changed) {
      if (!dirty) { draft = { html: cur.html, css: cur.css }; syncEditor(); }
      else { pending = cur; say(cur.by + ' just changed the card. Your draft is kept.', 'note'); addLoadTheirs(); }
    } else if (dirty) {
      dirty = draft.html !== cur.html || draft.css !== cur.css;
    }
    renderFeed(s.feed || []);
  }

  function addLoadTheirs() {
    if (msg.querySelector('button')) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'lv-link'; b.textContent = 'Load theirs';
    b.addEventListener('click', () => { draft = { html: cur.html, css: cur.css }; dirty = false; pending = null; say(''); syncEditor(); });
    msg.append(' ', b);
  }

  async function poll() {
    if (busy) return;
    busy = true;
    try {
      const r = await fetch(API, { cache: 'no-cache' });
      if (!r.ok) throw new Error(String(r.status));
      const s = await r.json();
      if (!started) { started = true; root.hidden = false; }
      apply(s);
    } catch { /* stays hidden on first load; keeps the last card otherwise */ }
    busy = false;
  }
  async function ping() {
    try { const r = await post({ action: 'ping' }); if (r.ok) { $('lvyou').textContent = 'You are ' + r.j.you; $('lvhere').textContent = '● ' + r.j.here + ' here now'; } } catch {}
  }

  const active = () => inView && document.visibilityState === 'visible';
  function loop() {
    clearTimeout(timer);
    if (active()) poll();
    timer = setTimeout(loop, active() ? 2000 : 4000);
  }
  function setActive() {
    clearInterval(pingTimer);
    if (active()) { ping(); pingTimer = setInterval(ping, 12000); loop(); }
  }

  async function publish() {
    if (!dirty || pub.disabled) return;
    pub.disabled = true; say('Publishing…');
    try {
      const r = await post({ html: draft.html, css: draft.css, base: cur ? cur.v : 0 });
      if (!r.ok) { say(r.j.error || 'Could not publish.', 'err'); pub.disabled = false; return; }
      dirty = false; pending = null;
      apply({ ...r.j.card, here: parseInt($('lvhere').textContent.replace(/\D/g, ''), 10) || 1, feed: [], now: Date.now() + skew });
      lastFeed = ''; poll();
      say(r.j.conflict ? 'Published. Someone edited at the same moment, so theirs is in the history below.' : 'Published. Everyone sees it now.', 'ok');
      syncEditor();
    } catch { say('Network hiccup. Try again.', 'err'); pub.disabled = false; }
  }
  async function restore(v, btn) {
    if (btn) btn.disabled = true;
    say('Restoring…');
    try {
      const r = await post({ restore: v });
      if (!r.ok) { say(r.j.error || 'Could not restore.', 'err'); if (btn) btn.disabled = false; return; }
      dirty = false; pending = null; draft = { html: r.j.card.html, css: r.j.card.css };
      cur = null; lastFeed = ''; await poll(); syncEditor(); say('Done. The card is live again.', 'ok');
    } catch { say('Network hiccup. Try again.', 'err'); if (btn) btn.disabled = false; }
  }

  ta.addEventListener('input', () => {
    draft[tab] = ta.value;
    dirty = !!cur && (draft.html !== cur.html || draft.css !== cur.css);
    cnt.textContent = ta.value.length + ' / ' + MAX;
    pub.disabled = !dirty;
    if (!dirty && pending) { say(''); }
  });
  ta.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); publish(); }
    if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.metaKey) { /* keep keyboard users able to leave the box */ }
  });
  root.querySelectorAll('.lv-tabs button[data-t]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.t; syncEditor(); ta.focus(); }));
  pub.addEventListener('click', publish);
  $('lvreset').addEventListener('click', () => restore(0, $('lvreset')));

  new IntersectionObserver((es) => { inView = es.some((e) => e.isIntersecting); setActive(); }, { rootMargin: '200px' }).observe(root.parentElement || root);
  document.addEventListener('visibilitychange', setActive);
  poll(); // first load: fetch once so the card can appear even before it scrolls into view
})();
