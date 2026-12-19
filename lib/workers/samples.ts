// The sample workers shown in the home-page hero, seeded into the Foundry, and used by the tests.
// One source of truth: the hero fetches them from /api/workers?action=samples, scripts/seed-foundry.ts publishes them.
// Written with String.raw and no backticks or ${ inside the sources, so they embed safely.

export type Sample = { id: string; title: string; blurb: string; tags: string[]; source: string; params: Record<string, string>; claude: boolean; needsFetch: boolean };

const STAT_CARD = String.raw`// Stat card: a big number on a dark card.  GET /w/<you>/stat-card.png?label=Signups&value=12,480&delta=%2B8.2%25&color=34d399
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const label = (p.label ?? 'Renders served').slice(0, 40);
  const value = (p.value ?? '1,284,093').slice(0, 14);
  const delta = (p.delta ?? '+12.4%').slice(0, 10);
  const color = /^[0-9a-f]{6}$/i.test(p.color ?? '') ? '#' + p.color : '#ff7a59';
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');

  const html =
    '<div class="card">' +
      '<div class="top"><div class="dot"></div><div class="label">' + esc(label) + '</div></div>' +
      '<div class="value">' + esc(value) + '</div>' +
      '<div class="row"><div class="delta">' + esc(delta) + '</div><div class="note">vs last week</div></div>' +
      '<div class="bar"></div>' +
    '</div>';
  const css =
    '.card{width:100%;height:100%;display:flex;flex-direction:column;justify-content:center;padding:64px 72px;' +
    'background:linear-gradient(135deg,#171923,#0a0b10)}' +
    '.top{display:flex;align-items:center;gap:14px}' +
    '.dot{width:16px;height:16px;border-radius:8px;background:' + color + '}' +
    '.label{font-size:34px;color:#aab0c4;letter-spacing:2px}' +
    '.value{font-size:170px;font-weight:800;color:#ffffff;letter-spacing:-6px;line-height:1.05;margin:18px 0 8px}' +
    '.row{display:flex;align-items:center;gap:18px}' +
    '.delta{font-size:36px;font-weight:700;color:#0a0b10;background:' + color + ';padding:6px 22px;border-radius:30px}' +
    '.note{font-size:28px;color:#6f7690}' +
    '.bar{height:10px;margin-top:44px;border-radius:5px;background:linear-gradient(90deg,' + color + ',#7c3aed)}';

  ctx.log('stat card for', label, 'in', color);
  return ctx.render({ html, css, width: 1200, height: 630 });
}
`;

const CLAUDE_POSTER = String.raw`// Claude poster: Claude writes the copy and picks the colors, the renderer draws it. One Claude call.
//   GET /w/<you>/claude-poster.png?topic=a+dragon+who+runs+a+bakery
export default async function (ctx: Ctx): Promise<Result> {
  const topic = (ctx.params.topic ?? 'a dragon who runs a bakery').trim().slice(0, 80);

  const answer = await ctx.claude(
    'Design a bold poster about: ' + topic + '\n' +
    'Reply with exactly these 5 lines and nothing else:\n' +
    'HEADLINE: 2 to 4 words, ALL CAPS\n' +
    'TAGLINE: under 60 characters\n' +
    'COLOR1: #rrggbb (very dark background)\n' +
    'COLOR2: #rrggbb (bright accent)\n' +
    'COLOR3: #rrggbb (second accent)',
    { maxTokens: 120, system: 'Be punchy, playful and bold. Plain ASCII letters only.' });

  const pick = (k: string, d: string) => ((answer.match(new RegExp('^' + k + ':\\s*(.+)$', 'mi')) ?? [])[1] ?? d).trim();
  const hex = (k: string, d: string) => { const v = pick(k, d); return /^#[0-9a-f]{6}$/i.test(v) ? v : d; };
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const headline = pick('HEADLINE', topic.toUpperCase()).toUpperCase().slice(0, 28);
  const tagline = pick('TAGLINE', 'Made by Claude, drawn by a Worker').slice(0, 70);
  const bg = hex('COLOR1', '#12091f'), a = hex('COLOR2', '#ff7a59'), b = hex('COLOR3', '#7c3aed');
  ctx.log('claude said:', headline, '|', tagline, '|', bg, a, b);

  const html =
    '<div class="p">' +
      '<div class="glow1"></div><div class="glow2"></div><div class="slash"></div>' +
      '<div class="chip">' + esc(topic) + '</div>' +
      '<div class="h">' + esc(headline) + '</div>' +
      '<div class="t">' + esc(tagline) + '</div>' +
      '<div class="foot">written by Claude  /  drawn by a Worker</div>' +
    '</div>';
  const css =
    '.p{width:100%;height:100%;position:relative;overflow:hidden;background:' + bg + ';display:flex;flex-direction:column;justify-content:center;padding:0 80px}' +
    '.glow1{position:absolute;left:-160px;top:-200px;width:700px;height:700px;border-radius:350px;background:radial-gradient(circle,' + a + ' 0%,rgba(0,0,0,0) 68%);opacity:.55}' +
    '.glow2{position:absolute;right:-180px;bottom:-260px;width:820px;height:820px;border-radius:410px;background:radial-gradient(circle,' + b + ' 0%,rgba(0,0,0,0) 68%);opacity:.7}' +
    '.slash{position:absolute;right:140px;top:-60px;width:34px;height:820px;background:' + a + ';transform:rotate(24deg);opacity:.9}' +
    '.chip{position:absolute;left:80px;top:54px;font-size:24px;letter-spacing:3px;color:' + a + ';border:3px solid ' + a + ';padding:6px 20px;border-radius:30px}' +
    '.h{font-size:124px;font-weight:800;line-height:.98;letter-spacing:-4px;color:#ffffff;max-width:900px}' +
    '.t{font-size:40px;color:' + a + ';margin-top:26px;font-weight:600}' +
    '.foot{position:absolute;left:80px;bottom:44px;font-size:22px;color:#ffffff99;letter-spacing:2px}';
  return ctx.render({ html, css, width: 1200, height: 630 });
}
`;

const FETCH_CARD = String.raw`// Fetch JSON -> card: read a number from any public JSON API and draw it.
//   GET /w/<you>/fetch-card.png?url=https://hcf.kit.dave.blue/api/count&field=total&title=Renders+served
// Needs an account: ctx.fetch is switched off in the anonymous demo. Public https only, 1 MB, 6 s.
export default async function (ctx: Ctx): Promise<Result> {
  const url = ctx.params.url ?? 'https://hcf.kit.dave.blue/api/count';
  const field = ctx.params.field ?? 'total';
  const title = (ctx.params.title ?? 'Renders served so far').slice(0, 48);

  const res = await ctx.fetch(url, { headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error('GET ' + url + ' answered HTTP ' + res.status);
  const data: any = await res.json();
  const raw = field.split('.').reduce((o: any, k: string) => (o == null ? undefined : o[k]), data);
  const text = raw === undefined || raw === null ? 'n/a' : String(raw);
  const value = /^\d+$/.test(text) ? text.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : text.slice(0, 16);
  const host = new URL(url).hostname;
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');

  const html =
    '<div class="c"><div class="k">LIVE FROM ' + esc(host.toUpperCase()) + '</div>' +
    '<div class="v">' + esc(value) + '</div><div class="t">' + esc(title) + '</div>' +
    '<div class="s">' + esc(field) + ' / fetched just now</div></div>';
  const css =
    '.c{width:100%;height:100%;display:flex;flex-direction:column;justify-content:center;padding:0 80px;background:linear-gradient(120deg,#0b1220,#0d2b2a 60%,#0a0b10)}' +
    '.k{font-size:26px;letter-spacing:5px;color:#34d399}' +
    '.v{font-size:190px;font-weight:800;color:#ffffff;letter-spacing:-7px;line-height:1.05;margin:12px 0}' +
    '.t{font-size:44px;color:#c7d2fe;font-weight:600}' +
    '.s{font-size:24px;color:#6b7a99;margin-top:30px}';
  return ctx.render({ html, css, width: 1200, height: 630 });
}
`;

export const SAMPLES: Sample[] = [
  { id: 'stat-card', title: 'Stat card', blurb: 'A big number on a dark card, from ?label, ?value, ?delta and ?color.', tags: ['card', 'dashboard', 'starter'], source: STAT_CARD, params: { label: 'Renders served', value: '1,284,093', delta: '+12.4%', color: 'ff7a59' }, claude: false, needsFetch: false },
  { id: 'claude-poster', title: 'Claude poster', blurb: 'Claude writes the headline and picks the palette for any topic; the renderer draws the poster.', tags: ['claude', 'poster', 'ai'], source: CLAUDE_POSTER, params: { topic: 'a dragon who runs a bakery' }, claude: true, needsFetch: false },
  { id: 'fetch-card', title: 'Fetch JSON to card', blurb: 'Read one number from any public JSON API with ctx.fetch and draw it as a live card.', tags: ['fetch', 'api', 'card'], source: FETCH_CARD, params: { url: 'https://hcf.kit.dave.blue/api/count', field: 'total', title: 'Renders served so far' }, claude: false, needsFetch: true },
];

/** Fun, safe-for-work topics the hero picks from at random. */
export const POSTER_TOPICS = ['a dragon who runs a bakery', 'a robot learning to surf', 'the first cat on Mars', 'a lighthouse that hosts jazz night', 'penguins starting a punk band', 'a tiny library inside a teapot', 'the world snail racing championship', 'a wizard who only does laundry', 'moon gardening club', 'a submarine full of houseplants'];
