import { parseArgs } from 'node:util';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const VERSION: string = (() => { try { return require('../package.json').version; } catch { return require('./package.json').version; } })();

const HELP = `@davidkit/hcf ${VERSION}: free HTML & CSS to image

USAGE
  npx @davidkit/hcf <command> [options]

COMMANDS
  serve                 Run the whole app (site, API, MCP server, dashboard) on this machine
  setup                 Print systemd + Caddy/nginx config to run it on your own box
  convert <file|->      Convert an HTML file (or stdin) to an image
  card <url>            Make a browser-window preview card of a public web page
  template <id> [k=v…]  Render a built-in template, e.g.  template pr-banner title="Ship it"
  templates             List built-in templates and their variables
  login | worker | secret   Workers: TypeScript that renders on request (hcf worker --help)

SERVE OPTIONS
  -p, --port <n>        Port (default 3000, or $PORT)
      --host <addr>     Bind address (default 127.0.0.1, or $HOST). Use 0.0.0.0 to accept remote connections
      --domain <name>   Public domain, e.g. img.example.com. Sets absolute URLs, OAuth redirects and cookies
      --cert <file>     TLS certificate (PEM)   \\ serve HTTPS directly; otherwise put a
      --key <file>      TLS private key (PEM)   / reverse proxy (see: setup) in front
  Optional env: UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN (rate limits, keys, templates, history),
                SESSION_SECRET, GITHUB_CLIENT_ID/SECRET, GOOGLE_CLIENT_ID/SECRET (dashboard sign-in).
                Without Redis there are no limits at all.

IMAGE OPTIONS (convert, card, template)
  -o, --out <file>      Output file (default: out.<format>; '-' writes to stdout)
      --width <px>      Default 1200 (card/template use their own defaults)
      --height <px>
      --scale <n>       Pixel ratio, PNG only (default 1)
      --format <fmt>    png | svg | gif | mp4 | webm (svg = PNG embedded in an SVG; default: from the -o extension, else png)
      --css <file>      Extra stylesheet (convert)
      --bg <color>      Background color
      --theme <t>       dark | light (card)
      --fps <n> --frames <n>   GIF speed / frame count (use {{t}} placeholders)

EXAMPLES
  npx @davidkit/hcf serve --port 8080
  npx @davidkit/hcf serve --host 0.0.0.0 --domain img.example.com
  npx @davidkit/hcf setup --domain img.example.com
  npx @davidkit/hcf convert card.html -o card.png --width 1200 --height 630
  echo '<h1>Hi</h1>' | npx @davidkit/hcf convert - -o hi.png
  npx @davidkit/hcf card https://github.com/daretodave/htmlcsstoimage-free -o card.png
  npx @davidkit/hcf template pr-banner title="Add dark mode" repo=acme/web number=42 -o pr.png
`;

const opts = {
  port: { type: 'string', short: 'p' }, host: { type: 'string' }, domain: { type: 'string' }, cert: { type: 'string' }, key: { type: 'string' },
  out: { type: 'string', short: 'o' }, width: { type: 'string' }, height: { type: 'string' }, scale: { type: 'string' }, format: { type: 'string' },
  css: { type: 'string' }, bg: { type: 'string' }, theme: { type: 'string' }, fps: { type: 'string' }, frames: { type: 'string' },
  help: { type: 'boolean', short: 'h' }, version: { type: 'boolean', short: 'v' },
} as const;

const die = (m: string): never => { console.error('error: ' + m); process.exit(1); };

async function output(body: Buffer, type: string, a: any, fallbackExt: string) {
  const ext = type.includes('svg') ? 'svg' : type.includes('gif') ? 'gif' : type.includes('mp4') ? 'mp4' : type.includes('webm') ? 'webm' : 'png';
  const out = a.out ?? `out.${ext || fallbackExt}`;
  if (out === '-') { process.stdout.write(body); return; }
  writeFileSync(out, body);
  console.error(`wrote ${out} (${(body.length / 1024).toFixed(1)} KB, ${type})`);
}
const formatOf = (a: any): string => a.format ?? (a.out?.match(/\.(svg|gif|png|mp4|webm)$/i)?.[1]?.toLowerCase() ?? 'png');
const num = (v?: string) => (v ? Number(v) : undefined);

async function main() {
  if (['login', 'logout', 'whoami', 'worker', 'secret'].includes(process.argv[2])) { const { workerMain } = await import('./worker-cli.js'); return workerMain(process.argv.slice(2)); }
  const { values: a, positionals: pos } = parseArgs({ options: opts, allowPositionals: true, strict: false }) as any;
  if (a.version) return console.log(VERSION);
  const cmd = pos[0];
  if (!cmd || a.help || cmd === 'help') return console.log(HELP);

  if (cmd === 'serve') {
    const { startServer } = await import('./serve.js');
    return void (await startServer({ port: num(a.port), host: a.host, domain: a.domain, cert: a.cert, key: a.key }).catch((e) => die(e.code === 'EADDRINUSE' ? `port ${a.port ?? 3000} is already in use (try --port)` : e.message)));
  }
  if (cmd === 'setup') {
    const domain = a.domain ?? 'img.example.com', port = a.port ?? '3000';
    return console.log(`# 1) Run it (systemd): /etc/systemd/system/htmlcsstoimage-free.service
[Unit]
Description=htmlcsstoimage-free
After=network.target

[Service]
ExecStart=/usr/bin/env npx --yes @davidkit/hcf serve --port ${port} --domain ${domain}
Environment=HOST=127.0.0.1
# Optional: rate limits, keys, templates, dashboard history
# Environment=UPSTASH_REDIS_REST_URL=...
# Environment=UPSTASH_REDIS_REST_TOKEN=...
# Environment=SESSION_SECRET=<random 32+ chars>
Restart=always
User=www-data

[Install]
WantedBy=multi-user.target

#    sudo systemctl daemon-reload && sudo systemctl enable --now htmlcsstoimage-free

# 2a) HTTPS with Caddy (automatic certificates): /etc/caddy/Caddyfile
${domain} {
    reverse_proxy 127.0.0.1:${port}
}

# 2b) or nginx (add certbot for TLS): /etc/nginx/sites-available/${domain}
server {
    server_name ${domain};
    client_max_body_size 1m;
    location / {
        proxy_pass http://127.0.0.1:${port};
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

# 3) Point DNS: an A/AAAA record for ${domain} -> this machine's IP.
# Check:  curl https://${domain}/healthz
# OAuth callbacks (if you enable sign-in): https://${domain}/api/auth/github/callback and .../google/callback
`);
  }
  if (cmd === 'templates') {
    const { GALLERY } = await import('../lib/templates.js');
    for (const [id, t] of Object.entries(GALLERY)) console.log(`${id}  (${t.width}x${t.height})  ${t.description}\n    ${Object.entries(t.vars ?? {}).map(([k, v]) => `${k}="${v}"`).join('  ')}\n`);
    return;
  }

  const { renderImage } = await import('../lib/render.js');
  const common = { width: num(a.width), height: num(a.height), scale: num(a.scale), background: a.bg, format: formatOf(a), fps: num(a.fps), frameCount: num(a.frames) };
  if (cmd === 'convert') {
    const src = pos[1]; if (!src) die('usage: convert <file.html|->');
    const html = src === '-' ? readFileSync(0, 'utf8') : existsSync(src) ? readFileSync(src, 'utf8') : die(`file not found: ${src}`);
    const css = a.css ? readFileSync(a.css, 'utf8') : '';
    const { body, type } = await renderImage({ html, css, ...common, width: common.width ?? 1200 });
    return output(body, type, a, 'png');
  }
  if (cmd === 'card') {
    if (!pos[1]) die('usage: card <url>');
    const { renderLinkCard } = await import('../lib/linkcard.js');
    const target = /^https?:\/\//i.test(pos[1]) ? pos[1] : 'https://' + pos[1];
    const { body, type, info } = await renderLinkCard(target, { width: common.width ?? 1200, height: common.height ?? 630, theme: a.theme, format: common.format === 'svg' ? 'svg' : 'png', scale: common.scale ?? 1 });
    console.error(`"${info.title}"`);
    return output(body, type, a, 'png');
  }
  if (cmd === 'template') {
    const { loadTemplate, fillTemplate } = await import('../lib/templates.js');
    const t = await loadTemplate(pos[1] ?? ''); if (!t) die(`unknown template "${pos[1] ?? ''}" (see: templates)`);
    const values: Record<string, string> = {};
    for (const kv of pos.slice(2)) { const i = kv.indexOf('='); if (i < 1) die(`expected key=value, got "${kv}"`); values[kv.slice(0, i)] = kv.slice(i + 1); }
    const { body, type } = await renderImage({ html: fillTemplate(t!.html, values), css: fillTemplate(t!.css ?? '', values, true), ...common, width: common.width ?? t!.width, height: common.height ?? t!.height });
    return output(body, type, a, 'png');
  }
  die(`unknown command "${cmd}". Run with --help.`);
}
// The process ends by itself; the timer is for connections that would keep it open. Leaving at once, while the engine is still being
// compiled in the background, makes Node abort on Windows (exit code 127) when the input came from stdin.
main().then(() => { if (!['serve'].includes(process.argv[2])) setTimeout(() => process.exit(0), 400).unref(); }).catch((e) => { console.error('error: ' + (e?.message ?? e)); process.exit(1); });
