import { build } from 'esbuild';
import { rmSync, writeFileSync, chmodSync, copyFileSync } from 'node:fs';
rmSync('dist', { recursive: true, force: true });
const common = { bundle: true, platform: 'node', target: 'node20', format: 'esm', packages: 'external', logLevel: 'warning' };
await build({ ...common, entryPoints: ['cli/cli.ts'], outfile: 'dist/cli.js', banner: { js: '#!/usr/bin/env node' } });
await build({ ...common, entryPoints: ['cli/index.ts'], outfile: 'dist/index.js' });
try { chmodSync('dist/cli.js', 0o755); } catch {}
writeFileSync('dist/index.d.ts', `export interface RenderOptions { html: string; css?: string; width?: number; height?: number; scale?: number; format?: 'png' | 'svg' | 'gif'; background?: string; fps?: number; frameCount?: number; frames?: string[] }
export interface RenderResult { body: Buffer; type: string }
export function renderImage(opts: RenderOptions): Promise<RenderResult>;
/** Same options as renderImage; resolves to a data:image/png;base64,... URL (or svg/gif per format). */
export function renderDataURL(opts: RenderOptions): Promise<string>;
export function renderLinkCard(url: string, opts?: { width?: number; height?: number; theme?: 'dark' | 'light'; format?: 'png' | 'svg'; scale?: number }): Promise<RenderResult & { info: { title: string; description: string; host: string; image?: string } }>;
export interface Template { id?: string; name: string; description?: string; html: string; css?: string; width: number; height: number; vars?: Record<string, string> }
export const GALLERY: Record<string, Template>;
export function fillTemplate(text: string, values: Record<string, string>, css?: boolean): string;
export function loadTemplate(id: string): Promise<Template | null>;
export function startServer(opts?: { port?: number; host?: string; domain?: string; cert?: string; key?: string }): Promise<import('node:http').Server>;
`);
console.log('built dist/cli.js, dist/index.js');
