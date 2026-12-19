<p align="center"><img src="assets/banner.svg" alt="htmlcsstoimage-free: HTML & CSS to image, free" width="100%"></p>

<p align="center">
  <a href="https://htmlcsstoimage.app"><img alt="Live" src="https://img.shields.io/badge/live-htmlcsstoimage.app-7c3aed?style=for-the-badge"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-ff7a59?style=for-the-badge"></a>
  <img alt="Price: $0" src="https://img.shields.io/badge/price-%240%20forever-34d399?style=for-the-badge">
</p>
<p align="center">
  <img alt="Satori" src="https://img.shields.io/badge/render-Satori-000?logo=vercel&logoColor=white">
  <img alt="resvg" src="https://img.shields.io/badge/raster-resvg-orange">
  <img alt="Vercel" src="https://img.shields.io/badge/deploy-Vercel-000?logo=vercel&logoColor=white">
  <img alt="Upstash" src="https://img.shields.io/badge/limits-Upstash%20Redis-00e9a3?logo=upstash&logoColor=white">
  <img alt="MCP server" src="https://img.shields.io/badge/MCP-server-8a5cf6">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-ready-3178c6?logo=typescript&logoColor=white">
  <a href="https://github.com/daretodave/htmlcsstoimage-free/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/daretodave/htmlcsstoimage-free?style=flat&logo=github"></a>
  <a href="https://github.com/daretodave/htmlcsstoimage-free/commits/main"><img alt="Last commit" src="https://img.shields.io/github/last-commit/daretodave/htmlcsstoimage-free"></a>
</p>

<h3 align="center">HTML + CSS in, PNG / SVG out. No signup. No watermark. No headless browser.</h3>

<p align="center">
  <a href="https://htmlcsstoimage.app">Playground</a> ·
  <a href="#-api">API</a> ·
  <a href="#-mcp-server">MCP</a> ·
  <a href="#-unlimited-renders-clone-us">Self-host</a> ·
  <a href="https://htmlcsstoimage.app/llms.txt">llms.txt</a>
</p>

---

## ⚡ Quick start

```bash
curl -X POST https://htmlcsstoimage.app/api/render \
  -H 'content-type: application/json' \
  -d '{"html":"<h1>Hello</h1>","css":"h1{color:tomato}","width":1200,"height":630}' \
  -o hello.png
```

Or drop a URL straight into an `<img>` / `og:image` (cached at the CDN for a year per unique input):

```html
<img src="https://htmlcsstoimage.app/api/render?width=600&html=%3Ch1%3EHi%3C%2Fh1%3E">
```

## 🧩 API

| Param | Default | Notes |
|---|---|---|
| `html` | **required** | Markup. `<style>` blocks are honored |
| `css` | none | Extra stylesheet |
| `width` / `height` | `1200` / auto | 16–4000 px |
| `scale` | `1` | PNG pixel ratio, 0.25–4 |
| `format` | `png` | `png` or `svg` |
| `background` | transparent | Any CSS color |

`GET` and `POST /api/render` · `POST /api/keys {"email"}` for a free key · [OpenAPI spec](https://htmlcsstoimage.app/openapi.json)

### 🚦 Rate limits

| | Limit |
|---|---|
| Anonymous | **30 renders / min** per IP |
| Free API key | **300 renders / min** (`Authorization: Bearer hcf_…`) |
| Cached `GET` hits | don't count |
| **Self-hosted** | **unlimited**, see below |

## 🤖 MCP server

Remote, stateless, Streamable HTTP: `https://htmlcsstoimage.app/mcp`

```bash
claude mcp add --transport http htmlcsstoimage https://htmlcsstoimage.app/mcp
```

Tools: `render_image` · `render_svg` · `get_image_url` · `css_support`. Model-friendly docs: [`/llms.txt`](https://htmlcsstoimage.app/llms.txt), [`/llms-full.txt`](https://htmlcsstoimage.app/llms-full.txt).

## ♾️ Unlimited renders: clone us

Rate limits only exist when Redis is configured. Run your own copy and there are none.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fdaretodave%2Fhtmlcsstoimage-free&project-name=htmlcsstoimage-free&repository-name=htmlcsstoimage-free)

```bash
git clone https://github.com/daretodave/htmlcsstoimage-free && cd htmlcsstoimage-free
npm install && npm start          # http://localhost:3000, unlimited
# or
docker build -t hcf . && docker run -p 3000:3000 hcf
```

Want limits and keys on your own deploy? Set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.

## 🎨 What CSS works

Rendering is [Satori](https://github.com/vercel/satori) + [resvg](https://github.com/yisibl/resvg-js), not a browser. That's why it's fast and free, and why it supports a *subset*:

| ✅ Works | ❌ Doesn't |
|---|---|
| flexbox, absolute positioning | CSS grid, `float` |
| gradients, shadows, borders, radius | `calc()`, pseudo-elements/classes |
| transforms, opacity, text styling | media queries, JavaScript |
| remote `<img>` / `background-image`, inline `<svg>` | custom web fonts (Inter 400/700 bundled) |

Selectors in `<style>`: tag, `.class`, `#id`, lists, descendant and child combinators.

## 🗂 Layout

```
public/            static site (playground, llms.txt, openapi.json, og.png)
api/               render.ts · keys.ts · mcp.ts  (Vercel functions)
lib/render.js      HTML+CSS → Satori → resvg pipeline
lib/limits.ts      Upstash rate limiting + hashed API keys
scripts/server.ts  self-host server (same handlers)
```

## 🛠 Develop

```bash
npm install
npm test           # renders out/smoke.png
npx vercel dev     # site + API locally
```

<p align="center"><sub>MIT licensed · made with ♥ · <a href="https://htmlcsstoimage.app">htmlcsstoimage.app</a></sub></p>
