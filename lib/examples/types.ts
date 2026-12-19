// Shapes of the first-party example content (50 Foundry workers, 50 community templates). Pure data: reviewable, seeded by scripts/seed-examples.ts.

export type WorkerCategory = 'stat' | 'social' | 'badge' | 'dataviz' | 'animated' | 'fetch' | 'claude';

export type ExampleWorker = {
  /** Stable slug (a-z, 0-9, dashes; the Foundry URL is /foundry/hcf/<name>). Never rename one after it is seeded. */
  name: string;
  title: string;
  /** At most 200 characters. */
  description: string;
  /** 2 to 4 tags (2-20 chars: lowercase letters, digits, dashes). */
  tags: string[];
  category: WorkerCategory;
  /** The TypeScript worker (Ctx API), at most 8 KB (the anonymous demo limit). */
  source: string;
  /** Sample parameters stored with the entry (the Foundry run box starts from these). Every worker must also render with {}. */
  params: Record<string, string>;
  /** Uses ctx.fetch: the anonymous demo cannot run it (it can be forked). */
  needsFetch?: boolean;
  /** Recommended cache setting once someone deploys it ('input' for Claude workers). Also written in the source header. */
  cache?: 'none' | 'input' | 'forever';
  /** Offline recordings used by the seed, the tests and the contact sheet: fetch answers by URL substring, and the canned Claude reply. */
  fixtures?: { fetch?: Record<string, unknown>; claude?: string };
  /** Skip the "frame at t=0 equals frame at t=1" loop check (for animations that intentionally play once, like a typewriter). */
  noLoopCheck?: boolean;
};

export type ExampleTemplate = {
  /** Stable slug, only used to keep the seed idempotent (maps to the content-addressed template id). Never rename one after it is seeded. */
  slug: string;
  title: string;
  /** At most 220 characters. */
  description: string;
  category: 'og' | 'social' | 'document' | 'banner' | 'badge' | 'data' | 'animated' | 'misc';
  html: string;
  css: string;
  width: number;
  height: number;
  format: 'png' | 'gif' | 'mp4';
  duration?: number;
  fps?: number;
  noLoopCheck?: boolean;
};
