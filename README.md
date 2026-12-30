<p align="center"><img src="assets/banner.svg" alt="htmlcsstoimage-free: HTML & CSS to image, free" width="100%"></p>

<p align="center">
  <a href="https://hcf.kit.dave.blue"><img alt="Live" src="https://img.shields.io/badge/live-htmlcsstoimage.app-7c3aed?style=for-the-badge"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-ff7a59?style=for-the-badge"></a>
  <img alt="Price: $0" src="https://img.shields.io/badge/price-%240%20forever-34d399?style=for-the-badge">
</p>
<p align="center">
  <img alt="Vercel" src="https://img.shields.io/badge/deploy-Vercel-000?logo=vercel&logoColor=white">
  <img alt="Upstash" src="https://img.shields.io/badge/limits-Upstash%20Redis-00e9a3?logo=upstash&logoColor=white">
  <img alt="MCP server" src="https://img.shields.io/badge/MCP-server-8a5cf6">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-ready-3178c6?logo=typescript&logoColor=white">
  <a href="https://www.npmjs.com/package/@davidkit/hcf"><img alt="npm" src="https://img.shields.io/npm/v/@davidkit/hcf?logo=npm&color=cb3837"></a>
  <a href="https://github.com/daretodave/htmlcsstoimage-free/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/daretodave/htmlcsstoimage-free?style=flat&logo=github"></a>
  <a href="https://github.com/daretodave/htmlcsstoimage-free/commits/main"><img alt="Last commit" src="https://img.shields.io/github/last-commit/daretodave/htmlcsstoimage-free"></a>
</p>

<p align="center">
  <a href="https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fdaretodave%2Fhtmlcsstoimage-free&project-name=htmlcsstoimage-free&repository-name=htmlcsstoimage-free&demo-title=htmlcsstoimage.app&demo-description=Free%20HTML%20%26%20CSS%20to%20image%20API&demo-url=https%3A%2F%2Fhcf.kit.dave.blue&demo-image=https%3A%2F%2Fhcf.kit.dave.blue%2Fog.png"><img alt="Deploy with Vercel" src="https://vercel.com/button"></a>
  <a href="https://render.com/deploy?repo=https%3A%2F%2Fgithub.com%2Fdaretodave%2Fhtmlcsstoimage-free"><img alt="Deploy to Render" src="https://render.com/images/deploy-to-render-button.svg" height="32"></a>
  <a href="https://codespaces.new/daretodave/htmlcsstoimage-free"><img alt="Open in GitHub Codespaces" src="https://github.com/codespaces/badge.svg"></a>
</p>

<p align="center"><a href="https://sumi.kit.dave.blue"><img src="https://hcf.kit.dave.blue/sumi-live.svg" alt="Sumi dancing, with the live render count and total render time" width="560"></a></p>
<p align="center"><sub>Sumi, our renderer, dancing for every image served. The numbers are live: they refresh whenever this page loads.</sub></p>

<h3 align="center">HTML + CSS in, PNG / GIF / MP4 out.<br>No signup. No watermark. No headless browser. Free forever.</h3>

<p align="center"><img src="assets/readme/hero.gif" alt="Sumi, the renderer behind hcf, bobbing next to the words: HTML and CSS to images, GIFs and video. hcf: free forever." width="720"></p>

<p align="center">
  <a href="https://hcf.kit.dave.blue"><b>Playground</b></a> ·
  <a href="https://hcf.kit.dave.blue/foundry"><b>The Foundry</b></a> ·
  <a href="https://hcf.kit.dave.blue/templates">Templates</a> ·
  <a href="#-api">API</a> ·
  <a href="#workers">Workers</a> ·
  <a href="#-add-us-to-claude-for-epic-pr-images">Claude / MCP</a> ·
  <a href="#-unlimited-renders-clone-us">Self-host</a> ·
  <a href="https://hcf.kit.dave.blue/llms.txt">llms.txt</a>
</p>

---

## ✨ What you get

| Feature | What it does |
|---|---|
| 🖼 **Images, GIFs and video** | PNG, SVG, animated GIF and MP4/WebM from one request. Math in your HTML (`{{t}}`, `sin()`, `abs()`) makes loops. |
| ⚡ **Fast and cached** | A 1200×630 social card in tens of milliseconds. Identical URLs are served from the edge cache forever. |
| 🧩 **Workers** | Write a small TypeScript program in the browser editor and get an image from one URL. Sandboxed, with secrets and Claude built in. |
| 🔥 **The Foundry** | A gallery of shared workers: run one, read the source, fork it. 50 examples to start from. |
| 🔗 **URL → card** | Paste a link, get a designed preview card in four themes and three sizes. |
| 🌐 **Runs anywhere** | Hosted API, an `<img>` that renders at the edge, in the browser from a CDN, or native in your own app. |
| 🤖 **Made for agents** | An MCP server, `llms.txt`, and an OpenAPI file, so Claude and other agents can draw for you. |
| ♾️ **Free forever** | No signup, no watermark. Fair rate limits, and it's open source if you want unlimited. |

## 🖼 See it

<p align="center"><b>50 ready-made templates</b> (<a href="https://hcf.kit.dave.blue/templates">open them in the sandbox</a>)<br><a href="https://hcf.kit.dave.blue/templates"><img src="assets/readme/gallery-templates.png" alt="A grid of 50 example templates: OG images, quotes, certificates, receipts, badges, charts and animations" width="100%"></a></p>

<p align="center"><b>50 example Workers</b> (<a href="https://hcf.kit.dave.blue/foundry">browse the Foundry</a>)<br><a href="https://hcf.kit.dave.blue/foundry"><img src="assets/readme/gallery-workers.png" alt="A grid of 50 example workers: stat cards, social cards, charts, animations, API-backed and Claude-powered cards" width="100%"></a></p>

<p align="center"><b>URL → card</b>: <code>/api/url?url=…&amp;theme=dark|light|midnight|aurora</code></p>
<table align="center"><tr>
<td><img src="assets/readme/card-github.png" alt="URL card for a GitHub repo, dark theme" width="100%"></td>
<td><img src="assets/readme/card-vercel.png" alt="URL card for vercel.com, aurora theme" width="100%"></td>
<td><img src="assets/readme/card-wikipedia.png" alt="URL card for a Wikipedia article, light theme" width="100%"></td>
</tr></table>

---

## 🖋 Powered by Sumi

Every render here is drawn by **[Sumi](https://sumi.kit.dave.blue)**, our own MIT-licensed Rust renderer (HTML parse, CSS cascade, flexbox layout, text shaping and painting in one call, no headless browser). Pick the approach that fits where your code runs:

| Approach | Where it runs | Use it when | How |
|---|---|---|---|
| **Hosted API** | Our servers (Sumi WebAssembly) | You want an image from any language with one HTTP call | `POST https://hcf.kit.dave.blue/api/render` |
| **Instant edge render** | Cloudflare's edge, Sumi compiled into a Rust Worker, cached per URL | You want an `<img src>` that renders on the fly, close to your users | `https://now.hcf.kit.dave.blue/?html=<h1>Hi</h1>&w=600&h=200` |
| **In the browser** | The visitor's device (WebAssembly from a CDN) | No server, no key, nothing leaves the page | `import Hcf from 'https://cdn.kit.dave.blue/hcf/latest/hcf.js'` |
| **Native, in your app** | Your Node process (napi) or Rust program | Highest throughput, about 11 ms per OG card | `npm i @davidkit/sumi` or `cargo add sumi-render` |

Sumi lives at [github.com/daretodave/sumi](https://github.com/daretodave/sumi), with a live playground at [sumi.kit.dave.blue](https://sumi.kit.dave.blue).

## ⚡ Quick start

```bash
curl -X POST https://hcf.kit.dave.blue/api/render \
  -H 'content-type: application/json' \
  -d '{"html":"<h1>Hello</h1>","css":"h1{color:tomato}","width":1200,"height":630}' \
  -o hello.png
```

Or drop a URL straight into an `<img>` / `og:image` (cached at the CDN for a year per unique input):

```html
<img src="https://hcf.kit.dave.blue/api/render?width=600&html=%3Ch1%3EHi%3C%2Fh1%3E">
```

## 📦 CLI: `npx @davidkit/hcf`

No install needed.

```bash
npx @davidkit/hcf convert card.html -o card.png --width 1200 --height 630
echo '<h1>Hi</h1>' | npx @davidkit/hcf convert - -o hi.png
npx @davidkit/hcf card https://github.com/daretodave/htmlcsstoimage-free -o card.png      # link-preview card
npx @davidkit/hcf template pr-banner title="Add dark mode" repo=acme/web number=42 -o pr.png
npx @davidkit/hcf serve                                                     # the whole app on :3000
```

Also a library: `import { renderImage, renderDataURL } from '@davidkit/hcf'`.

## 🌐 In the browser (no server at all)

```html
<script type="module" src="https://www.dave.blue/lib/hcf/hcf.js"></script>
<img data-hcf="?html=<h1>Hi</h1>&css=h1{color:tomato}&width=600&height=300&scale=2">
<img data-hcf="?template=pr-banner&title=Hi&repo=a/b">
```

```js
import Hcf from 'https://www.dave.blue/lib/hcf/hcf.js';
const url = await Hcf.toDataURL('<h1>Hi</h1>', { width: 600 });   // data:image/png;base64,...
```

The same engine (Sumi, Rust compiled to WebAssembly) runs on the page: `render`, `toSvg`, `toBlob`, `toDataURL`, `toCanvas`, `toVideo` (MP4 encoded in the tab with WebCodecs), `videoSupported`, `template`, `fromQuery`, `<img data-hcf>`, `<hcf-img>`. Package: `@davidkit/hcf-browser` (`browser/`), build: `npm run build:browser` -> `dist-cdn/hcf/` (upload that folder to any static host with CORS), parity check: `npm run test:browser`. Frontend-only demo with an in-browser tab and a hosted-API tab: [`examples/frontend-only/index.html`](examples/frontend-only/index.html) (`?lib=<url to hcf.js>` points it at a local build). Details: [browser-src/README.md](browser-src/README.md).

### Node: data URLs

```js
import { renderDataURL } from '@davidkit/hcf';
const src = await renderDataURL({ html: '<h1>Hi</h1>', width: 600 });  // "data:image/png;base64,..."  (format: 'svg' -> data:image/svg+xml)
```

## 🖥 Run it on your own box

```bash
npx @davidkit/hcf serve --host 0.0.0.0 --port 8080 --domain img.example.com
npx @davidkit/hcf setup --domain img.example.com      # prints systemd + Caddy/nginx config
```

| Flag | What it does |
|---|---|
| `--port`, `--host` | Bind address (default `127.0.0.1:3000`; `0.0.0.0` for remote access) |
| `--domain img.example.com` | Your public domain: rewrites absolute URLs in the site, `llms.txt`, OpenAPI and MCP, and sets OAuth redirects and cookies |
| `--cert` / `--key` | Serve HTTPS directly (or put Caddy/nginx in front: `setup` prints both) |

`GET /healthz` for health checks. Optional env: `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` (rate limits, keys, templates, history), `SESSION_SECRET` and `GITHUB_/GOOGLE_CLIENT_ID/SECRET` (dashboard sign-in). With no Redis there are **no limits at all**.

## 🧩 API

| Param | Default | Notes |
|---|---|---|
| `html` | **required** | Markup. `<style>` blocks are honored |
| `css` | none | Extra stylesheet |
| `width` / `height` | `1200` / auto | 16–4000 px |
| `scale` | `1` | PNG pixel ratio, 0.25–4 |
| `format` | `png` | `png` or `svg` (the SVG wraps the rendered PNG as an embedded image; it is not vector) |
| `background` | transparent | Any CSS color |

`GET` and `POST /api/render` · `POST /api/keys {"email"}` for a free key · [OpenAPI spec](https://hcf.kit.dave.blue/openapi.json)

## 🧱 Templates

Pick a design, send values, get an image: `/t/<id>?var=value`. Built in: `pr-banner`, `og-card`, `quote`, `stat`.

```html
<img src="https://hcf.kit.dave.blue/t/pr-banner?title=Add%20dark%20mode&repo=acme/web&number=42&additions=120&deletions=8">
```

Save your own (needs Redis): `POST /api/templates {"name","html","css","width","height"}` with `{{name|default}}` variables, or hit **Save as template** in the playground. `GET /api/templates` lists the gallery.

## 🔗 URL → image card

`GET /api/url?url=https://github.com/daretodave/htmlcsstoimage-free&theme=dark` returns a browser-window card built from the page's title, description and og:image.
> It's a link-preview card, not a pixel screenshot, because we don't run a browser. Fetching is SSRF-guarded (public hosts only, ports 80/443, size/time capped).

## 🎞 Animated GIFs

`format=gif` with `{{t}}` (0→1), `{{i}}`, `{{n}}` and math (`+ - * / % ( )`, `sin cos abs round floor ceil sqrt min max pi`):

```bash
curl -X POST https://hcf.kit.dave.blue/api/render -H 'content-type: application/json' -d '{
  "format":"gif","width":300,"height":200,"fps":15,"frameCount":24,"background":"#0e0f13",
  "html":"<div style=\"display:flex;width:100%;height:100%;align-items:center;justify-content:center\"><div style=\"display:flex;width:80px;height:80px;background:#ff7a59;border-radius:{{ 10+t*30 }}px;transform:rotate({{ t*360 }}deg)\"></div></div>"
}' -o spin.gif
```
Max 60 frames and 1000 px. Or pass `frames: ["<html>…", …]`.

### 🚦 Rate limits

| | Limit |
|---|---|
| Anonymous | **30 renders / min** per IP |
| Free API key | **300 renders / min** (`Authorization: Bearer hcf_…`) |
| **Publishable key** (`hcf_pk_…`) | **120 renders / min**, origin-locked, safe in browser code |
| Cached `GET` hits | don't count |
| **Self-hosted** | **unlimited**, see below |

## 🤖 Add us to Claude for epic PR images

Remote, stateless, Streamable HTTP MCP server, no keys: `https://hcf.kit.dave.blue/mcp`

| Client | Setup |
|---|---|
| **Claude Code** | `claude mcp add --transport http htmlcsstoimage https://hcf.kit.dave.blue/mcp` |
| **Claude Desktop / claude.ai** | Settings → Connectors → *Add custom connector* → the URL above |
| **Cursor / Windsurf / others** | `{"mcpServers":{"htmlcsstoimage":{"url":"https://hcf.kit.dave.blue/mcp"}}}` |

Then say **"make an epic PR image for this pull request"** (or run the `pr_image` prompt). Claude calls `render_template("pr-banner")` and puts the permanent URL in your PR description as `![](url)`. Nothing to upload or commit.

Tools: `render_template` · `list_templates` · `render_image` · `render_gif` · `url_card` · `render_svg` · `get_image_url` · `css_support`. Prompts: `pr_image`, `og_image`. Model-friendly docs: [`/llms.txt`](https://hcf.kit.dave.blue/llms.txt), [`/llms-full.txt`](https://hcf.kit.dave.blue/llms-full.txt).

## ♾️ Unlimited renders: clone us

Rate limits only exist when Redis is configured. Run your own copy and there are none.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fdaretodave%2Fhtmlcsstoimage-free&project-name=htmlcsstoimage-free&repository-name=htmlcsstoimage-free&demo-title=htmlcsstoimage.app&demo-description=Free%20HTML%20%26%20CSS%20to%20image%20API&demo-url=https%3A%2F%2Fhcf.kit.dave.blue&demo-image=https%3A%2F%2Fhcf.kit.dave.blue%2Fog.png)  [![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https%3A%2F%2Fgithub.com%2Fdaretodave%2Fhtmlcsstoimage-free)  [![Open in Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/daretodave/htmlcsstoimage-free)

```bash
git clone https://github.com/daretodave/htmlcsstoimage-free && cd htmlcsstoimage-free
npx @davidkit/hcf serve    # http://localhost:3000, unlimited
# or from source:  npm install && npm start
# or
docker build -t hcf . && docker run -p 3000:3000 -e PUBLIC_ORIGIN=https://img.example.com hcf
```

Want limits and keys on your own deploy? Set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.

## ✦ AI ideas (home page)

The home page hero has a lazy-loaded card where **Claude Haiku 5.5** suggests alternative hero visuals as ready-to-render HTML/CSS (video or image). Each idea gets a live thumbnail rendered by this same API, and one click renders it full size. Results are cached per hour and shared by all visitors, fresh ideas are rate-limited per visitor and by a daily budget (`AI_DAILY_CAP`, default 400 calls), and the model output is only ever sent to the renderer, never injected into the page. Self-hosting? Set `ANTHROPIC_API_KEY` (and Redis) to enable `GET /api/suggest`; without it the card stays hidden.

<a id="workers"></a>

## ⚙️ Workers: your own TypeScript, run on request

A **Worker** is one small TypeScript file that makes an image, GIF or video when its URL is called, with Claude built in. Write it in the dashboard IDE (**Dashboard → Workers**: Monaco editor, IntelliSense for the `ctx` API, test panel, versions, secrets) or with the CLI.

```ts
export default async function (ctx: Ctx): Promise<Result> {
  const text = await ctx.claude(`Write a one-line tagline about: ${ctx.params.topic}`);   // built-in Claude help
  return ctx.render({ html: '<h1>' + text + '</h1>', width: 1200, height: 630 });        // also format: 'gif' | 'mp4' | 'webm' | 'svg'
}
```

Call it: `GET|POST https://htmlcsstoimage.app/w/<your-handle>/<name>.png?topic=cats` (extension picks the format; query and JSON body values become `ctx.params`).

| `ctx` | |
|---|---|
| `ctx.params`, `ctx.format`, `ctx.worker` | request inputs (strings) |
| `ctx.render({html, css, width, height, scale, format, duration, fps, background})` | the renderer; safe-for-work check applies; up to 3 per run |
| `ctx.claude(prompt, {system?, maxTokens?})` | text from Claude Haiku 5.5. **50 calls per account per UTC day**, shared by all your workers and the IDE's "Ask Claude". Set a secret called `ANTHROPIC_API_KEY` on a worker to use your own key (unmetered) |
| `ctx.fetch(url, init?)` | public **https** only (SSRF-guarded), 1 MB, 6 s, 8 per run |
| `ctx.secrets.get(NAME)` | encrypted secrets (AES-256-GCM, key derived from `SESSION_SECRET`); write-only in the UI/CLI, redacted from logs and errors |
| `ctx.cache.get/set(key, value, {ttl})` | small per-worker key/value store |
| `ctx.log(...)`, `console.log`, `ctx.now()` | logs show in the dashboard (last 50 runs) |

**Access.** A worker is *private* (needs your secret key: `?key=hcf_…` or `Authorization: Bearer`), or *public* (anyone; 60 requests/min per IP, all counted against your account). Tick **Allow my publishable key** and a private worker also accepts your `hcf_pk_…` key from its allowed origins (so an `<img>` tag on your site works without exposing a secret).

**Cache.** *Cache forever per input* stores each distinct parameter set once (results up to ~300 KB, in Redis); *Cache forever (ignore input)* keeps one result per version. Responses carry `x-cache: HIT|MISS`, an `ETag` and `cache-control: public, max-age=31536000, immutable`. Deploying a new version starts a fresh cache. Bigger results are served uncached (`x-cache: skip-large`).

**Sandbox.** Worker code runs inside QuickJS compiled to WebAssembly (a fresh instance per run, not `node:vm`): 4 s of JavaScript CPU, 45 s wall clock, 64 MB memory, 512 KB stack, 64 KB source, 40 host calls. No `process`, `require`, `import`, `fs`, global `fetch` or timers exist; the only way out is the `ctx` object, which exchanges plain strings with the host. `Math.random()` is seeded by the parameters so the same input draws the same picture. Tests: `scripts/workers-test.ts`.

**CLI.**

```bash
npx @davidkit/hcf login                       # makes a key, opens a claim link, saves it to ~/.config/hcf
npx @davidkit/hcf worker new card -t oneshot  # templates: hello, repo, oneshot (Claude one-shot)
npx @davidkit/hcf worker deploy card.ts --cache input --pk
printf %s "$TOKEN" | npx @davidkit/hcf secret set card API_TOKEN --stdin
npx @davidkit/hcf worker run card -p prompt="a neon sunrise poster" -o card.png
npx @davidkit/hcf worker logs card
npx @davidkit/hcf worker types > ctx.d.ts     # editor IntelliSense for your own editor
```

Via MCP, anyone can call `foundry_list`, and key holders get `worker_list` and `worker_run` (send `Authorization: Bearer hcf_…` to `/mcp`). Self-hosting needs Redis and `SESSION_SECRET`; Claude features need `ANTHROPIC_API_KEY` (optional: `WORKERS_CLAUDE_DAILY`, `WORKERS_CONCURRENCY`).

## 🔥 The Foundry: shared Workers

[/foundry](https://hcf.kit.dave.blue/foundry) is a gallery of Workers people have shared. Each has a page with its **syntax-highlighted TypeScript source**, a live **Run it** panel (the anonymous demo sandbox, with the ms it took), likes, a fork count, and a profile page per author (`/foundry/<handle>`, `/foundry/<handle>/<name>`). Handles are GitHub logins, as for community templates.

- **Share**: in the dashboard IDE press **Share to the Foundry** (title, description up to 200 characters, up to 5 tags). The exact *deployed* version is snapshotted; unsaved edits are not shared. Text goes through the same safe-for-work check as everything else. **Secrets are never shared**: only their names are shown, so a forker knows what to set. Like community templates, every submission is emailed to the site owner as a signed review link and is public only after it is approved (one submission per worker version; 6 a day). CLI: `hcf worker share <name> --title T --description D --tags a,b`.
- **Fork**: **Fork to my account** on a page (or `hcf worker fork <handle>/<name> [--name x]`) copies the source into your workers as a private worker with `forkedFrom` attribution and opens it in the IDE. A taken name gets `-2`, `-3`... ; an explicit `--name` that is taken is an error.
- **Like**: one per signed-in account (or per secret key; anonymous visitors once per browser).
- **API** (all on `/api/workers`): `?action=foundry_list&sort=popular|new&tag=&q=&handle=`, `foundry_get&handle=&name=` (public), POST `foundry_like`, and, with a session or secret key, POST `foundry_share` and `foundry_fork`. MCP: `foundry_list` (no key needed).
- **First-party entries** (hcf/stat-card, hcf/claude-poster, hcf/fetch-card) come from `npx tsx scripts/seed-foundry.ts --memory` (dry run) / `--i-mean-it` (writes to the Redis in your env). Tests: `scripts/foundry-test.ts`.
- Redis keys (all `fd:`): `e:<id>` metadata, `src:<id>` source, `img:<id>` sample PNG, `ref:<handle>/<name>`, `ver:<workerId>:<version>`, `new` / `pop` / `pending` / `user:<handle>`, `likes:<id>`, `forkers:<id>`. Demo limits use `w:rl:demo*` and `w:dq:<ip hash>:<day>`.

### The anonymous demo (home page hero)

`POST /api/workers?action=demo` with `{ source, params }` runs TypeScript with **no account** in the same QuickJS sandbox, much stricter: 8 KB of source, 1.5 s CPU, 32 MB, 12 host calls, PNG only, 2 renders and 2 s of renderer time per run, 2 megapixels, no secrets, no `ctx.cache` writes, no `ctx.fetch`, at most 1 `ctx.claude` call per run and **3 per IP per UTC day** (`WORKERS_DEMO_CLAUDE_DAILY`; also counted in the shared `AI_DAILY_CAP`), 20 runs a minute and 200 a day per IP. Successful runs count in the live counters. Returns `{ok, data (base64 PNG), ms, cpuMs, logs, error, line}`.

## 🔑 Make a key with one call (claim it later)

```bash
curl -X POST https://hcf.kit.dave.blue/api/keys -H 'content-type: application/json' -d '{}'
# → { "key": "hcf_…", "claimCode": "hcf_cl_…", "claimUrl": "https://hcf.kit.dave.blue/dashboard?claim=hcf_cl_…" }
```

No account or email needed; the key works immediately. Open the `claimUrl` and sign in to attach it to your account for history, rotation and revoke. Keys made through the API or the homepage form can be claimed from **Dashboard → Claim a key** with the claim code, the secret key itself, or (for publishable keys) the management token. Each key can be claimed once.

## 📊 Dashboard

Sign in at [/dashboard](https://hcf.kit.dave.blue/dashboard) with GitHub or Google to see render history, render-time charts (p50/p95), renders per hour, where requests come from (country and city only, never your IP), and to create, **rotate** or **revoke** keys. Self-hosting? Set `GITHUB_CLIENT_ID/SECRET`, `GOOGLE_CLIENT_ID/SECRET`, `SESSION_SECRET`, `PUBLIC_ORIGIN` plus the Upstash vars.

## 🎨 What CSS works

Rendering is done by [Sumi](https://github.com/daretodave/sumi), a Rust HTML/CSS renderer compiled to WebAssembly, not a browser. It started as a small subset. It now covers most static CSS and is checked against real Chrome: 650 of 700 comparison snippets come out within 1% of Chrome when only the layout counts (443 when every pixel does, text smoothing included).

| ✅ Works | ⏳ Not yet |
|---|---|
| flexbox, **CSS grid**, absolute / fixed positioning | JavaScript |
| **inline layout**: `inline-block`, badges, icons and form controls in a line of text, `vertical-align`, ellipsis | CSS transitions |
| **form controls** (checkbox, radio, input, select, button, progress...), tables, multi-column, `float` (with `standards=1`) | web fonts from a URL (Inter 400/700 bundled) |
| `calc()`, `min()`, `max()`, `clamp()`, modern units and colors (`oklch`, `color-mix()`) | color emoji |
| `@media` (against the image size), `@supports`, `@layer`, `@container`, custom properties, nesting | automatic hyphenation, vertical text |
| `::before` / `::after` with counters, `:not()`, `:is()`, `:has()`, `:nth-child()`, attribute operators | subgrid |
| linear, radial and **conic** gradients, `background-clip: text`, blend modes | |
| `filter`, `backdrop-filter`, `clip-path`, masks, shadows | |
| every border style, `border-image`, `outline`, 2D and **3D transforms** | |
| inline `<svg>` and SVG images, `@font-face` with embedded fonts, `text-wrap: balance`, text stroke | |
| `@keyframes`, sampled per frame of a GIF or video | |
| remote `<img>` / `background-image` (PNG, JPEG, WebP, GIF) | |

**Layout mode.** By default block elements are stacked like a flex column. Text, images next to it, inline elements and form controls flow in lines, as in a browser (and as there, `width` and `height` do nothing on `display: inline`: use `inline-block`). Pass `standards=1` for browser-style block layout: the body margin, margin collapsing, list markers and `float`.

**Upgrading from hcf 0.2.** `inline-block` elements, badges and images next to text used to be stacked. They now stand in the line, and tables and form controls are drawn. Templates built with flexbox or grid look the same. The [Sumi 0.3.0 notes](https://github.com/daretodave/sumi/releases/tag/v0.3.0) list every change.

This describes the hosted API, the MCP server and Workers. The in-browser build (`/lib/hcf`) is still on the previous engine until its next release.

### Differences from the previous renderer

Sumi is the one engine everywhere (server, CLI, browser). Output is not pixel-identical: text anti-aliasing differs slightly and auto heights can differ by 1-2 px. Intentional changes: `format=svg` returns an SVG that embeds the PNG (no vector output); `<ol>`/`<ul>` markers are drawn with `standards=1` only; spaces between inline tags are kept; the full Inter font is used (arrows and other symbols render); GIF/MP4 go through the same renderer; `npm run test` compares against the old outputs in `test/baseline`.

## 🗂 Layout

```
public/            static site (playground, llms.txt, openapi.json, og.png)
api/               render · t (templates) · templates · url · keys · mcp  (Vercel functions)
lib/               render.js · gif.js · linkcard.js · net.js (SSRF-safe fetch) · templates.ts · limits.ts
lib/render.js      HTML+CSS → image via the Sumi wasm (lib/sumi.js loads vendor/sumi once per process)
lib/limits.ts      Upstash rate limiting + hashed API keys
lib/workers/       Workers: sandbox.ts (QuickJS/WASM) · compile.ts · store.ts · invoke.ts · run.ts · claude.ts · types.ts (ctx .d.ts)
api/workers.ts     Workers management + /w/<handle>/<name>.<ext> invocation
public/workers-ide.js  dashboard IDE (lazy-loaded Monaco)
lib/foundry.ts · lib/workers/demo.ts · lib/workers/samples.ts   Foundry (shared workers) · anonymous demo sandbox · sample workers
public/foundry.html · public/worker-hero.js   /foundry pages · the home-page Workers hero (lazy-loaded)
scripts/server.ts  self-host server (same handlers)
```

## 🛠 Develop

```bash
npm install
npm test           # renders out/smoke.png
npx vercel dev     # site + API locally
```

<p align="center"><sub>MIT licensed · made with ♥ · <a href="https://hcf.kit.dave.blue">htmlcsstoimage.app</a></sub></p>
