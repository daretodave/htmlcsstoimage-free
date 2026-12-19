# @davidkit/hcf-browser

CDN (static files, CORS-enabled):

```html
<script type="module" src="https://www.dave.blue/lib/hcf/hcf.js"></script>
```

jsDelivr (this package):

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/@davidkit/hcf-browser/hcf.js"></script>
```

npm: `npm i @davidkit/hcf-browser` then `import Hcf from '@davidkit/hcf-browser'` (your bundler must copy `layout.wasm`, `resvg.wasm` and `fonts/` next to the output, or pass URLs to `Hcf.init({ base })`).

## One script tag

```html
<script type="module" src="https://www.dave.blue/lib/hcf/hcf.js"></script>

<img data-hcf="?html=<h1>Hi</h1>&css=h1{color:tomato}&width=600&height=300&scale=2&bg=%23fff">
<img data-hcf="?template=pr-banner&title=Add dark mode&repo=acme/web">
<hcf-img query="?template=stat&value=42" alt="stat"></hcf-img>
```

`<img data-hcf>` gets its `src` replaced with a rendered `data:image/png` URL on DOMContentLoaded, and again whenever the attribute changes or new images are added (MutationObserver). Events: `hcf:render`, `hcf:error`. State is on `data-hcf-state` (`loading|done|error`). Add `?auto=0` to the script URL to disable auto-hydration.

## From JavaScript

```js
import Hcf from 'https://www.dave.blue/lib/hcf/hcf.js';   // jsDelivr: https://cdn.jsdelivr.net/npm/@davidkit/hcf-browser/hcf.js

const url  = await Hcf.toDataURL('<h1>Hi</h1>', { width: 600, height: 300, css: 'h1{color:tomato}' }); // data:image/png;base64,...
const png  = await Hcf.render(html, opts);          // Uint8Array
const blob = await Hcf.toBlob(html, opts);
const svg  = await Hcf.toSvg(html, opts);
await Hcf.toCanvas('myCanvas', html, opts);
await Hcf.template('pr-banner', { title: 'Hi', repo: 'a/b' });          // pr-banner | og-card | quote | stat
const u2   = await Hcf.fromQuery('?html=<h1>Hi</h1>&width=600&scale=2');  // data URL; add &format=svg for SVG
```

Options: `css`, `width` (16-4000, default 1200), `height` (default auto), `scale` (0.25-4), `background`. Types in `hcf.d.ts`.

## Assets and overrides

`hcf.js` loads `layout.wasm` (Satori layout, 1.2 MB), `resvg.wasm` (2.5 MB) and `fonts/inter-latin-{400,700}-normal.woff` lazily on first render, relative to its own URL. The host must serve them with CORS (`Access-Control-Allow-Origin: *`) if the page is on another origin. Override with `Hcf.init({ base, satoriWasm, resvgWasm, fonts })`.

Remote `<img src>` / `background-image: url()` are fetched with `fetch` and inlined as data URIs; they need CORS, and failures become a transparent pixel. Fonts are Inter only (Satori reads TTF/OTF/WOFF, not WOFF2); pass `fonts` to `init` for others. Inter is under the SIL OFL 1.1 (`fonts/LICENSE-Inter-OFL.txt`).

## Playground

`index.html` in this folder: edit HTML/CSS or pick a template, see render time and bundle sizes, copy the data URL or a permalink (`?html=...` / `?template=...`).
