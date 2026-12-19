import { randomBytes } from 'node:crypto';
import { redis } from './redis.js';

export type Template = { id?: string; name: string; description?: string; html: string; css?: string; width: number; height: number; vars?: Record<string, string> };

export const GALLERY: Record<string, Template> = {
  'pr-banner': {
    name: 'PR banner', description: 'Epic header image for a pull request or release.', width: 1200, height: 630,
    vars: { title: 'Add dark mode everywhere', repo: 'acme/web', author: 'octocat', number: '1234', additions: '482', deletions: '97', accent: '#7c3aed', accent2: '#ff7a59' },
    css: `.wrap{height:100%;padding:64px;background:linear-gradient(135deg,#0d1117 0%,#161b22 55%,{{accent|#7c3aed}} 140%);color:#e6edf3;justify-content:space-between}
.top{flex-direction:row;align-items:center;justify-content:space-between}
.chip{flex-direction:row;align-items:center;font-size:28px;color:#8b949e}
.badge{background:{{accent2|#ff7a59}};color:#fff;font-weight:700;font-size:26px;padding:8px 20px;border-radius:999px}
h1{font-size:84px;line-height:1.02;letter-spacing:-3px;margin:0;max-width:1000px}
.stats{flex-direction:row;align-items:center;font-size:34px;font-weight:700}
.add{color:#3fb950;margin-right:28px}.del{color:#f85149;margin-right:28px}.by{color:#8b949e;font-weight:400}`,
    html: `<div class="wrap"><div class="top"><div class="chip">{{repo|acme/web}}</div><div class="badge">PR #{{number|1234}}</div></div>
<h1>{{title|Add dark mode everywhere}}</h1>
<div class="stats"><span class="add">+{{additions|482}}</span><span class="del">−{{deletions|97}}</span><span class="by">by @{{author|octocat}}</span></div></div>`,
  },
  'og-card': {
    name: 'Social / OG card', description: 'Classic blog or link preview card.', width: 1200, height: 630,
    vars: { title: 'How we cut build times by 80%', subtitle: 'A practical guide', site: 'yourblog.dev', accent: '#7c3aed', accent2: '#ff7a59' },
    css: `.card{height:100%;padding:72px;background:linear-gradient(135deg,{{accent|#7c3aed}},{{accent2|#ff7a59}});color:#fff;justify-content:space-between}
.site{font-size:30px;font-weight:700;opacity:.9}h1{font-size:88px;line-height:1.02;letter-spacing:-3px;margin:0}.sub{font-size:36px;opacity:.88;margin-top:18px}`,
    html: `<div class="card"><div class="site">{{site|yourblog.dev}}</div><div><h1>{{title|How we cut build times by 80%}}</h1><div class="sub">{{subtitle|A practical guide}}</div></div></div>`,
  },
  quote: {
    name: 'Quote', description: 'Shareable quote card.', width: 1080, height: 1080,
    vars: { quote: 'Simplicity is the ultimate sophistication.', author: 'Leonardo da Vinci', role: 'Polymath', bg: '#0e0f13', accent: '#ff7a59' },
    css: `.q{height:100%;padding:96px;background:{{bg|#0e0f13}};color:#fff;justify-content:center}
.mark{font-size:220px;line-height:.6;color:{{accent|#ff7a59}};font-weight:700}blockquote{font-size:70px;line-height:1.15;font-weight:700;letter-spacing:-2px;margin:20px 0 48px}
.who{font-size:36px;font-weight:700}.role{font-size:28px;color:#8b90a0}`,
    html: `<div class="q"><div class="mark">“</div><blockquote>{{quote|Simplicity is the ultimate sophistication.}}</blockquote><div class="who">{{author|Leonardo da Vinci}}</div><div class="role">{{role|Polymath}}</div></div>`,
  },
  stat: {
    name: 'Big stat', description: 'One number, big. Great for changelogs and dashboards.', width: 1200, height: 630,
    vars: { label: 'Monthly active users', value: '128,400', delta: '+12.4%', accent: '#34d399' },
    css: `.s{height:100%;padding:72px;background:#0e0f13;color:#fff;justify-content:center}.l{font-size:36px;color:#8b90a0}
.v{font-size:200px;font-weight:700;letter-spacing:-8px;line-height:1.05}.d{font-size:48px;font-weight:700;color:{{accent|#34d399}}}`,
    html: `<div class="s"><div class="l">{{label|Monthly active users}}</div><div class="v">{{value|128,400}}</div><div class="d">{{delta|+12.4%}}</div></div>`,
  },
};

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cssSafe = (s: string) => s.replace(/[{};<>\\]|url\(|expression\(/gi, '');
const RE = /\{\{\s*([A-Za-z_][\w-]*)\s*(?:\|([^}]*))?\}\}/g;

/** Replaces {{name|default}} for names that have a value or a default; leaves others ({{t}} for GIF) untouched. */
export function fillTemplate(text: string, values: Record<string, string>, css = false): string {
  return text.replace(RE, (m, name, def) => {
    const v = values[name] ?? def;
    if (v === undefined) return m;
    return css ? cssSafe(String(v)) : esc(String(v));
  });
}

export const variablesOf = (t: { html: string; css?: string }) =>
  [...new Set([...(t.html + ' ' + (t.css ?? '')).matchAll(RE)].map((m) => m[1]))].filter((v) => !['t', 'i', 'n'].includes(v));

export async function loadTemplate(id: string): Promise<Template | null> {
  if (GALLERY[id]) return { id, ...GALLERY[id] };
  if (!redis || !/^[A-Za-z0-9]{6,16}$/.test(id)) return null;
  const t: any = await redis.hgetall(`tpl:${id}`);
  if (!t?.html) return null;
  return { id, name: t.name || id, html: t.html, css: t.css || '', width: Number(t.width) || 1200, height: Number(t.height) || 630 };
}

export async function saveTemplate(t: { name?: string; html: string; css?: string; width?: number; height?: number }) {
  if (!redis) throw new Error('Saved templates need Redis (UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN). The built-in gallery works without it.');
  if (!t.html || typeof t.html !== 'string') throw new Error('"html" is required');
  if (t.html.length + (t.css ?? '').length > 50_000) throw new Error('Template too large (50 KB max).');
  const id = randomBytes(6).toString('base64url').replace(/[-_]/g, 'x').slice(0, 8);
  await redis.hset(`tpl:${id}`, { name: String(t.name ?? 'Untitled').slice(0, 80), html: t.html, css: t.css ?? '', width: Number(t.width) || 1200, height: Number(t.height) || 630, created: Date.now() });
  return id;
}
