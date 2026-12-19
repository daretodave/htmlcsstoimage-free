# htmlcsstoimage-free

Free HTML & CSS → image. No signup, no watermark. Powered by [Satori](https://github.com/vercel/satori) and [resvg](https://github.com/yisibl/resvg-js). Made with love.

**Live:** https://htmlcsstoimage.app

```bash
curl -X POST https://htmlcsstoimage.app/api/render \
  -H 'content-type: application/json' \
  -d '{"html":"<h1>Hello</h1>","css":"h1{color:tomato}","width":1200,"height":630}' -o hello.png
```

`GET /api/render?html=...&width=...` also works, so it can be used directly as an `<img src>` or `og:image`.

| Param | Default | Notes |
|---|---|---|
| `html` | required | `<style>` blocks honored |
| `css` | – | extra stylesheet |
| `width` / `height` | 1200 / auto | 16–4000 px |
| `scale` | 1 | PNG pixel ratio |
| `format` | png | `png` or `svg` |
| `background` | transparent | any CSS color |

## What's supported
Satori is not a browser. Flexbox, absolute positioning, gradients, shadows, borders, transforms, text styling and remote images work. CSS grid, `float`, `calc()`, pseudo-elements and media queries don't. Selectors: tag, `.class`, `#id`, lists, descendant/child combinators. Bundled font: Inter.

## Develop
```bash
npm install

npx vercel dev    # run site + API locally
```

Layout: `public/` static site · `api/render.js` serverless function · `lib/render.js` HTML+CSS → Satori → resvg pipeline · `fonts/` bundled fonts.

MIT licensed.

## Rate limits & keys
Anonymous: 30 renders/min per IP. Free API key (`POST /api/keys {"email"}`): 300/min, sent as `Authorization: Bearer hcf_…`. Backed by Upstash Redis (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`); with no Redis configured the API runs open. Keys are stored hashed.

## MCP server
Remote, stateless Streamable HTTP MCP at `https://htmlcsstoimage.app/mcp` (tools: `render_image`, `render_svg`, `get_image_url`, `css_support`).
`claude mcp add --transport http htmlcsstoimage https://htmlcsstoimage.app/mcp`

Also: `/llms.txt`, `/llms-full.txt`, `/openapi.json`.
