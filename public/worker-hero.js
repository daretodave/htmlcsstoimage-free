// The Workers hero on the home page: a live TypeScript editor that runs on the server (POST /api/workers?action=demo, no account),
// a big "rendered in N ms" readout, and an idle auto-play that swaps to the Claude poster. Loaded lazily by index.html when the section nears the viewport.
const $ = (s, r = document) => r.querySelector(s);
const root = $('#wh');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const dur = (ms) => (window.hcfDur ? window.hcfDur(ms) : Math.round(ms) + ' ms');
const kb = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const IDLE_MS = 7000;

const ta = $('#whsrc'), tabsEl = $('#whtabs'), paramsEl = $('#whparams'), goBtn = $('#whgo'), msBox = $('#whms'), nEl = $('#whn'), dEl = $('#whd'), kEl = $('#whk');
const stage = $('#whstage'), reqEl = $('#whreq'), errEl = $('#wherr'), logsEl = $('#whlogs'), noteEl = $('#whnote'), fileEl = $('#whfile');
$('#whkbd').textContent = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? 'Cmd + Enter' : 'Ctrl + Enter';

const S = { samples: [], topics: [], id: 'stat-card', edits: {}, params: [], busy: false, touched: false, idle: 0, typing: null, tick: 0, anim: 0, inView: false, started: false, ready: false };

// ---------- the editor: textarea + the generic highlighter's overlay (no Monaco on the home page) ----------
async function mountEditor() {
  for (let i = 0; i < 60 && !window.sumiHL; i++) await new Promise((r) => setTimeout(r, 50));
  ta.dataset.lang = 'ts';
  if (window.sumiHL) window.sumiHL.editor(ta);
}

// ---------- parameters ----------
function paramRows() {
  paramsEl.innerHTML = '';
  S.params.forEach((p, i) => {
    const row = document.createElement('label'); row.className = 'kv';
    row.innerHTML = '<span>' + esc(p.k) + '</span><input value="' + esc(p.v) + '" maxlength="200" autocomplete="off" spellcheck="false" aria-label="' + esc(p.k) + '">';
    row.querySelector('input').addEventListener('input', (e) => { S.params[i].v = e.target.value; });
    paramsEl.append(row);
  });
}

// ---------- readout ----------
function setBusy(on) { msBox.classList.toggle('busy', on); stage.classList.toggle('busy', on); goBtn.disabled = on; }
function countUp(to, detail) {
  cancelAnimationFrame(S.anim); clearInterval(S.tick);
  kEl.textContent = 'RENDERED IN'; dEl.innerHTML = detail;
  msBox.classList.remove('pop'); void msBox.offsetWidth; msBox.classList.add('pop');
  if (reduce) { nEl.textContent = dur(to); return; }
  const t0 = performance.now(), d = Math.min(900, 300 + to * 0.35);
  const step = (now) => { const p = Math.min(1, (now - t0) / d), e = 1 - Math.pow(1 - p, 3); nEl.textContent = dur(to * e); if (p < 1) S.anim = requestAnimationFrame(step); };
  S.anim = requestAnimationFrame(step);
}
function startTicking(label) {
  cancelAnimationFrame(S.anim); clearInterval(S.tick);
  kEl.textContent = label; const t0 = performance.now();
  const paint = () => { nEl.textContent = dur(performance.now() - t0); };
  paint(); S.tick = setInterval(paint, 47);
}

// ---------- run ----------
async function run(why) {
  if (S.busy || !S.ready) return;
  S.busy = true; errEl.hidden = true; logsEl.hidden = true;
  const claude = S.id === 'claude-poster' && /ctx\.claude/.test(ta.value);
  setBusy(true);
  startTicking(claude ? 'CLAUDE IS DESIGNING' : 'RUNNING');
  dEl.textContent = claude ? 'Claude is designing' + (why === 'auto' ? ' (auto-run: this is what a worker with ctx.claude does)' : '') + '...' : 'Compiling TypeScript, running in a sandbox, drawing the PNG...';
  const params = {}; for (const p of S.params) if (p.k) params[p.k] = p.v;
  const t0 = performance.now();
  try {
    const r = await fetch('/api/workers?action=demo', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ source: ta.value, params }) });
    const j = await r.json().catch(() => ({ error: 'Unexpected response (HTTP ' + r.status + ')' }));
    const rt = Math.round(performance.now() - t0);
    setBusy(false);
    if (!r.ok || j.ok === false) {
      clearInterval(S.tick); cancelAnimationFrame(S.anim);
      kEl.textContent = 'STOPPED AFTER'; nEl.textContent = dur(rt); dEl.textContent = j.code === 'demo_claude_quota' ? 'The demo gives each visitor 3 Claude calls a day.' : 'The sandbox said no.';
      reqEl.innerHTML = '<span class="m">POST</span> /api/workers?action=demo  <span class="bad">' + r.status + (j.line ? ' &middot; line ' + j.line : '') + '</span>';
      errEl.hidden = false; errEl.textContent = (j.error || 'Something went wrong.') + (j.line ? '  (line ' + j.line + ')' : '');
      showLogs(j.logs);
    } else {
      const img = new Image(); img.alt = 'Image rendered by the worker'; img.src = 'data:' + j.type + ';base64,' + j.data;
      stage.replaceChildren(img);
      const net = Math.max(0, rt - (j.ms || 0));
      countUp(rt, 'server <b>' + dur(j.ms) + '</b> &middot; sandbox CPU <b>' + dur(j.cpuMs) + '</b> &middot; network <b>' + dur(net) + '</b>' + (j.claudeLeft != null ? ' &middot; Claude calls left today <b>' + j.claudeLeft + '</b>' : ''));
      reqEl.innerHTML = '<span class="m">POST</span> /api/workers?action=demo  <span class="ok">200</span> &middot; ' + esc(j.type) + ' &middot; ' + j.width + 'x' + j.height + ' &middot; ' + kb(j.bytes);
      showLogs(j.logs);
      if (window.hcfCounterBump) window.hcfCounterBump(); // the live counter above counts this render too
    }
  } catch (e) {
    setBusy(false); clearInterval(S.tick); kEl.textContent = 'OFFLINE'; nEl.textContent = '\u2014'; dEl.textContent = 'Could not reach the server.';
    errEl.hidden = false; errEl.textContent = String(e.message || e);
  }
  S.busy = false;
}
function showLogs(l) { if (l && l.length) { logsEl.hidden = false; logsEl.textContent = l.join('\n'); } }

// ---------- tabs, typewriter ----------
function applyTab(id) {
  S.edits[S.id] = ta.value; S.id = id;
  const s = S.samples.find((x) => x.id === id);
  for (const b of tabsEl.children) b.classList.toggle('on', b.dataset.id === id);
  fileEl.textContent = id + '.ts';
  S.params = Object.entries(s.params).map(([k, v]) => ({ k, v }));
  if (id === 'claude-poster' && S.topics.length) S.params = [{ k: 'topic', v: S.topics[Math.floor(Math.random() * S.topics.length)] }];
  paramRows();
  noteEl.textContent = id === 'claude-poster' ? 'Calls Claude. The demo gives you 3 Claude calls a day.' : 'Runs on our server with no account. Edit anything.';
  return s;
}
function selectTab(id) {
  cancelTyping();
  const s = applyTab(id);
  ta.value = S.edits[id] ?? s.source; ta.scrollTop = 0;
}
function cancelTyping(finish) {
  if (!S.typing) return;
  S.typing.cancel(); const done = S.typing; S.typing = null;
  $('.ed')?.classList.remove('typing'); ta.readOnly = false;
  if (finish) { ta.value = done.full; ta.scrollTop = 0; }
}
function typeInto(full) {
  return new Promise((resolve) => {
    if (reduce) { ta.value = full; resolve(true); return; }
    const ed = $('.ed'); ed?.classList.add('typing'); ta.readOnly = true; ta.value = '';
    const t0 = performance.now(), total = Math.min(4200, 1400 + full.length * 1.1); let raf = 0;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / total), n = Math.floor(full.length * (p < 1 ? 1 - Math.pow(1 - p, 1.6) : 1));
      ta.value = full.slice(0, n); ta.scrollTop = ta.scrollHeight;
      if (p < 1) raf = requestAnimationFrame(step); else { S.typing = null; ed?.classList.remove('typing'); ta.readOnly = false; ta.scrollTop = 0; resolve(true); }
    };
    S.typing = { full, cancel: () => { cancelAnimationFrame(raf); resolve(false); } };
    raf = requestAnimationFrame(step);
  });
}

// ---------- idle: after ~7 s with no input, swap to the Claude poster, type it out and run it ----------
async function autoplay() {
  if (S.touched || S.busy || !S.ready) return;
  const s = applyTab('claude-poster');
  S.edits['claude-poster'] = undefined;
  const typed = await typeInto(s.source);
  if (!typed || S.touched) return;
  const day = new Date().toISOString().slice(0, 10); let seen = ''; try { seen = localStorage.getItem('hcf_wh_auto') || ''; } catch {}
  if (seen === day) { noteEl.textContent = 'Claude poster loaded. Press Run: Claude designs it live (3 free calls a day).'; return; } // one automatic Claude call per browser per day
  try { localStorage.setItem('hcf_wh_auto', day); } catch {}
  run('auto');
}
function touch() {
  if (S.touched) return; S.touched = true; clearTimeout(S.idle);
  if (S.typing) cancelTyping(true);
}
function armIdle() { clearTimeout(S.idle); if (!S.touched) S.idle = setTimeout(autoplay, IDLE_MS); }

// ---------- boot ----------
async function boot() {
  try {
    const [d] = await Promise.all([fetch('/api/workers?action=samples').then((r) => r.json()), mountEditor()]);
    S.samples = d.samples.filter((x) => !x.needsFetch); S.topics = d.topics || [];
  } catch { root.classList.add('in'); noteEl.textContent = 'The demo could not load. Try again later.'; return; }
  const first = applyTab('stat-card');
  ta.value = first.source; ta.removeAttribute('placeholder');
  S.ready = true;

  tabsEl.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.dataset.id === S.id) return; touch(); selectTab(b.dataset.id); });
  goBtn.addEventListener('click', () => { touch(); run('user'); });
  ta.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); touch(); run('user'); } });
  // scrolling past the section is not input: only clicks, focus and typing count
  for (const ev of ['click', 'focusin', 'keydown', 'input']) $('#whlab').addEventListener(ev, (e) => { if (e.isTrusted) touch(); }, { passive: true });

  // the section animates in and the clock starts when it is actually on screen
  const start = () => {
    if (S.started) return; S.started = true; root.classList.add('in');
    setTimeout(() => { if (!S.touched) run('first'); }, reduce ? 0 : 750);
    armIdle();
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => {
      for (const e of es) { S.inView = e.isIntersecting; if (e.isIntersecting) start(); else if (S.typing || S.idle) { /* leaving: keep waiting, nothing to burn */ } }
    }, { threshold: 0.3 });
    io.observe($('#whlab'));
  } else start();
}
boot();
