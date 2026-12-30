/** Options shared by every render function. Lengths are CSS px. */
export interface RenderOptions {
  /** Extra stylesheet, applied after `<style>` blocks in the HTML. */
  css?: string;
  /** Output width (default 1200, GIF 600; clamped to 16..4000). */
  width?: number;
  /** Output height; omit for auto height. */
  height?: number;
  /** Pixel ratio (default 1, clamped to 0.25..4). */
  scale?: number;
  /** CSS color painted behind the content (default transparent; GIF default white). */
  background?: string;
  /** Browser semantics: user-agent stylesheet, block layout with margin collapsing, inline formatting. Default false. */
  standards?: boolean;
  /**
   * Seconds at which CSS animations (`@keyframes`) are sampled. Omit to show the base styles; a GIF then samples frame `i`
   * at `i / fps`. Needs a wasm built with `css-animation` (see `features()`), ignored otherwise.
   */
  time?: number;
  /** Alias of `background`. */
  bg?: string;
}

/** GIF options: `{{t}}` (0..1 progress), `{{i}}` (frame index), `{{n}}` (frame count), `{{s}}` (seconds) in html/css. */
export interface GifOptions extends RenderOptions {
  /** Explicit HTML per frame (overrides `html` and `frameCount`). */
  frames?: string[];
  /** Frames rendered from the templated html (default 24, 2..120). */
  frameCount?: number;
  /** Frames per second (default 12, 1..50). */
  fps?: number;
  /** Loop forever (default true). */
  loop?: boolean;
}

export interface FontSource {
  /** CSS family name. */
  name: string;
  /** URL of a TTF/OTF (relative URLs resolve against the page). */
  url?: string;
  /** Raw TTF/OTF bytes (instead of `url`). */
  bytes?: Uint8Array | ArrayBuffer;
  /** 100..900 (default 400). */
  weight?: number;
  italic?: boolean;
}

export interface InitOptions {
  /** Where to load `sumi_bg.wasm` from (default: next to sumi.js). */
  wasmUrl?: string;
  /** Provide the wasm yourself (bytes or a compiled module), e.g. in Node. */
  wasmBytes?: Uint8Array | ArrayBuffer | WebAssembly.Module;
  /** Fonts to load on first render. Default: Inter 400/700 from `./fonts/` next to sumi.js. Pass `false` to load none. */
  fonts?: FontSource[] | false;
  /** Load wasm + fonts right now instead of on first render (default: only when wasmUrl/wasmBytes is given). */
  eager?: boolean;
}

export interface ParsedQuery {
  html: string;
  opts: GifOptions;
  /** True when the query asks for an animation (`format=gif`, `fps`, or `frameCount`). */
  gif: boolean;
}

export interface SumiApi {
  readonly version: string;
  /** Size of the loaded `.wasm` in bytes (0 before the first render). */
  readonly wasmSize: number;
  /** Engine tier of the loaded wasm. */
  tier(): Promise<'slim' | 'full' | 'max'>;
  /** Optional engine features compiled into the loaded wasm, e.g. `['forms', 'table']`. Empty for the slim build. */
  features(): Promise<string[]>;
  init(options?: InitOptions): Promise<SumiApi>;
  addFont(name: string, source: string | Uint8Array | ArrayBuffer, options?: { weight?: number; italic?: boolean }): Promise<void>;
  /** PNG bytes. */
  render(html: string, options?: RenderOptions): Promise<Uint8Array>;
  /** `data:image/png;base64,...` */
  toDataURL(html: string, options?: RenderOptions): Promise<string>;
  toBlob(html: string, options?: RenderOptions): Promise<Blob>;
  /** Draws onto a canvas (element or element id) and resizes it to the image size. */
  toCanvas(canvas: HTMLCanvasElement | string, html: string, options?: RenderOptions): Promise<HTMLCanvasElement>;
  /** Animated GIF bytes. */
  renderGif(html: string, options?: GifOptions): Promise<Uint8Array>;
  /** Computed box tree (absolute CSS px). */
  layout(html: string, options?: RenderOptions): Promise<any>;
  /** Parse `?html=..&css=..&width=..&height=..&scale=..&bg=..` (also `time`, `fps`, `frameCount`, `loop`, `format=gif`). */
  parseQuery(query: string): ParsedQuery;
  /** Render a query string to a data URL (PNG, or GIF for animation queries). `extra` overrides parsed options. */
  fromQuery(query: string, extra?: GifOptions): Promise<string>;
  /** Hydrate every `<img data-sumi="?...">` under `root` (runs automatically on load). */
  hydrate(root?: ParentNode | Element): Promise<void>;
}

declare const Sumi: SumiApi;
export default Sumi;

export const render: SumiApi['render'];
export const toDataURL: SumiApi['toDataURL'];
export const toBlob: SumiApi['toBlob'];
export const toCanvas: SumiApi['toCanvas'];
export const renderGif: SumiApi['renderGif'];
export const fromQuery: SumiApi['fromQuery'];
export const init: SumiApi['init'];
export const hydrate: SumiApi['hydrate'];
export const parseQuery: SumiApi['parseQuery'];
export const addFont: SumiApi['addFont'];
export const layout: SumiApi['layout'];
export const tier: SumiApi['tier'];
export const features: SumiApi['features'];

declare global {
  /** Set `window.SUMI_NO_AUTO = true` before loading sumi.js to disable auto-hydration. */
  var SUMI_NO_AUTO: boolean | undefined;
  var Sumi: SumiApi | undefined;
  interface HTMLElementTagNameMap {
    'sumi-img': HTMLElement;
  }
}
