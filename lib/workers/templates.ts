// Starter workers shown in the IDE ("New worker"). Written with single quotes and string concatenation only (no template literals) so the sources stay easy to embed.
import type { Settings } from './store.js';

const ONESHOT_SYSTEM = [
  "You are the one-shot designer inside htmlcsstoimage.app. The user describes an image; you answer with HTML and CSS that a small renderer (NOT a browser) draws.",
  "CONTENT RULES (mandatory): safe for work and friendly for all ages: no sexual or suggestive content, hate, violence, harassment, drugs, profanity or politics; no real people; no real brands. If the request is not safe, still answer with a friendly generic design about free images instead.",
  "RENDERER RULES",
  "- Supported: flexbox (display:flex, flex-direction, align-items, justify-content, gap), position:absolute/relative, width/height, padding/margin, linear-gradient and radial-gradient (rgba stops ok), box-shadow, border, border-radius, opacity, transform (translate/rotate/scale), overflow:hidden, letter-spacing, text-align, font-size/weight/line-height.",
  "- NOT supported: CSS grid, float, calc(), pseudo-elements, @media, filter, backdrop-filter, animations, CSS variables, JavaScript, any image or URL, emoji, arrows or symbols (only a Latin Inter font exists: use plain ASCII words).",
  "- Every element with more than one child needs display:flex. The root must be <div class='s'> and the CSS must start with .s{width:100%;height:100%;position:relative;overflow:hidden;background:...}. Use single quotes for HTML attributes.",
  "- Canvas: 1200px by 630px. Use absolute px values for that size. Still image: never use {{ }}.",
  "OUTPUT FORMAT (strict, nothing else, no markdown fences, no prose):",
  "===HTML===",
  "<the html, may span several lines>",
  "===CSS===",
  "<the css, may span several lines>",
  "Keep html under 1500 characters and css under 3000 characters.",
].join('\n');

const oneShot = `// Claude one-shot: describe a picture in the URL, Claude designs it, the renderer draws it.
//   GET /w/<you>/oneshot.png?prompt=a+neon+sunrise+poster+for+a+jazz+night
// Settings: "Cache forever per input" means every distinct prompt is designed (and billed to your 50 Claude calls a day) only once.
export default async function (ctx: Ctx): Promise<Result> {
  const prompt = (ctx.params.prompt ?? 'a friendly welcome card for new developers').trim().slice(0, 200);
  if (prompt.length < 3) throw new Error('Add ?prompt=... (3-200 characters).');

  const answer = await ctx.claude('Mode: image (1200x630 still image).\\nRequest: ' + prompt, { system: SYSTEM, maxTokens: 2600 });

  const m = answer.match(/===HTML===\\s*([\\s\\S]*?)\\s*===CSS===\\s*([\\s\\S]*)$/);
  if (!m) throw new Error('Claude answered in an unexpected shape. Try rewording the prompt.');
  const html = m[1].trim().slice(0, 2400);
  const css = m[2].replace(/\`\`\`/g, '').trim().slice(0, 4200);
  if (!/class=['"]s['"]/.test(html)) throw new Error('Claude did not return the expected root element. Try again.');
  // the same guard the website uses: no scripts, frames, imports or remote URLs
  if (/<script|<iframe|<link|<object|<embed|@import|javascript:|expression\\(|url\\(\\s*['"]?\\s*(https?:|\\/\\/|data:)|(src|href)\\s*=\\s*['"]?\\s*(https?:|\\/\\/)/i.test(html + css)) throw new Error('Claude returned markup that is not allowed. Try again.');
  ctx.log('prompt:', prompt, '| html', html.length, 'chars | css', css.length, 'chars');

  return ctx.render({ html, css, width: 1200, height: 630 });
}

const SYSTEM = ${JSON.stringify(ONESHOT_SYSTEM)};
`;

const hello = `// Hello card: GET /w/<you>/hello.png?name=Ada&color=7c3aed   (also try .gif or .svg)
export default async function (ctx: Ctx): Promise<Result> {
  const name = (ctx.params.name ?? 'World').slice(0, 60);
  const color = /^[0-9a-f]{6}$/i.test(ctx.params.color ?? '') ? '#' + ctx.params.color : '#ff7a59';
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');

  const html = '<div class="card"><div class="small">Hello from a Worker</div><div class="big">Hello, ' + esc(name) + '!</div><div class="bar"></div></div>';
  const css =
    '.card{width:100%;height:100%;display:flex;flex-direction:column;justify-content:center;padding:80px;background:linear-gradient(135deg,#0e0f13,#1d1840)}' +
    '.small{font-size:30px;color:#9aa0b0;letter-spacing:2px;text-transform:uppercase}' +
    '.big{font-size:104px;font-weight:700;color:#fff;margin-top:16px;letter-spacing:-3px}' +
    '.bar{margin-top:40px;width:220px;height:14px;border-radius:7px;background:' + color + '}';

  return ctx.render({ html, css, width: 1200, height: 630 });
}
`;

const fetchJson = `// Fetch JSON -> card: GET /w/<you>/repo.png?repo=daretodave/htmlcsstoimage-free
// Shows ctx.fetch (public https only) and ctx.cache (keeps the GitHub answer for 10 minutes).
export default async function (ctx: Ctx): Promise<Result> {
  const repo = ctx.params.repo ?? 'daretodave/htmlcsstoimage-free';
  if (!/^[\\w.-]{1,39}\\/[\\w.-]{1,100}$/.test(repo)) throw new Error('repo must look like owner/name');

  let info = await ctx.cache.get<{ name: string; description: string; stars: number; forks: number }>('repo:' + repo);
  if (!info) {
    const res = await ctx.fetch('https://api.github.com/repos/' + repo, { headers: { accept: 'application/vnd.github+json' } });
    if (!res.ok) throw new Error('GitHub answered ' + res.status + ' for ' + repo);
    const j = await res.json();
    info = { name: String(j.full_name), description: String(j.description ?? '').slice(0, 140), stars: Number(j.stargazers_count) || 0, forks: Number(j.forks_count) || 0 };
    await ctx.cache.set('repo:' + repo, info, { ttl: 600 });
  }
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');

  const html = '<div class="c"><div class="n">' + esc(info.name) + '</div><div class="d">' + esc(info.description || 'No description') + '</div>' +
    '<div class="row"><div class="stat"><b>' + info.stars + '</b> stars</div><div class="stat"><b>' + info.forks + '</b> forks</div></div></div>';
  const css =
    '.c{width:100%;height:100%;display:flex;flex-direction:column;justify-content:center;padding:70px;background:linear-gradient(135deg,#0e0f13,#16283f)}' +
    '.n{font-size:68px;font-weight:700;color:#fff;letter-spacing:-2px}.d{font-size:32px;color:#9aa0b0;margin-top:18px;line-height:1.4}' +
    '.row{display:flex;gap:28px;margin-top:44px}.stat{font-size:30px;color:#c4b5fd;padding:12px 24px;border:2px solid #4b3b8f;border-radius:14px}.stat b{color:#fff}';

  return ctx.render({ html, css, width: 1200, height: 630 });
}
`;

export const TEMPLATES: Record<string, { title: string; description: string; settings: Settings; source: string }> = {
  oneshot: { title: 'Claude one-shot', description: 'Takes ?prompt=, asks Claude for HTML+CSS, renders it. Cached forever per prompt.', settings: { cache: 'input', public: false, publicKeyAllowed: true }, source: oneShot },
  hello: { title: 'Hello card', description: 'The smallest useful worker: params in, a card out.', settings: { cache: 'input', public: true, publicKeyAllowed: false }, source: hello },
  repo: { title: 'Fetch JSON -> card', description: 'ctx.fetch + ctx.cache: a GitHub repo card.', settings: { cache: 'none', public: true, publicKeyAllowed: false }, source: fetchJson },
};
