# @davidkit/hcf-browser

CDN (static files, CORS-enabled):

```html
<script type="module" src="https://www.dave.blue/lib/hcf/hcf.js"></script>
```

jsDelivr (this package):

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/@davidkit/hcf-browser/hcf.js"></script>
```

npm: `npm i @davidkit/hcf-browser` then `import Hcf from '@davidkit/hcf-browser'` (your bundler must copy `sumi_bg.wasm` and `fonts/` next to the output, or pass URLs to `Hcf.init({ base })`). Includes `Hcf.toVideo()` for in-browser MP4.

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
const svg  = await Hcf.toSvg(html, opts);          // valid SVG that embeds the PNG (not vector)
await Hcf.toCanvas('myCanvas', html, opts);

// MP4 in the page: frames use the same {{t}} templating as GIFs, H.264 via WebCodecs, muxed with mp4-muxer
if (Hcf.videoSupported()) {
  const mp4 = await Hcf.toVideo(html, { css, width: 640, height: 360, duration: 2, fps: 30, bitrate: 2_000_000, onProgress: (p) => console.log(p) }); // Blob (video/mp4)
  video.src = URL.createObjectURL(mp4);
}
await Hcf.template('pr-banner', { title: 'Hi', repo: 'a/b' });          // pr-banner | og-card | quote | stat
const u2   = await Hcf.fromQuery('?html=<h1>Hi</h1>&width=600&scale=2');  // data URL; add &format=svg for SVG
```

Options: `css`, `width` (16-4000, default 1200), `height` (default auto), `scale` (0.25-4), `background`. Types in `hcf.d.ts`.

## Assets and overrides

`hcf.js` loads `sumi_bg.wasm` (2.2 MB, 0.67 MB brotli) and `fonts/Inter-{400,700}.ttf` (340 KB each) lazily on first render, relative to its own URL. The host must serve them with CORS (`Access-Control-Allow-Origin: *`) if the page is on another origin, and `.wasm` as `application/wasm`. Override with `Hcf.init({ base, wasm, fonts })`.

`toVideo(html, { css, width, height, duration, fps, bitrate, background, onProgress })` renders `{{t}}` (0..1, seamless: i/n), `{{i}}`, `{{n}}`, `{{s}}` frames, encodes H.264 baseline (`avc1.42001f`, level 4.x for frames above 720p) with `VideoEncoder`, keyframe every `fps` frames, and muxes an MP4 with [mp4-muxer](https://github.com/Vanilagy/mp4-muxer) (`fastStart: 'in-memory'`). Width/height are rounded down to even numbers. `videoSupported()` is `true` when the browser has WebCodecs; `toVideo` rejects if it cannot encode H.264 at that size. Nothing is uploaded.

Remote `<img src>` / `background-image: url()` are fetched with `fetch` and inlined as data URIs; they need CORS, and failures become a transparent pixel. The engine decodes PNG and GIF only, so JPEG, WebP and SVG images are re-encoded to PNG with the browser's own decoder first. Fonts are Inter by default (TTF/OTF, not WOFF2); pass `fonts` to `init` for others. Inter is under the SIL OFL 1.1 (`fonts/OFL.txt`); Sumi is MIT (`LICENSE-Sumi.txt`). `toSvg` returns a valid SVG that wraps the rendered PNG (Sumi has no vector output).

## Playground

`index.html` in this folder: edit HTML/CSS or pick a template, see render time and bundle sizes, copy the data URL or a permalink (`?html=...` / `?template=...`).
