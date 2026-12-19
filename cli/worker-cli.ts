// `hcf login | logout | whoami | worker ... | secret ...`: manage Workers from the terminal.
// The credential is a SECRET key (hcf_...) that has been claimed by your account; it lives in ~/.config/hcf/config.json (mode 0600).
import { parseArgs } from 'node:util';
import { homedir } from 'node:os';
import { join, basename } from 'node:path';
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync, chmodSync } from 'node:fs';

const DEFAULT_SERVER = 'https://htmlcsstoimage.app';
const dir = () => join(process.env.XDG_CONFIG_HOME || join(homedir(), '.config'), 'hcf');
const cfgPath = () => join(dir(), 'config.json');
type Cfg = { server?: string; key?: string };
const readCfg = (): Cfg => { try { return JSON.parse(readFileSync(cfgPath(), 'utf8')); } catch { return {}; } };
const writeCfg = (c: Cfg) => { mkdirSync(dir(), { recursive: true }); writeFileSync(cfgPath(), JSON.stringify(c, null, 2) + '\n', { mode: 0o600 }); try { chmodSync(cfgPath(), 0o600); } catch {} };
const die = (m: string): never => { console.error('error: ' + m); process.exit(1); };

const OPTS = {
  server: { type: 'string' }, key: { type: 'string' }, stdin: { type: 'boolean' }, name: { type: 'string' }, public: { type: 'boolean' }, private: { type: 'boolean' },
  cache: { type: 'string' }, pk: { type: 'boolean' }, 'no-pk': { type: 'boolean' }, note: { type: 'string' }, template: { type: 'string', short: 't' }, out: { type: 'string', short: 'o' },
  param: { type: 'string', short: 'p', multiple: true }, title: { type: 'string' }, description: { type: 'string' }, tags: { type: 'string' }, version: { type: 'string' }, format: { type: 'string' }, file: { type: 'string', short: 'f' }, yes: { type: 'boolean', short: 'y' }, json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' },
} as const;

export const WORKER_HELP = `hcf worker: TypeScript functions that make images, GIFs and video when their URL is called

  hcf login [--server URL] [--key hcf_...|--stdin]   save a secret key (no --key: make one and claim it in your browser)
  hcf logout | hcf whoami

  hcf worker new <name> [-t oneshot|hello|repo]      write <name>.ts from a template
  hcf worker ls                                      your workers
  hcf worker deploy <file.ts> [--name n] [--public|--private] [--cache none|input|forever] [--pk|--no-pk] [--note text]
  hcf worker run <name> [-p k=v ...] [-o out.png] [--format png|gif|mp4|webm|svg] [-f draft.ts]
  hcf worker logs <name> [--json]                    last 50 runs (parameter names only)
  hcf worker rm <name> [--yes]
  hcf worker fork <handle>/<name> [--name x]         copy a shared worker from the Foundry into your account (private; secrets are never copied)
  hcf worker share <name> --title T --description D [--tags a,b] [--version n]
                                                     share a deployed version in the Foundry (reviewed by hand before it is listed)
  hcf worker types                                   print the Ctx type declarations (put them next to your .ts for editor IntelliSense)

  hcf secret set <worker> NAME [--stdin]             value comes from stdin or a hidden prompt, never from arguments
  hcf secret ls <worker> | hcf secret rm <worker> NAME

Environment: HCF_KEY and HCF_SERVER override the saved login. Workers live at <server>/w/<you>/<name>.png
`;

function creds(a: any) {
  const c = readCfg();
  const server = String(a.server || process.env.HCF_SERVER || c.server || DEFAULT_SERVER).replace(/\/$/, '');
  const key = String(a.key || process.env.HCF_KEY || c.key || '');
  return { server, key };
}
async function api(a: any, action: string, body?: any, qs = ''): Promise<any> {
  const { server, key } = creds(a);
  if (!key) die('not logged in. Run: hcf login');
  const r = await fetch(body === undefined ? `${server}/api/workers?action=${action}${qs}` : `${server}/api/workers`, {
    method: body === undefined ? 'GET' : 'POST', headers: { authorization: 'Bearer ' + key, ...(body === undefined ? {} : { 'content-type': 'application/json' }) }, body: body === undefined ? undefined : JSON.stringify({ action, ...body }),
  });
  const j: any = await r.json().catch(() => ({ error: `unexpected response (HTTP ${r.status})` }));
  if (!r.ok) { const e: any = new Error(j.error || `HTTP ${r.status}`); e.body = j; throw e; }
  return j;
}

/** Reads a secret without echoing it: piped stdin, or a hidden prompt on a TTY. */
async function readSecret(prompt: string, fromStdin: boolean): Promise<string> {
  if (fromStdin || !process.stdin.isTTY) { const chunks: Buffer[] = []; for await (const c of process.stdin) chunks.push(c as Buffer); return Buffer.concat(chunks).toString('utf8').replace(/\r?\n$/, ''); }
  process.stderr.write(prompt);
  return new Promise((ok) => {
    let v = ''; process.stdin.setRawMode(true); process.stdin.resume(); process.stdin.setEncoding('utf8');
    const on = (ch: string) => {
      for (const c of ch) {
        if (c === '\r' || c === '\n') { process.stdin.setRawMode(false); process.stdin.pause(); process.stdin.off('data', on); process.stderr.write('\n'); return ok(v); }
        if (c === '\u0003') { process.stdin.setRawMode(false); process.stderr.write('\n'); process.exit(130); }
        if (c === '\u007f' || c === '\b') v = v.slice(0, -1); else v += c;
      }
    };
    process.stdin.on('data', on);
  });
}

const table = (rows: string[][]) => { const w = rows[0].map((_, i) => Math.max(...rows.map((r) => String(r[i]).length))); return rows.map((r) => r.map((c, i) => String(c).padEnd(w[i])).join('  ').trimEnd()).join('\n'); };
const ago = (t: number) => { const s = Math.max(1, Math.round((Date.now() - t) / 1000)); return s < 90 ? s + 's' : s < 5400 ? Math.round(s / 60) + 'm' : s < 129600 ? Math.round(s / 3600) + 'h' : Math.round(s / 86400) + 'd'; };

export async function workerMain(argv: string[]): Promise<void> {
  const { values: a, positionals: pos } = parseArgs({ args: argv, options: OPTS, allowPositionals: true, strict: false }) as any;
  const [cmd, sub, arg1, arg2] = pos;
  if (a.help || cmd === 'help' || (!sub && cmd !== 'login' && cmd !== 'logout' && cmd !== 'whoami')) { console.log(WORKER_HELP); return; }

  if (cmd === 'logout') { const c = readCfg(); delete c.key; if (Object.keys(c).length) writeCfg(c); else if (existsSync(cfgPath())) rmSync(cfgPath()); return console.log('logged out'); }
  if (cmd === 'whoami') { const j = await api(a, 'whoami'); return console.log(`${j.handle} on ${creds(a).server} · Claude calls left today: ${j.claudeRemaining}/${j.claudePerDay}`); }
  if (cmd === 'login') {
    const { server } = creds(a);
    let key = String(a.key || '');
    if (a.stdin) key = (await readSecret('', true)).trim();
    if (!key) {
      const r = await fetch(server + '/api/keys', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'secret' }) });
      const j: any = await r.json().catch(() => ({}));
      if (!r.ok || !j.key) die(j.error || 'could not create a key (HTTP ' + r.status + ')');
      key = j.key;
      writeCfg({ ...readCfg(), server, key });
      console.log(`\nOpen this link, sign in with GitHub or Google, and your new key is attached to your account:\n\n  ${j.claimUrl}\n\nWaiting for you (Ctrl+C to stop; the key is already saved, you can claim it later in the dashboard)...`);
      for (let i = 0; i < 80; i++) {
        await new Promise((ok) => setTimeout(ok, 3000));
        const w = await fetch(`${server}/api/workers?action=whoami`, { headers: { authorization: 'Bearer ' + key } });
        if (w.ok) { const info: any = await w.json(); return console.log(`\nlogged in as ${info.handle}. Try: hcf worker new hello -t hello && hcf worker deploy hello.ts`); }
      }
      return die('timed out waiting for the claim. Open the link above, then run: hcf whoami');
    }
    if (key.startsWith('hcf_pk_')) die('that is a publishable key. Workers are managed with a secret key (hcf_...).');
    const w = await fetch(`${server}/api/workers?action=whoami`, { headers: { authorization: 'Bearer ' + key } });
    const info: any = await w.json().catch(() => ({}));
    if (!w.ok) die(info.error || 'that key was not accepted');
    writeCfg({ ...readCfg(), server, key });
    return console.log(`logged in as ${info.handle} (${server})`);
  }

  try {
    if (cmd === 'worker') {
      if (sub === 'types') { const { CTX_DTS } = await import('../lib/workers/types.js'); return void process.stdout.write(CTX_DTS); }
      if (sub === 'new') {
        const name = String(arg1 || ''); if (!/^[a-z0-9][a-z0-9-]{0,38}$/.test(name)) die('usage: hcf worker new <name>   (lowercase letters, digits, dashes)');
        const { TEMPLATES } = await import('../lib/workers/templates.js');
        const t = (TEMPLATES as any)[a.template || 'hello']; if (!t) die(`unknown template "${a.template}". Choose: ${Object.keys(TEMPLATES).join(', ')}`);
        const file = a.out || `${name}.ts`; if (existsSync(file) && !a.yes) die(`${file} exists (use --yes to overwrite)`);
        writeFileSync(file, t.source);
        return console.log(`wrote ${file}. Deploy it with: hcf worker deploy ${file}${t.settings.cache !== 'none' ? ` --cache ${t.settings.cache}` : ''}${t.settings.public ? ' --public' : ''}`);
      }
      if (sub === 'fork') {
        const m = String(arg1 || '').toLowerCase().replace(/^.*\/foundry\//, '').match(/^@?([a-z0-9][a-z0-9-]*)\/([a-z0-9][a-z0-9-]*)$/);
        if (!m) die('usage: hcf worker fork <handle>/<name> [--name x]   (browse them at ' + creds(a).server + '/foundry)');
        const j = await api(a, 'foundry_fork', { handle: m[1], name: m[2], ...(a.name ? { as: String(a.name) } : {}) });
        console.log(`forked ${j.forkedFrom} as ${j.name} v${j.version} (private)\n${j.url}.png\nedit it: ${j.ide}`);
        if (j.secrets?.length) console.log(`it expects secrets (values are never shared): ${j.secrets.join(', ')}\n  set yours with: hcf secret set ${j.name} ${j.secrets[0]}`);
        return;
      }
      if (sub === 'share') {
        const name = String(arg1 || ''); if (!name || !a.title) die('usage: hcf worker share <name> --title "..." --description "..." [--tags a,b] [--version n]');
        const j = await api(a, 'foundry_share', { name, title: String(a.title), description: String(a.description || ''), tags: a.tags ? String(a.tags) : [], ...(a.version ? { version: Number(a.version) } : {}) });
        console.log(`${j.duplicate ? 'already submitted' : 'submitted for review'}: ${j.status}\n${j.note}`);
        if (j.secrets?.length) console.log('expects secrets (names only are shared): ' + j.secrets.join(', '));
        return;
      }
      if (sub === 'ls') {
        const j = await api(a, 'list');
        if (!j.workers.length) return console.log('no workers yet. Try: hcf worker new hello -t hello');
        console.log(table([['NAME', 'VER', 'ACCESS', 'CACHE', 'UPDATED', 'URL'], ...j.workers.map((w: any) => [w.name, 'v' + w.version, w.settings.public ? 'public' : 'private' + (w.settings.publicKeyAllowed ? '+pk' : ''), w.settings.cache, ago(w.updated), w.url + '.png' + (w.forkedFrom ? '  (fork of ' + w.forkedFrom + ')' : '')])]));
        return console.log(`\nClaude calls left today: ${j.claudeRemaining}/${j.claudePerDay}`);
      }
      if (sub === 'deploy') {
        const file = String(arg1 || ''); if (!file || !existsSync(file)) die('usage: hcf worker deploy <file.ts> [--name n] [--public] [--cache none|input|forever]');
        const name = String(a.name || basename(file).replace(/\.[tj]s$/, '')).toLowerCase();
        const settings: any = {};
        if (a.public) settings.public = true; if (a.private) settings.public = false;
        if (a.cache) { if (!['none', 'input', 'forever'].includes(a.cache)) die('--cache must be none, input or forever'); settings.cache = a.cache; }
        if (a.pk) settings.publicKeyAllowed = true; if (a['no-pk']) settings.publicKeyAllowed = false;
        const source = readFileSync(file, 'utf8');
        try {
          const j = await api(a, 'deploy', { name, source, settings, note: a.note });
          return console.log(`${j.created ? 'created' : 'deployed'} ${j.name} v${j.version}  (${j.settings.public ? 'public' : 'private'}, cache ${j.settings.cache}${j.settings.publicKeyAllowed ? ', publishable key allowed' : ''})\n${j.url}.png`);
        } catch (e: any) {
          if (e.body?.line) { const lines = source.split('\n'); console.error(`${file}:${e.body.line}:${e.body.column ?? 1}  ${e.message}\n  ${e.body.line} | ${lines[e.body.line - 1] ?? ''}`); process.exit(1); }
          throw e;
        }
      }
      if (sub === 'logs') {
        const j = await api(a, 'logs', undefined, '&name=' + encodeURIComponent(String(arg1 || '')));
        if (a.json) return console.log(JSON.stringify(j.logs, null, 2));
        if (!j.logs.length) return console.log('no runs yet');
        for (const l of j.logs.slice().reverse()) {
          console.log(`${new Date(l.t).toISOString()}  ${l.status}  ${String(l.ms).padStart(5)} ms  ${String(l.cache).padEnd(10)} v${l.version} .${l.ext} by ${l.by}  params: ${(l.params || []).join(',') || '-'}${l.bytes ? '  ' + l.bytes + ' B' : ''}`);
          if (l.error) console.log(`    error${l.line ? ' (line ' + l.line + ')' : ''}: ${l.error}`);
          for (const line of l.logs || []) console.log('    | ' + line);
        }
        return;
      }
      if (sub === 'rm') {
        const name = String(arg1 || ''); if (!name) die('usage: hcf worker rm <name>');
        if (!a.yes) { if (!process.stdin.isTTY) die('add --yes to delete without asking'); const v = await readSecret(`Delete "${name}" with its secrets, versions and logs? Type its name to confirm: `, false); if (v !== name) die('cancelled'); }
        await api(a, 'delete', { name }); return console.log('deleted ' + name);
      }
      if (sub === 'run') {
        const name = String(arg1 || ''); if (!name && !a.file) die('usage: hcf worker run <name> [-p k=v ...] [-o out.png]');
        const params: Record<string, string> = {};
        for (const kv of a.param ?? []) { const i = String(kv).indexOf('='); if (i < 1) die(`expected key=value, got "${kv}"`); params[kv.slice(0, i)] = kv.slice(i + 1); }
        const format = a.format || String(a.out || '').match(/\.(png|gif|mp4|webm|svg)$/i)?.[1]?.toLowerCase() || 'png';
        const out = a.out || `${name || 'worker'}.${format}`;
        if (a.file) {
          const j = await api(a, 'run', { name: name || 'draft', source: readFileSync(a.file, 'utf8'), params, format });
          for (const l of j.logs || []) console.error('| ' + l);
          if (!j.ok) { console.error(`${a.file}${j.line ? ':' + j.line : ''}  ${j.error}`); process.exit(1); }
          writeFileSync(out, Buffer.from(j.data, 'base64')); return console.error(`wrote ${out} (${j.bytes} B, ${j.type}, ${j.ms} ms, ${j.cpuMs} ms CPU)`);
        }
        const { server, key } = creds(a); const who = await api(a, 'whoami');
        const t0 = Date.now(); const qs = new URLSearchParams(params).toString();
        const r = await fetch(`${server}/w/${who.handle}/${name}.${format}${qs ? '?' + qs : ''}`, { headers: { authorization: 'Bearer ' + key } });
        if (!r.ok) { const j: any = await r.json().catch(() => ({})); for (const l of j.logs || []) console.error('| ' + l); die(`${j.error || 'HTTP ' + r.status}${j.line ? ' (line ' + j.line + ')' : ''}`); }
        const buf = Buffer.from(await r.arrayBuffer());
        if (out === '-') return void process.stdout.write(buf);
        writeFileSync(out, buf);
        return console.error(`wrote ${out} (${buf.length} B, ${r.headers.get('content-type')}, ${Date.now() - t0} ms, x-cache: ${r.headers.get('x-cache') ?? 'none'}${r.headers.get('x-claude-remaining') ? ', Claude calls left: ' + r.headers.get('x-claude-remaining') : ''})`);
      }
    }
    if (cmd === 'secret') {
      const worker = String(arg1 || '');
      if (sub === 'ls') { const j = await api(a, 'secrets', undefined, '&name=' + encodeURIComponent(worker)); return console.log(j.secrets.length ? table([['NAME', 'UPDATED'], ...j.secrets.map((s: any) => [s.name, ago(s.updatedAt) + ' ago'])]) : 'no secrets'); }
      const name = String(arg2 || '').toUpperCase();
      if (!worker || !name) die('usage: hcf secret set|rm <worker> NAME [--stdin]');
      if (sub === 'rm') { await api(a, 'secret_delete', { name: worker, secret: name }); return console.log(`removed ${name}`); }
      if (sub === 'set') {
        const value = await readSecret(`Value for ${name} (hidden): `, !!a.stdin);
        if (!value) die('empty value');
        await api(a, 'secret_set', { name: worker, secret: name, value }); return console.log(`saved ${name} on ${worker} (encrypted; it is never shown again)`);
      }
    }
  } catch (e: any) { die(e.message); }
  console.log(WORKER_HELP);
}
