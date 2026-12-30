// Workers IDE for the dashboard. Loaded on demand (the Workers tab); Monaco itself is loaded from jsDelivr only when the IDE opens.
import { FORMATS, first, forget, load, merge, save, sent } from './workers-inputs.js';

const MONACO_BASE = 'https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ago = (t) => { const s = Math.max(1, Math.round((Date.now() - t) / 1000)); return s < 90 ? s + 's ago' : s < 5400 ? Math.round(s / 60) + 'm ago' : s < 129600 ? Math.round(s / 3600) + 'h ago' : Math.round(s / 86400) + 'd ago'; };
const kb = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + ' MB' : n >= 1e3 ? Math.round(n / 1e3) + ' KB' : n + ' B');

const CSS = `
.wk{display:grid;grid-template-columns:230px minmax(0,1fr) 400px;gap:12px;align-items:start}
@media(max-width:1200px){.wk{grid-template-columns:200px minmax(0,1fr)}.wk .side2{grid-column:1/-1}}
@media(max-width:760px){.wk{grid-template-columns:minmax(0,1fr)}}
.wk .side{display:flex;flex-direction:column;gap:6px}
.wk .wi{display:flex;justify-content:space-between;gap:6px;align-items:center;padding:8px 10px;border:1px solid var(--line);border-radius:9px;cursor:pointer;background:var(--panel);font-size:14px}
.wk .wi:hover{border-color:#3a3f50}.wk .wi.on{border-color:var(--acc);background:#1b1a22}.wk .wi small{color:var(--mut)}
.wk .tb{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px}
.wk .tb input{width:170px}.wk .dirty{color:var(--acc);font-weight:700}
#ed{height:560px;border:1px solid var(--line);border-radius:10px;overflow:hidden}
.wk .tabs{display:flex;gap:2px;flex-wrap:wrap;margin-bottom:8px;border-bottom:1px solid var(--line)}
.wk .tabs button{background:transparent;color:var(--mut);border-radius:8px 8px 0 0;padding:6px 10px;font-weight:500}.wk .tabs button.on{color:var(--fg);box-shadow:inset 0 -2px 0 var(--acc)}
.wk label.chk{display:flex;gap:8px;align-items:flex-start;margin:8px 0;font-size:14px}.wk label.chk input{margin-top:4px}.wk label.chk small{display:block;color:var(--mut)}
.wk .kv{display:grid;grid-template-columns:1fr 1.4fr 28px;gap:6px;margin-bottom:6px}.wk .kv input{width:100%;min-width:0}
.wk .out{margin-top:10px;background:#0b0c10;border:1px solid var(--line);border-radius:10px;padding:10px;min-height:60px}
.wk .out img,.wk .out video{max-width:100%;border-radius:8px;display:block;background:#000}
.wk pre{white-space:pre-wrap;word-break:break-word;font-size:12px;margin:6px 0 0;max-height:220px;overflow:auto;background:#0b0c10;border:1px solid var(--line);border-radius:8px;padding:8px}
.wk .meta{display:flex;gap:10px;flex-wrap:wrap;color:var(--mut);font-size:12px;margin-top:6px}
.wk .tpl{border:1px solid var(--line);border-radius:10px;padding:10px;margin:6px 0;cursor:pointer;background:#12141a}.wk .tpl:hover{border-color:var(--acc)}.wk .tpl b{display:block}.wk .tpl span{color:var(--mut);font-size:13px}
.wk .url{display:flex;gap:6px;margin:5px 0;align-items:center}.wk .url code{flex:1;overflow:auto;white-space:nowrap;padding:6px 8px}
.wk table td,.wk table th{white-space:normal}.wk tr.lr{cursor:pointer}.wk tr.lr:hover td{background:#1a1c24}
.wk .ok{color:var(--ok)}.wk .bad{color:var(--bad)}.wk .quota{font-size:13px;color:var(--mut)}.wk .quota b{color:var(--fg)}
.wk textarea{width:100%;min-height:90px;background:#0b0c10;color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:8px;font:inherit;font-size:14px}
.fd-back{position:fixed;inset:0;background:rgba(5,6,10,.78);z-index:200;display:grid;place-items:center;padding:16px;overflow:auto}
.fd-modal{width:min(560px,100%);background:#14161d;border:1px solid #2b2e3c;border-radius:16px;padding:20px;box-shadow:0 40px 120px #000c;max-height:94vh;overflow:auto}
.fd-modal h2{margin:0 0 4px;font-size:22px}.fd-modal label{display:block;margin:12px 0 4px;font-size:13px;color:var(--mut)}.fd-modal input,.fd-modal textarea{width:100%}
.fd-modal .fd-secrets{margin:12px 0;padding:10px 12px;border:1px dashed #4b3b8f;border-radius:10px;font-size:13px;color:#c4b5fd}.fd-modal .fd-secrets code{background:#0b0c10;padding:1px 6px;border-radius:5px;margin:0 3px;color:#fff}
.fd-modal .fd-cnt{float:right;font-size:12px}.fd-modal .row{display:flex;gap:8px;justify-content:flex-end;margin-top:16px}
.wk h3{margin:14px 0 4px;font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:var(--mut);font-weight:600}
`;

let monacoP;
function loadMonaco() {
  return (monacoP ??= new Promise((ok, bad) => {
    if (window.monaco) return ok(window.monaco);
    const s = document.createElement('script');
    s.src = MONACO_BASE + '/vs/loader.js';
    s.onload = () => {
      window.require.config({ paths: { vs: MONACO_BASE + '/vs' } });
      // cross-origin worker recipe: a same-origin blob that importScripts the CDN worker bundle
      window.MonacoEnvironment = { getWorkerUrl: () => URL.createObjectURL(new Blob([`self.MonacoEnvironment={baseUrl:'${MONACO_BASE}/'};importScripts('${MONACO_BASE}/vs/base/worker/workerMain.js');`], { type: 'text/javascript' })) };
      window.require(['vs/editor/editor.main'], () => ok(window.monaco), bad);
    };
    s.onerror = () => bad(new Error('Could not load the code editor from the CDN (jsDelivr). Check your connection and reload.'));
    document.head.appendChild(s);
  }));
}

// Workers opened since the page loaded, by handle/name: code model (undo history), view (cursor, scroll), test inputs and last output. Module level, so a visit to Overview keeps them.
const OPEN = new Map();
const store = (() => { try { return localStorage; } catch { return null; } })(); // null when the browser blocks it: the test inputs then last as long as the page
let modelNo = 0, unmount;

export async function mount(root, { origin }) {
  // only this mount's own elements: an answer that arrives after a visit to Overview must not draw into the next mount
  const $ = (s, r = root) => r.querySelector(s), $$ = (s, r = root) => [...r.querySelectorAll(s)];
  if (!document.getElementById('wk-css')) { const st = document.createElement('style'); st.id = 'wk-css'; st.textContent = CSS; document.head.appendChild(st); }
  // Monaco plus its TypeScript service needs a few hundred MB: phones and small tablets crash on it, so they get a pointer instead of the editor
  if (matchMedia('(max-width: 900px)').matches || (navigator.deviceMemory && navigator.deviceMemory <= 2)) {
    root.innerHTML = '<div class="card"><h2>Workers</h2><p class="note">The worker editor (Monaco, with full TypeScript IntelliSense) is too heavy for a phone, so it only loads on a larger screen. Open this page on a laptop or desktop to write and deploy workers.</p><p class="note">From anywhere you can still run them: <code>hcf worker run &lt;name&gt;</code>, or open a worker URL such as <code>/w/&lt;handle&gt;/&lt;name&gt;.png</code>. Browse shared ones in <a href="/foundry">the Foundry</a>.</p></div>';
    return;
  }
  root.innerHTML = '<p class="note">Loading the editor…</p>';
  const call = async (action, body, qs = '') => {
    const r = body === undefined ? await fetch('/api/workers?action=' + action + qs, { credentials: 'same-origin' }) : await fetch('/api/workers', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, ...body }) });
    const j = await r.json().catch(() => ({ error: 'Unexpected response (' + r.status + ')' }));
    if (!r.ok) throw Object.assign(new Error(j.error || 'Request failed'), j);
    return j;
  };
  let monaco, info, tpls;
  try {
    [monaco, info, tpls] = await Promise.all([loadMonaco(), call('list'), (await fetch('/api/workers?action=templates')).json()]);
  } catch (e) { root.innerHTML = `<div class="card"><h2>Workers</h2><p class="err">${esc(e.message)}</p></div>`; return; }
  const dts = await (await fetch('/api/workers?action=types')).text();
  if (!root.isConnected) return; // left while it was loading
  unmount?.();

  // ---- TypeScript service: the Ctx types give IntelliSense, signature help (ctx.claude( ...) and hover docs ----
  const ts = monaco.languages.typescript;
  ts.typescriptDefaults.setCompilerOptions({ target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, lib: ['es2020'], strict: true, noEmit: true, allowNonTsExtensions: true, moduleResolution: ts.ModuleResolutionKind.NodeJs });
  ts.typescriptDefaults.setDiagnosticsOptions({ noSemanticValidation: false, noSyntaxValidation: false });
  ts.typescriptDefaults.addExtraLib(dts, 'file:///node_modules/@types/hcf-worker/index.d.ts');

  const S = { workers: info.workers, handle: info.handle, remaining: info.claudeRemaining, perDay: info.claudePerDay, cur: null, tab: 'test', askOut: '' };
  forget(store, S.handle, (n) => !S.workers.some((w) => w.name === n)); // deleted from the CLI or in another browser

  root.innerHTML = `
  <div class="ch" style="margin-bottom:10px"><div><h1 style="margin:0">Workers</h1><span class="note">TypeScript that makes an image, GIF or video when its URL is called. <a href="https://github.com/daretodave/htmlcsstoimage-free#workers" target="_blank" rel="noopener">Docs</a></span></div><span class="quota" id="q"></span></div>
  <div class="wk">
    <div class="side card" id="side"></div>
    <div class="card" style="padding:12px"><div class="tb" id="tb"></div><div id="ed"></div><div class="note" id="edmsg" style="margin-top:6px"></div></div>
    <div class="card side2" id="panel"></div>
  </div>`;
  const editor = monaco.editor.create($('#ed'), { value: '', language: 'typescript', theme: 'vs-dark', automaticLayout: true, minimap: { enabled: false }, fontSize: 13, tabSize: 2, scrollBeyondLastLine: false, fixedOverflowWidgets: true, quickSuggestions: { other: true, strings: true }, parameterHints: { enabled: true } });

  const quota = () => { $('#q').innerHTML = `Claude today: <b>${S.remaining}</b> / ${S.perDay} left <span title="Shared by all your workers and Ask Claude. Resets at 00:00 UTC. A worker with its own ANTHROPIC_API_KEY secret is unmetered.">ⓘ</span>`; };
  const dirty = () => !!S.cur && (editor.getValue() !== S.cur.base || JSON.stringify(S.cur.settings) !== S.cur.baseSettings);
  // Cursor, scroll and folding. The word highlighter's part is left out: restoring it cancels its own pending run, an uncaught "Canceled" in the console
  const view = () => { const v = editor.saveViewState(); delete v?.contributionsState['editor.contrib.wordHighlighter']; return v; };
  // Replaces the code as one undoable edit and stays in place (setValue drops the undo history, the cursor and the scroll position)
  const lf = (s) => s.replace(/\r\n?/g, '\n');
  const put = (src) => { if (lf(src) === lf(editor.getValue())) return; const at = view(); editor.pushUndoStop(); editor.executeEdits('hcf', [{ range: editor.getModel().getFullModelRange(), text: src }]); editor.pushUndoStop(); editor.restoreViewState(at); };
  const flash = (msg, bad) => { const el = $('#edmsg'); el.className = 'note ' + (bad ? 'bad' : 'ok'); el.textContent = msg; if (!bad) setTimeout(() => { if (el.textContent === msg) el.textContent = ''; }, 4000); };
  const marker = (line, msg) => monaco.editor.setModelMarkers(editor.getModel(), 'worker', line ? [{ severity: monaco.MarkerSeverity.Error, message: msg, startLineNumber: line, startColumn: 1, endLineNumber: line, endColumn: 1000 }] : []);
  const urlFor = (ext, withParams = true) => {
    const q = withParams ? sent(S.cur.t.rows).map((p) => encodeURIComponent(p.k) + '=' + encodeURIComponent(p.v)).join('&') : '';
    return `${origin}/w/${S.handle}/${S.cur.name || 'name'}.${ext}${q ? '?' + q : ''}`;
  };

  // ---- sidebar ----
  function side() {
    $('#side').innerHTML = `<div class="ch"><h2>Your workers</h2><button class="sm" id="new">+ New</button></div>` +
      (S.workers.map((w) => `<div class="wi ${S.cur && !S.cur.draft && S.cur.name === w.name ? 'on' : ''}" data-n="${esc(w.name)}"><span>${esc(w.name)}<br><small>v${w.version} · ${ago(w.updated)}</small></span><span class="pill ${w.settings.public ? 'pub' : ''}">${w.settings.public ? 'public' : 'private'}</span></div>`).join('') || '<p class="note">No workers yet. Start from a template.</p>') +
      `<p class="note" style="margin:10px 0 0">Your URLs: <code>/w/${esc(S.handle)}/…</code></p>`;
    $('#new').onclick = newMenu;
    $$('.wi', $('#side')).forEach((el) => (el.onclick = () => openWorker(el.dataset.n)));
  }
  function newMenu() {
    if (!(!dirty() || confirm('Discard unsaved changes?'))) return;
    $('#panel').innerHTML = `<div class="ch"><h2>New worker</h2></div>` + tpls.templates.map((t) => `<div class="tpl" data-id="${t.id}"><b>${esc(t.title)}</b><span>${esc(t.description)}</span></div>`).join('') + `<div class="tpl" data-id="blank"><b>Blank</b><span>Start from nothing.</span></div>`;
    $$('.tpl', $('#panel')).forEach((el) => (el.onclick = () => {
      const t = tpls.templates.find((x) => x.id === el.dataset.id) || { id: 'blank', source: 'export default async function (ctx: Ctx): Promise<Result> {\n  return ctx.render({ html: "<h1>Hello</h1>", width: 600, height: 300 });\n}\n', settings: { cache: 'none', public: false, publicKeyAllowed: false } };
      let name = t.id === 'blank' ? 'my-worker' : t.id, n = 1; while (S.workers.some((w) => w.name === name)) name = (t.id === 'blank' ? 'my-worker' : t.id) + '-' + ++n;
      openDraft(name, t.source, { ...t.settings }, t.id);
    }));
  }

  // ---- open / draft ----
  function show(c, src) {
    const old = S.cur; if (old) old.view = view();
    if (!c.model || c.model.isDisposed()) c.model = monaco.editor.createModel(src, 'typescript', monaco.Uri.parse(`file:///w/${++modelNo}/${c.name}.ts`));
    c.t ??= c.draft ? first(src, c.tpl) : load(store, S.handle, c.name, src); // test inputs: { rows, seen, fmt } (workers-inputs.js) and `last`, the last output
    S.cur = c; editor.setModel(c.model); if (c.view) editor.restoreViewState(c.view); put(src);
    c.base = editor.getValue(); c.baseSettings = JSON.stringify(c.settings);
    if (old?.draft && old !== c) old.model.dispose();
    marker(0); side(); toolbar(); panel();
  }
  function openDraft(name, src, settings, tpl) { show({ draft: true, name, settings, version: 0, versions: [], id: name, tpl }, src); }
  async function openWorker(name) {
    if (!(!dirty() || confirm('Discard unsaved changes?'))) return;
    try {
      const { source, ...w } = await call('get', undefined, '&name=' + encodeURIComponent(name)), id = S.handle + '/' + name;
      if (!OPEN.has(id)) OPEN.set(id, {});
      show(Object.assign(OPEN.get(id), w, { draft: false }), source);
    } catch (e) { flash(e.message, true); }
  }

  // ---- toolbar ----
  function toolbar() {
    const c = S.cur; if (!c) { $('#tb').innerHTML = '<span class="note">Pick a worker or create one →</span>'; return; }
    $('#tb').innerHTML = `<input id="nm" value="${esc(c.name)}" ${c.draft ? '' : 'disabled'} maxlength="39" title="lowercase letters, digits, dashes" aria-label="Worker name"><span class="dirty" id="dot" ${dirty() ? '' : 'hidden'}>● unsaved</span><span class="pill">${c.draft ? 'not deployed' : 'v' + c.version}</span>
      <button id="dep">Deploy <small style="opacity:.8">Ctrl+S</small></button><button class="ghost" id="runb">Run ▶</button>${c.draft ? '' : '<button class="ghost" id="share" title="Share this version in the Foundry gallery">Share to the Foundry</button><button class="danger sm" id="del">Delete</button>'}`;
    $('#share')?.addEventListener('click', shareModal);
    $('#nm').oninput = (e) => { c.name = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''); e.target.value = c.name; if (S.tab === 'settings') panel(); else refreshUrls(); };
    $('#dep').onclick = deploy; $('#runb').onclick = showRun;
    $('#del')?.addEventListener('click', async () => {
      if (!confirm(`Delete "${c.name}" with its secrets, versions and logs? Its URL stops working.`)) return;
      try {
        await call('delete', { name: c.name });
        forget(store, S.handle, (n) => n === c.name); OPEN.delete(S.handle + '/' + c.name); S.workers = S.workers.filter((w) => w.name !== c.name);
        if (S.cur === c) { S.cur = null; toolbar(); $('#panel').innerHTML = '<p class="note">Deleted.</p>'; }
        c.model.dispose(); side();
      } catch (e) { flash(e.message, true); }
    });
  }
  // ---- Share to the Foundry: snapshot of the DEPLOYED version, reviewed by hand, secrets never included (names only) ----
  async function shareModal() {
    const c = S.cur; if (!c || c.draft) return;
    let names = new Set([...editor.getValue().matchAll(/secrets\s*\.\s*(?:get|has)\s*\(\s*['"]([A-Z][A-Z0-9_]{0,39})['"]/g)].map((m) => m[1]));
    try { (await call('secrets', undefined, '&name=' + encodeURIComponent(c.name))).secrets.forEach((x) => names.add(x.name)); } catch {}
    const back = document.createElement('div'); back.className = 'fd-back';
    const pretty = c.name.replace(/-/g, ' ').replace(/^./, (x) => x.toUpperCase());
    back.innerHTML = `<div class="fd-modal" role="dialog" aria-modal="true" aria-label="Share to the Foundry"><h2>Share to the Foundry</h2>
      <p class="note" style="margin:0">Shares <b>${esc(c.name)} v${c.version}</b> (the deployed version${dirty() ? ', not your unsaved edits' : ''}) as a public page where anyone can run it, read the source and fork it. <b>Every submission is reviewed by hand</b> before it is listed, and the source becomes public once approved. Safe for work only.</p>
      <label for="fd-t">Title</label><input id="fd-t" maxlength="60" value="${esc(pretty)}" autocomplete="off">
      <label for="fd-d">Description <span class="fd-cnt" id="fd-c">0 / 200</span></label><textarea id="fd-d" maxlength="200" placeholder="What does it make, and which parameters does it read?"></textarea>
      <label for="fd-g">Tags (up to 5, comma separated)</label><input id="fd-g" placeholder="card, claude, og-image" autocomplete="off">
      <div class="fd-secrets">${names.size ? 'This worker expects these secrets: ' + [...names].sort().map((n) => '<code>' + esc(n) + '</code>').join('') + '<br>Their <b>values are never shared</b>. Whoever forks it sets their own.' : 'This worker uses no secrets.'}</div>
      <p class="note" style="margin:0">The Run panel on its page uses your current test parameters (${c.t.rows.filter((p) => p.k).map((p) => '<code>' + esc(p.k) + '</code>').join(' ') || 'none'}) as the defaults.</p>
      <div id="fd-m" class="note"></div><div class="row"><button class="ghost" id="fd-x">Cancel</button><button id="fd-go">Submit for review</button></div></div>`;
    document.body.append(back);
    const close = () => back.remove(); $('#fd-x', back).onclick = close; back.addEventListener('mousedown', (e) => { if (e.target === back) close(); });
    $('#fd-d', back).oninput = (e) => { $('#fd-c', back).textContent = e.target.value.length + ' / 200'; };
    $('#fd-go', back).onclick = async () => {
      const btn = $('#fd-go', back), msg = $('#fd-m', back); btn.disabled = true; msg.className = 'note'; msg.textContent = 'Submitting…';
      try {
        const sampleParams = {}; for (const p of c.t.rows) if (p.k && p.v) sampleParams[p.k] = p.v;
        const r = await call('foundry_share', { name: c.name, version: c.version, title: $('#fd-t', back).value, description: $('#fd-d', back).value, tags: $('#fd-g', back).value, sampleParams });
        msg.className = 'note ok'; msg.textContent = r.note || 'Submitted.'; btn.hidden = true; $('#fd-x', back).textContent = 'Close';
      } catch (e) { msg.className = 'note bad'; msg.textContent = e.message; btn.disabled = false; }
    };
    $('#fd-t', back).focus();
  }
  let syncT; editor.onDidChangeModelContent(() => { const d = $('#dot'); if (d) d.hidden = !dirty(); clearTimeout(syncT); syncT = setTimeout(syncRows, 400); });

  const latest = async (c) => { const [w, l] = await Promise.all([call('get', undefined, '&name=' + encodeURIComponent(c.name)), call('list')]); S.workers = l.workers; c.version = w.version; c.versions = w.versions; return w; };
  // After a deploy or rollback only what shows the version is drawn again: the test rows, the output and a question you are writing to Claude stay as they are
  function redraw(c, wasDraft) {
    side(); if (S.cur !== c) return; toolbar();
    if (S.tab === 'test') refreshUrls(); else if ($('#pb') && (S.tab === 'versions' || (wasDraft && S.tab !== 'ask'))) panel();
  }
  // Nothing is put back into the editor, so you can type on while the request is out: only the code that was sent counts as deployed
  async function deploy() {
    const c = S.cur; if (!c) return;
    flash('Deploying…'); if (c.busy) { c.again = true; return; } // pressed again before the last one landed: what is new since then goes out right after it
    const source = editor.getValue(), settings = JSON.stringify(c.settings), wasDraft = c.draft;
    c.busy = true; c.again = false; syncRows();
    try {
      const r = await call('deploy', { name: c.name, source, settings: c.settings });
      Object.assign(c, { draft: false, id: r.id, name: r.name, version: r.version, base: source, baseSettings: settings });
      OPEN.set(S.handle + '/' + c.name, c); save(store, S.handle, c.name, c.t); // a draft's test inputs move to its final name
      if (S.cur === c) { marker(0); toolbar(); }
      await latest(c).catch(() => {}); redraw(c, wasDraft);
      flash(`Deployed v${r.version}. ${r.url}.png`);
    } catch (e) { if (e.line && S.cur === c) { marker(e.line, e.message); editor.revealLineInCenter(e.line); } flash(e.message + (e.line ? ` (line ${e.line})` : ''), true); }
    c.busy = false; if (c.again && S.cur === c && dirty()) deploy();
  }
  const showRun = () => { if (S.tab !== 'test' || !$('#kvs')) { S.tab = 'test'; panel(); } runTest(); };
  editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, deploy);
  editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, showRun);
  editor.addAction({ id: 'hcf.ask', label: 'Ask Claude…', keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyK], contextMenuGroupId: 'navigation', run: () => { S.tab = 'ask'; panel(); $('#ask')?.focus(); } });
  const onKey = (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 's' && root.isConnected) e.preventDefault(); };
  addEventListener('keydown', onKey);
  unmount = () => { if (S.cur) S.cur.view = view(); if (S.cur?.draft) S.cur.model.dispose(); S.cur = null; clearTimeout(syncT); removeEventListener('keydown', onKey); editor.dispose(); };

  // ---- right panel ----
  const TABS = [['test', 'Test'], ['ask', 'Ask Claude'], ['settings', 'Settings'], ['secrets', 'Secrets'], ['versions', 'Versions'], ['logs', 'Logs']];
  function panel() {
    const c = S.cur; if (!c) { $('#panel').innerHTML = '<p class="note">Select a worker, or press <b>+ New</b>.</p>'; return; }
    $('#panel').innerHTML = `<div class="tabs">${TABS.map(([id, t]) => `<button data-t="${id}" class="${S.tab === id ? 'on' : ''}">${t}</button>`).join('')}</div><div id="pb"></div>`;
    $$('.tabs button', $('#panel')).forEach((b) => (b.onclick = () => { S.tab = b.dataset.t; panel(); }));
    ({ test: tabTest, ask: tabAsk, settings: tabSettings, secrets: tabSecrets, versions: tabVersions, logs: tabLogs })[S.tab]($('#pb'));
    quota();
  }

  // Test
  const edited = () => { refreshUrls(); if (!S.cur.draft) save(store, S.handle, S.cur.name, S.cur.t); };
  function syncRows() { // the rows follow the code
    clearTimeout(syncT); const t = S.cur?.t; if (!t) return;
    const m = merge(t, editor.getValue(), document.activeElement?.closest('.kv')?.row), same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
    if (same(m.rows, t.rows) && same(m.seen, t.seen)) return;
    Object.assign(t, m); paintRows(); edited();
  }
  function paintRows() { // adds and removes single rows; one that stays is never drawn again, so focus and caret survive
    const box = $('#kvs'); if (!box) return; const { rows } = S.cur.t, has = [...box.children];
    for (const el of has) if (!rows.includes(el.row)) el.remove();
    for (const p of rows) if (!has.some((el) => el.row === p)) box.append(rowEl(p));
  }
  function rowEl(p) {
    const el = document.createElement('div'); el.className = 'kv'; el.row = p;
    el.innerHTML = `<input data-f="k" placeholder="name" value="${esc(p.k)}"><input data-f="v" placeholder="${p.own ? 'value' : 'not set'}" value="${esc(p.v)}"><button class="ghost sm" title="remove">×</button>`;
    $$('input', el).forEach((inp) => (inp.oninput = () => { p[inp.dataset.f] = inp.value; if (inp.dataset.f === 'k') p.own = true; edited(); }));
    $('button', el).onclick = () => { const t = S.cur.t; t.rows = t.rows.filter((r) => r !== p); if (!t.rows.length) t.rows.push({ k: '', v: '' }); paintRows(); edited(); };
    return el;
  }
  function tabTest(el) {
    syncRows(); const t = S.cur.t;
    el.innerHTML = `<h3 style="margin-top:0">Test parameters (ctx.params)</h3><div id="kvs"></div><div class="row"><button class="ghost sm" id="addp">+ parameter</button><select id="fmt">${FORMATS.map((x) => `<option ${x === t.fmt ? 'selected' : ''}>${x}</option>`).join('')}</select><button id="go">Run ▶ <small style="opacity:.8">Ctrl+Enter</small></button></div>
      <div class="out" id="out">${t.last ? '' : '<span class="note">Runs your current code (saved or not) with these parameters.</span>'}</div><div id="urls">${urls()}</div>`;
    paintRows(); $('#addp').onclick = () => { t.rows.push({ k: '', v: '', own: true }); paintRows(); edited(); };
    $('#fmt').onchange = (e) => { t.fmt = e.target.value; edited(); }; $('#go').onclick = runTest;
    if (t.last) paintOut(t.last); wireUrls();
  }
  function urls() {
    const c = S.cur, ext = c.t.fmt, u = urlFor(ext), pub = c.settings.public;
    const curl = `curl ${pub ? '' : '-H "Authorization: Bearer $HCF_KEY" '}-o out.${ext} '${u}'`;
    const img = `<img src="${u}${pub ? '' : (u.includes('?') ? '&' : '?') + 'key=hcf_pk_YOUR_PUBLISHABLE_KEY'}" alt="">`;
    const row = (id, label, text, bad) => `<div class="url"><code id="${id}" title="${esc(label)}">${esc(text)}</code><button class="ghost sm" data-copy="${id}">Copy</button></div>`;
    return `<h3>Call it</h3>${row('u1', 'GET URL', u)}${row('u2', 'curl', curl)}${row('u3', '<img> tag', img)}
      <p class="note" style="margin:6px 0 0">${c.draft ? 'Deploy first: this URL does not exist yet. ' : ''}${pub ? 'Public: anyone can call it (rate limited per IP; every call counts against your account).' : 'Private: needs your secret key (<code>?key=</code> or Bearer)' + (c.settings.publicKeyAllowed ? ', or a publishable key from its allowed origins.' : '. Enable "Allow my publishable key" to use it from a web page.')}</p>`;
  }
  const refreshUrls = () => { const h = $('#urls'); if (h) { h.innerHTML = urls(); wireUrls(); } };
  function wireUrls() { $$('[data-copy]').forEach((b) => (b.onclick = async () => { await navigator.clipboard.writeText($('#' + b.dataset.copy).textContent); b.textContent = 'Copied'; setTimeout(() => (b.textContent = 'Copy'), 1200); })); }
  async function runTest() {
    const c = S.cur; if (!c) return; const out = $('#out'); if (!out) return;
    syncRows(); out.innerHTML = '<span class="note">Running…</span>'; $('#go') && ($('#go').disabled = true); marker(0);
    try {
      const params = {}; for (const p of sent(c.t.rows)) params[p.k] = p.v;
      const r = c.t.last = await call('run', { name: c.name, source: editor.getValue(), params, format: c.t.fmt });
      if (r.claudeRemaining != null) { S.remaining = r.claudeRemaining; quota(); }
    } catch (e) { c.t.last = { ok: false, error: e.message, logs: [] }; }
    if (S.cur !== c) return; // it is there when you come back to that worker
    const r = c.t.last; if (!r.ok && r.line) marker(r.line, r.error);
    paintOut(r); $('#go') && ($('#go').disabled = false);
  }
  function paintOut(r) {
    const out = $('#out'); if (!out) return;
    const logs = (r.logs || []).length ? `<pre>${esc(r.logs.join('\n'))}</pre>` : '';
    if (!r.ok) { out.innerHTML = `<div class="bad"><b>${esc(r.code === 'claude_quota' ? 'Claude limit reached' : 'Error')}</b>${r.line ? ` · <a href="#" id="jmp">line ${r.line}</a>` : ''}<br>${esc(r.error)}</div>${logs}<div class="meta"><span>${r.ms ?? '?'} ms</span>${r.cpuMs != null ? `<span>${r.cpuMs} ms CPU</span>` : ''}</div>`; $('#jmp')?.addEventListener('click', (e) => { e.preventDefault(); editor.revealLineInCenter(r.line); editor.setPosition({ lineNumber: r.line, column: 1 }); editor.focus(); }); return; }
    const src = `data:${r.type};base64,${r.data}`;
    out.innerHTML = (r.type.startsWith('video') ? `<video src="${src}" controls autoplay loop muted playsinline></video>` : `<img src="${src}" alt="result">`) + `<div class="meta"><span class="ok">${r.ms} ms</span><span>${r.cpuMs} ms CPU</span><span>${kb(r.bytes)}</span>${r.width ? `<span>${r.width}×${r.height}</span>` : ''}<span>${esc(r.type)}</span></div>${logs}`;
  }

  // Ask Claude
  function tabAsk(el) {
    el.innerHTML = `<p class="note" style="margin-top:0">Describe the worker you want, or what to change. Claude writes TypeScript against the <code>Ctx</code> types. Counts as one of your <b>${S.perDay} Claude calls a day</b> (${S.remaining} left).</p>
      <textarea id="ask" placeholder="e.g. A Open Graph card with the title from ?title= on a dark gradient, and a small footer with my handle"></textarea>
      <label class="chk"><input type="checkbox" id="ctxc" checked><span>Use the current code as context (edit it)</span></label>
      <div class="row"><button id="send">Ask Claude</button><button class="ghost" id="apply" hidden>Apply to editor</button></div><pre id="aout" ${S.askOut ? '' : 'hidden'}>${esc(S.askOut)}</pre>`;
    const apply = $('#apply'); const code = () => (S.askOut.match(/```(?:ts|typescript)?\n([\s\S]*?)```/) || S.askOut.match(/```(?:ts|typescript)?\n([\s\S]*)$/) || [])[1];
    if (code()) apply.hidden = false;
    apply.onclick = () => { const x = code(); if (x) { put(x.trimEnd() + '\n'); flash('Applied. Review, Run, then Deploy.'); } };
    $('#send').onclick = async () => {
      const request = $('#ask').value.trim(); if (request.length < 3) return;
      S.askOut = ''; const o = $('#aout'); o.hidden = false; o.textContent = 'Asking Claude…'; apply.hidden = true; $('#send').disabled = true;
      try {
        const r = await fetch('/api/workers', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'assist', request, source: $('#ctxc').checked ? editor.getValue() : '' }) });
        if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Request failed'); }
        const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '';
        for (;;) {
          const { value, done } = await rd.read(); if (done) break; buf += dec.decode(value, { stream: true });
          const lines = buf.split('\n'); buf = lines.pop();
          for (const l of lines) { if (!l) continue; const m = JSON.parse(l); if (m.d) { S.askOut += m.d; o.textContent = S.askOut; o.scrollTop = o.scrollHeight; } if (m.error) throw new Error(m.error); if (m.remaining != null) { S.remaining = m.remaining; quota(); } }
        }
        if (code()) apply.hidden = false;
      } catch (e) { o.textContent = (S.askOut ? S.askOut + '\n\n' : '') + 'Error: ' + e.message; }
      $('#send').disabled = false;
    };
  }

  // Settings
  function tabSettings(el) {
    const c = S.cur, s = c.settings;
    el.innerHTML = `<label class="chk"><input type="checkbox" id="s-in" ${s.cache === 'input' ? 'checked' : ''}><span>Cache forever per input<small>Each distinct set of parameters is rendered once and stored (results up to ~300 KB). Great for Claude workers: the same prompt never costs another call.</small></span></label>
      <label class="chk"><input type="checkbox" id="s-fo" ${s.cache === 'forever' ? 'checked' : ''}><span>Cache forever (ignore input)<small>One result per version, whatever the parameters. Deploying a new version starts fresh.</small></span></label>
      <label class="chk"><input type="checkbox" id="s-pub" ${s.public ? 'checked' : ''}><span>Public<small>Anyone with the URL can call it (rate limited per IP). Private workers need your secret key.</small></span></label>
      <label class="chk"><input type="checkbox" id="s-pk" ${s.publicKeyAllowed ? 'checked' : ''}><span>Allow my publishable key<small>Lets a browser call this private worker with an <code>hcf_pk_…</code> key from its allowed origins (<a href="/dashboard">manage keys</a>).</small></span></label>
      <p class="note">${c.draft ? 'Settings are saved with the first deploy.' : '<button class="ghost sm" id="s-save">Save settings</button> <span id="s-msg"></span>'}</p>
      <p class="note">Cached responses are sent with <code>cache-control: public, max-age=31536000, immutable</code>, so browsers and CDNs keep them. After deploying a change, add a new query value (for example <code>&amp;v=2</code>) to bypass copies that are already out there.</p>`;
    const sync = () => { s.cache = $('#s-in').checked ? 'input' : $('#s-fo').checked ? 'forever' : 'none'; s.public = $('#s-pub').checked; s.publicKeyAllowed = $('#s-pk').checked; const d = $('#dot'); if (d) d.hidden = !dirty(); };
    $('#s-in').onchange = () => { if ($('#s-in').checked) $('#s-fo').checked = false; sync(); }; $('#s-fo').onchange = () => { if ($('#s-fo').checked) $('#s-in').checked = false; sync(); };
    $('#s-pub').onchange = sync; $('#s-pk').onchange = sync;
    $('#s-save')?.addEventListener('click', async () => { try { sync(); const r = await call('settings', { name: c.name, settings: s }); c.baseSettings = JSON.stringify(r.settings); S.workers = (await call('list')).workers; side(); $('#s-msg').innerHTML = '<span class="ok">Saved</span>'; const d = $('#dot'); if (d) d.hidden = !dirty(); } catch (e) { $('#s-msg').innerHTML = `<span class="bad">${esc(e.message)}</span>`; } });
  }

  // Secrets
  async function tabSecrets(el) {
    const c = S.cur;
    if (c.draft) { el.innerHTML = '<p class="note">Deploy the worker first, then add secrets. Read them in code with <code>ctx.secrets.get("NAME")</code>.</p>'; return; }
    const list = async () => { const j = await call('secrets', undefined, '&name=' + encodeURIComponent(c.name)); $('#sl').innerHTML = j.secrets.map((x) => `<tr><td><code>${esc(x.name)}</code></td><td class="note">••••••••</td><td class="note">${ago(x.updatedAt)}</td><td class="n"><button class="danger sm" data-d="${esc(x.name)}">Delete</button></td></tr>`).join('') || '<tr><td colspan="4" class="empty">No secrets.</td></tr>'; $$('[data-d]', $('#sl')).forEach((b) => (b.onclick = async () => { if (!confirm('Delete ' + b.dataset.d + '?')) return; await call('secret_delete', { name: c.name, secret: b.dataset.d }); list(); })); };
    el.innerHTML = `<p class="note" style="margin-top:0">Write-only: values are encrypted and never shown again. Read in code with <code>ctx.secrets.get('NAME')</code>. Set <code>ANTHROPIC_API_KEY</code> to use your own key for <code>ctx.claude</code> (no daily limit). Saving an existing name rotates it.</p>
      <table><tbody id="sl"></tbody></table>
      <form id="sf" class="row" style="margin-top:10px"><input id="sn" placeholder="NAME" style="width:130px;text-transform:uppercase" maxlength="40" autocomplete="off" spellcheck="false"><input id="sv" type="password" placeholder="value" style="flex:1;min-width:100px" autocomplete="new-password"><button>Save</button></form><div id="sm" class="note"></div>`;
    $('#sf').onsubmit = async (e) => { e.preventDefault(); try { await call('secret_set', { name: c.name, secret: $('#sn').value, value: $('#sv').value }); $('#sv').value = ''; $('#sn').value = ''; $('#sm').innerHTML = '<span class="ok">Saved.</span>'; list(); } catch (er) { $('#sm').innerHTML = `<span class="bad">${esc(er.message)}</span>`; } };
    list().catch((e) => ($('#sl').innerHTML = `<tr><td class="bad">${esc(e.message)}</td></tr>`));
  }

  // Versions
  function tabVersions(el) {
    const c = S.cur;
    if (c.draft) { el.innerHTML = '<p class="note">Versions appear after the first deploy. The last 10 are kept.</p>'; return; }
    el.innerHTML = `<p class="note" style="margin-top:0">The last 10 versions. Rollback deploys an old version as a <b>new</b> version.</p><table><tbody>${c.versions.map((v) => `<tr><td>v${v.version}${v.version === c.version ? ' <span class="pill">live</span>' : ''}</td><td class="note">${ago(v.at)}<br>${esc(v.note || '')}</td><td class="n"><button class="ghost sm" data-v="${v.version}" data-a="view">View</button> ${v.version === c.version ? '' : `<button class="ghost sm" data-v="${v.version}" data-a="rb">Rollback</button>`}</td></tr>`).join('')}</tbody></table>`;
    $$('[data-v]', el).forEach((b) => (b.onclick = async () => {
      const v = +b.dataset.v;
      try {
        if (b.dataset.a === 'view') { const j = await call('version', undefined, `&name=${encodeURIComponent(c.name)}&version=${v}`); if (S.cur !== c) return; put(j.source); flash(`Showing v${v} in the editor (not deployed). Deploy to make it a new version.`); }
        else if (confirm(`Roll back to v${v}? This creates v${c.version + 1} with that code.`)) { await call('rollback', { name: c.name, version: v }); const w = await latest(c); if (S.cur === c) { put(w.source); c.base = editor.getValue(); marker(0); syncRows(); } redraw(c); flash('Rolled back.'); }
      } catch (e) { flash(e.message, true); }
    }));
  }

  // Logs
  async function tabLogs(el) {
    const c = S.cur;
    if (c.draft) { el.innerHTML = '<p class="note">No runs yet.</p>'; return; }
    el.innerHTML = '<p class="note">Loading…</p>';
    try {
      const j = await call('logs', undefined, '&name=' + encodeURIComponent(c.name));
      el.innerHTML = `<p class="note" style="margin-top:0">Last ${j.logs.length} of 50 runs. Parameter names only, never values.</p><div class="scroll"><table><thead><tr><th>When</th><th>Status</th><th class="n">ms</th><th>Cache</th><th>By</th></tr></thead><tbody>${j.logs.map((l, i) => `<tr class="lr" data-i="${i}"><td>${ago(l.t)}</td><td class="${l.status < 400 ? 'ok' : 'bad'}">${l.status}</td><td class="n">${l.ms}</td><td>${esc(l.cache)}</td><td>${esc(l.by)}</td></tr><tr hidden id="ld${i}"><td colspan="5" class="note">v${l.version} .${esc(l.ext)} · params: ${esc((l.params || []).join(', ') || 'none')}${l.bytes ? ' · ' + kb(l.bytes) : ''}${l.error ? `<br><span class="bad">${esc(l.error)}${l.line ? ' (line ' + l.line + ')' : ''}</span>` : ''}${(l.logs || []).length ? `<pre>${esc(l.logs.join('\n'))}</pre>` : ''}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">No runs yet.</td></tr>'}</tbody></table></div><button class="ghost sm" id="rl" style="margin-top:8px">Refresh</button>`;
      $$('.lr', el).forEach((r) => (r.onclick = () => { const d = $('#ld' + r.dataset.i); d.hidden = !d.hidden; })); $('#rl').onclick = () => tabLogs(el);
    } catch (e) { el.innerHTML = `<p class="bad">${esc(e.message)}</p>`; }
  }

  side(); toolbar(); quota();
  $('#panel').innerHTML = '<p class="note">Select a worker on the left, or press <b>+ New</b> to start from a template (try <b>Claude one-shot</b>).</p>';
  const wanted = new URLSearchParams(location.search).get('open'); // /dashboard?open=<name>#workers: where a fork from the Foundry lands
  if (wanted && S.workers.some((w) => w.name === wanted)) { history.replaceState(null, '', location.pathname + location.hash); await openWorker(wanted); }
  else if (!S.workers.length) newMenu();
  return { editor, monaco, state: S, openDraft, openWorker };
}
