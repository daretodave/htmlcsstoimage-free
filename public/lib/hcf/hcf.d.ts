export interface RenderOptions {
  /** Extra stylesheet (same subset the server supports: tag, .class, #id, descendant/child selectors). */
  css?: string;
  /** 16-4000, default 1200 */
  width?: number;
  /** 16-4000, default auto */
  height?: number;
  /** PNG pixel ratio, 0.25-4, default 1 */
  scale?: number;
  /** Any CSS color, default transparent */
  background?: string;
  /** Override how remote images become data URIs (default: fetch, CORS permitting). Must reject on failure. */
  imageFetcher?: (url: string) => Promise<string>;
}
export interface FontSource { name: string; weight?: number; style?: 'normal' | 'italic'; url?: string | URL; data?: ArrayBuffer | Uint8Array }
export interface InitOptions {
  /** Folder that holds layout.wasm, resvg.wasm and fonts/. Default: next to hcf.js. */
  base?: string | URL;
  satoriWasm?: string | URL | ArrayBuffer | Uint8Array | WebAssembly.Module | Promise<Response>;
  resvgWasm?: string | URL | ArrayBuffer | Uint8Array | WebAssembly.Module | Promise<Response>;
  /** Replaces the built-in Inter 400/700. WOFF, TTF or OTF (not WOFF2). */
  fonts?: FontSource[];
}
export interface TemplateInfo { id: string; name: string; description?: string; width: number; height: number; vars: Record<string, string> }
export interface TemplateParts { html: string; css: string; width: number; height: number }
export interface ParsedQuery { kind: 'html' | 'template'; html?: string; id?: string; values?: Record<string, string>; opts: RenderOptions; format: 'png' | 'svg' }

/** Optional: assets load lazily on first render. Call to preload or to override locations. */
export function init(opts?: InitOptions): Promise<void>;
export function render(html: string, opts?: RenderOptions): Promise<Uint8Array>;
export function toSvg(html: string, opts?: RenderOptions): Promise<string>;
export function toBlob(html: string, opts?: RenderOptions): Promise<Blob>;
/** `data:image/png;base64,...` */
export function toDataURL(html: string, opts?: RenderOptions): Promise<string>;
export function toCanvas(canvas: HTMLCanvasElement | string, html: string, opts?: RenderOptions): Promise<HTMLCanvasElement>;
export const templates: Record<string, TemplateInfo>;
export function templateParts(id: string, values?: Record<string, string>): TemplateParts;
export function template(id: 'pr-banner' | 'og-card' | 'quote' | 'stat' | (string & {}), values?: Record<string, string>, opts?: RenderOptions): Promise<Uint8Array>;
export function templateDataURL(id: string, values?: Record<string, string>, opts?: RenderOptions): Promise<string>;
export function parseQuery(query: string): ParsedQuery;
/** '?html=<h1>Hi</h1>&css=..&width=600&height=300&scale=2&bg=%23fff' or '?template=pr-banner&title=Hi' -> data URL. Add format=svg for SVG. */
export function fromQuery(query: string, extra?: RenderOptions): Promise<string>;
/** Renders every img[data-hcf] under root. */
export function hydrate(root?: ParentNode): void;
/** hydrate() plus a MutationObserver for later additions/changes. Runs automatically unless the script URL has ?auto=0. */
export function observe(root?: Document): void;
export function fillFrame(text: string, vars: Record<string, number>): string;

declare const Hcf: {
  init: typeof init; render: typeof render; toSvg: typeof toSvg; toBlob: typeof toBlob; toDataURL: typeof toDataURL; toCanvas: typeof toCanvas;
  template: typeof template; templateDataURL: typeof templateDataURL; templateParts: typeof templateParts; templates: typeof templates;
  fromQuery: typeof fromQuery; parseQuery: typeof parseQuery; hydrate: typeof hydrate; observe: typeof observe; fillFrame: typeof fillFrame;
};
export default Hcf;
