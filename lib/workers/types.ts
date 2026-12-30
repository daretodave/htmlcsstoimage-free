// The worker API surface as TypeScript declarations. One source of truth: the IDE (Monaco addExtraLib),
// `hcf worker types`, the "Ask Claude" system prompt and the docs all read this string.
export const CTX_DTS = `/** What a Worker is handed on every run. Nothing else exists: no fs, process, require, import, fetch or timers. */
declare type Format = 'png' | 'gif' | 'mp4' | 'webm' | 'svg';

declare interface RenderOptions {
  /** HTML markup to draw. Not a browser, but most static CSS works: flexbox, grid, tables, boxes and form controls in a line of text, filters, SVG. No JavaScript. Max 200 KB with css. */
  html: string;
  /** Extra CSS. */
  css?: string;
  /** Pixels, 16-4000 (GIF 1000, video 1280). Default 1200 (GIF 600, video 640). */
  width?: number;
  /** Pixels, 16-4000. Default: auto. */
  height?: number;
  /** Pixel ratio 0.25-4 (png/svg). Default 1. */
  scale?: number;
  /** Output format. Default: the extension of the URL that was called (ctx.format). */
  format?: Format;
  /** Video/GIF length in seconds (video default 3, max 6). Animate with CSS @keyframes, or with {{t}} (0..1), {{i}}, {{n}}, {{s}} and math in html/css. */
  duration?: number;
  /** Frames per second, 1-30. */
  fps?: number;
  /** Explicit frame count for GIF (2-60). */
  frameCount?: number;
  /** CSS color behind the image. GIF/video default white. */
  background?: string;
  /** Browser-style block layout: body margin, margin collapsing, list markers, float. Default false (block elements are stacked like a flex column). */
  standards?: boolean;
}

/** What ctx.render() returns. Return it from your function to answer the request. */
declare interface Result {
  readonly type: string;
  readonly format: Format;
  readonly width?: number;
  readonly height?: number;
  readonly bytes: number;
}

declare interface FetchInit {
  method?: 'GET' | 'POST';
  /** A few safe headers (accept, authorization, content-type, x-api-key, user-agent...). */
  headers?: Record<string, string>;
  /** Up to 100 KB. */
  body?: string;
}

declare interface FetchResponse {
  readonly ok: boolean;
  readonly status: number;
  readonly headers: { get(name: string): string | null };
  text(): Promise<string>;
  json(): Promise<any>;
}

declare interface Ctx {
  /** Query-string and JSON-body values of the request, as strings. Keys: letters, digits, _ . - */
  readonly params: Readonly<Record<string, string | undefined>>;
  /** The output format asked for by the URL extension: /w/you/name.png -> 'png'. */
  readonly format: Format;
  /** This worker. */
  readonly worker: { readonly name: string; readonly version: number; readonly owner: string };

  /** Draw HTML/CSS with the built-in renderer. Safe-for-work only. At most 3 renders per run.
   *  Return the result: return ctx.render({ html, css, width: 1200, height: 630 }). */
  render(options: RenderOptions): Promise<Result>;

  /** Ask Claude. Plain text in, plain text out. 50 calls per account per UTC day (shared by all your workers),
   *  unmetered if you set a secret named ANTHROPIC_API_KEY. Safe-for-work prompts only. At most 6 per run. */
  claude(
    /** What to ask. Plain text, safe for work, up to 12000 characters. */
    prompt: string,
    options?: {
    /** Extra instructions for this call (appended after the built-in safety rules). Up to 6000 characters. */
    system?: string;
    /** Output cap in tokens, 1-3000. Default 1500. */
    maxTokens?: number;
  }): Promise<string>;

  /** Public https only: no private networks, 1 MB response cap, 6 s per request, 8 requests per run. */
  fetch(url: string, init?: FetchInit): Promise<FetchResponse>;

  /** Your secrets (set in the dashboard or with \`hcf secret set\`). Values never appear in logs or errors. */
  readonly secrets: { get(name: string): string | undefined; has(name: string): boolean };

  /** Small key/value store private to this worker. Values are JSON. ttl in seconds (default 3600, max 30 days). */
  readonly cache: {
    get<T = any>(key: string): Promise<T | null>;
    set(key: string, value: any, options?: { ttl?: number }): Promise<void>;
  };

  /** Shown in the run logs (also console.log). Secret values are redacted. */
  log(...args: any[]): void;
  /** Milliseconds since the epoch. */
  now(): number;
}

declare const console: { log(...a: any[]): void; info(...a: any[]): void; warn(...a: any[]): void; error(...a: any[]): void; debug(...a: any[]): void };

// Small web-style helpers that exist inside the sandbox. Math.random() is seeded by the request params (same input, same output).
declare class URLSearchParams {
  constructor(init?: string | Record<string, string> | [string, string][]);
  get(name: string): string | null; getAll(name: string): string[]; has(name: string): boolean;
  append(name: string, value: string): void; set(name: string, value: string): void; delete(name: string): void;
  forEach(cb: (value: string, key: string) => void): void; entries(): IterableIterator<[string, string]>; toString(): string;
  [Symbol.iterator](): IterableIterator<[string, string]>;
}
declare class URL {
  constructor(url: string, base?: string);
  readonly protocol: string; readonly host: string; readonly hostname: string; readonly port: string;
  readonly pathname: string; readonly search: string; readonly hash: string; readonly origin: string; readonly href: string;
  readonly searchParams: URLSearchParams; toString(): string;
}
declare class TextEncoder { encode(s?: string): Uint8Array; }
declare class TextDecoder { decode(b: Uint8Array): string; }
declare function btoa(s: string): string;
declare function atob(s: string): string;
`;

export const LIMITS = {
  sourceBytes: 64 * 1024,
  cpuMs: 4000,        // VM execution time (interrupt handler); awaiting host calls does not count
  wallMs: 45_000,     // whole run, including renders and Claude
  memoryBytes: 64 * 1024 * 1024,
  stackBytes: 512 * 1024,
  hostCalls: 40,
  renders: 3,
  claudeCalls: 6,
  fetches: 8,
  maxRenderHtml: 200_000,
  maxResponseBytes: 4_400_000,   // Vercel functions cap responses at 4.5 MB
  maxCacheBytes: 300_000,        // <= 400 KB once base64-encoded
  maxLogLines: 100,
  maxLogBytes: 16 * 1024,
  maxWorkers: 25,
  maxSecrets: 20,
  versionsKept: 10,
  claudePerDay: 50,
} as const;

