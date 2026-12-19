import type { ExampleWorker } from '../types.js';

// Five workers that read a public, keyless JSON API with ctx.fetch and draw the answer. ctx.fetch is off in the anonymous demo: fork them to run for real.
// Every one wraps the request in try/catch and draws a designed "unavailable" card when the API fails, so a URL embedded in a README never shows an error.

const GITHUB_USER_CARD = String.raw`// GitHub user card: name, bio and counts from the public GitHub API. Needs an account (ctx.fetch is off in the anonymous demo).
//   GET /w/hcf/github-user-card.png?login=octocat
export default async function (ctx: Ctx): Promise<Result> {
  const login = /^[A-Za-z0-9-]{1,39}$/.test(ctx.params.login ?? '') ? ctx.params.login! : 'octocat';
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '...' : s);

  let u: any = null;
  try {
    // api.github.com refuses requests without a User-Agent
    const res = await ctx.fetch('https://api.github.com/users/' + login, { headers: { accept: 'application/vnd.github+json', 'user-agent': 'hcf-worker' } });
    if (res.ok) u = await res.json();
    else ctx.log('github answered HTTP ' + res.status);
  } catch (e) { ctx.log('github fetch failed'); }
  const ok = !!u && typeof u === 'object' && typeof u.login === 'string';

  const name = ok ? cut(String(u.name || u.login), 30) : '@' + login;
  const handle = ok ? '@' + String(u.login) : 'github.com';
  const bio = ok ? cut(String(u.bio || 'No bio yet.'), 110) : 'GitHub did not answer just now, so there is nothing to show yet. Try again in a minute.';
  const year = ok && u.created_at ? String(u.created_at).slice(0, 4) : '----';
  const num = (v: any) => (ok && Number.isFinite(Number(v)) ? String(Number(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',') : '-');
  const stats: [string, string][] = [['Repositories', num(u?.public_repos)], ['Followers', num(u?.followers)], ['Following', num(u?.following)], ['Joined', year]];
  const initial = esc((ok ? String(u.login) : login).charAt(0).toUpperCase());

  const html =
    '<div class="c"><div class="top"><div class="av">' + initial + '</div><div class="who"><div class="nm">' + esc(name) + '</div><div class="hd">' + esc(handle) + '</div></div></div>' +
    '<div class="bio">' + esc(bio) + '</div>' +
    '<div class="st">' + stats.map(([k, v]) => '<div class="t"><div class="v">' + esc(v) + '</div><div class="k">' + k + '</div></div>').join('') + '</div></div>';
  const css =
    '.c{box-sizing:border-box;width:100%;height:100%;padding:70px 84px;display:flex;flex-direction:column;justify-content:space-between;background:linear-gradient(145deg,#0d1117,#161b27)}' +
    '.top{display:flex;flex-direction:row;align-items:center;gap:40px}' +
    '.av{width:170px;height:170px;border-radius:85px;display:flex;align-items:center;justify-content:center;font-size:96px;font-weight:800;color:#0d1117;background:linear-gradient(135deg,' + (ok ? '#3fb950,#2dd4bf' : '#6e7681,#8b949e') + ')}' +
    '.who{display:flex;flex-direction:column}.nm{font-size:76px;font-weight:800;color:#f0f6fc;letter-spacing:-2px;line-height:1.05}.hd{font-size:36px;color:#8b949e;margin-top:8px}' +
    '.bio{font-size:38px;line-height:1.35;color:#c9d1d9;max-width:960px}' +
    '.st{display:flex;flex-direction:row;gap:22px}.t{flex:1;display:flex;flex-direction:column;padding:22px 26px;border-radius:18px;background:#1c2230;border:2px solid #2a3142}' +
    '.v{font-size:54px;font-weight:800;color:' + (ok ? '#3fb950' : '#6e7681') + ';letter-spacing:-1px}.k{font-size:24px;color:#8b949e;margin-top:4px;letter-spacing:1px}';
  return ctx.render({ html, css, width: 1200, height: 630 });
}
`;

const NPM_PACKAGE_CARD = String.raw`// Package card: latest version, licence and size of a package in the public npm registry. Needs an account (ctx.fetch is off in the anonymous demo).
//   GET /w/hcf/npm-package-card.png?pkg=lodash
export default async function (ctx: Ctx): Promise<Result> {
  const raw = ctx.params.pkg ?? 'lodash';
  const pkg = /^(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/.test(raw) && raw.length <= 60 ? raw : 'lodash';
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '...' : s);

  let d: any = null;
  try {
    const res = await ctx.fetch('https://registry.npmjs.org/' + pkg.replace('/', '%2f') + '/latest', { headers: { accept: 'application/json', 'user-agent': 'hcf-worker' } });
    if (res.ok) d = await res.json();
    else ctx.log('registry answered HTTP ' + res.status);
  } catch (e) { ctx.log('registry fetch failed'); }
  const ok = !!d && typeof d === 'object' && typeof d.name === 'string' && typeof d.version === 'string';

  const kb = ok && Number(d.dist?.unpackedSize) > 0 ? (Number(d.dist.unpackedSize) / 1024 >= 1024 ? (Number(d.dist.unpackedSize) / 1048576).toFixed(1) + ' MB' : Math.round(Number(d.dist.unpackedSize) / 1024) + ' KB') : 'n/a';
  const deps = ok && d.dependencies && typeof d.dependencies === 'object' ? Object.keys(d.dependencies).length : 0;
  const lic = ok ? cut(String(typeof d.license === 'string' ? d.license : d.license?.type ?? 'n/a'), 16) : 'n/a';
  const keys = ok && Array.isArray(d.keywords) ? d.keywords.slice(0, 5).map((k: any) => cut(String(k), 16)) : [];
  const facts: [string, string][] = [['License', lic], ['Dependencies', ok ? String(deps) : '-'], ['Unpacked size', kb]];

  const html =
    '<div class="c"><div class="h"><div class="chip">PACKAGE</div><div class="ver">' + (ok ? 'v' + esc(cut(String(d.version), 14)) : 'offline') + '</div></div>' +
    '<div class="mid"><div class="nm">' + esc(cut(ok ? String(d.name) : pkg, 28)) + '</div>' +
    '<div class="ds">' + esc(ok ? cut(String(d.description || 'No description.'), 130) : 'The registry did not answer just now. Try again in a minute.') + '</div>' +
    (keys.length ? '<div class="kw">' + keys.map((k: string) => '<div class="k1">' + esc(k) + '</div>').join('') + '</div>' : '') + '</div>' +
    '<div class="ft">' + facts.map(([k, v]) => '<div class="f"><div class="fv">' + esc(v) + '</div><div class="fk">' + k + '</div></div>').join('') + '</div></div>';
  const css =
    '.c{box-sizing:border-box;width:100%;height:100%;padding:64px 80px;display:flex;flex-direction:column;justify-content:space-between;background:#fbf6ec}' +
    '.h{display:flex;flex-direction:row;align-items:center;justify-content:space-between}' +
    '.chip{font-size:24px;font-weight:700;letter-spacing:6px;color:#9a6a1f}' +
    '.ver{font-size:34px;font-weight:700;color:#ffffff;background:' + (ok ? '#4338ca' : '#9ca3af') + ';padding:8px 26px;border-radius:30px}' +
    '.nm{font-size:116px;font-weight:800;color:#1f1b2e;letter-spacing:-4px;line-height:1.05}' +
    '.ds{font-size:36px;color:#4b4760;line-height:1.35;margin-top:18px;max-width:980px}' +
    '.kw{display:flex;flex-direction:row;gap:12px;margin-top:26px}.k1{font-size:22px;font-weight:700;color:#4338ca;background:#e8e6fb;padding:6px 18px;border-radius:20px}' +
    '.ft{display:flex;flex-direction:row;gap:60px;border-top:3px solid #e6dcc6;padding-top:26px}' +
    '.f{display:flex;flex-direction:column}.fv{font-size:44px;font-weight:800;color:#1f1b2e}.fk{font-size:22px;color:#8a8470;letter-spacing:2px;margin-top:2px;text-transform:uppercase}';
  return ctx.render({ html, css, width: 1200, height: 630 });
}
`;

const WIKI_SUMMARY_CARD = String.raw`// Wikipedia summary card: the title, short description and first lines of any article. Needs an account (ctx.fetch is off in the anonymous demo).
//   GET /w/hcf/wiki-summary-card.png?title=Aurora
export default async function (ctx: Ctx): Promise<Result> {
  const title = (ctx.params.title ?? 'Aurora').trim().slice(0, 80) || 'Aurora';
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  // cut at a sentence end if one falls in the last part of the allowance, else at a word
  const brief = (s: string, n: number) => {
    if (s.length <= n) return s;
    const head = s.slice(0, n), dot = head.lastIndexOf('. ');
    return dot > n * 0.55 ? head.slice(0, dot + 1) : head.slice(0, head.lastIndexOf(' ')).replace(/[,;:(]$/, '') + '...';
  };

  let d: any = null;
  try {
    const res = await ctx.fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(title.replace(/ /g, '_')), { headers: { accept: 'application/json', 'user-agent': 'hcf-worker' } });
    if (res.ok) d = await res.json();
    else ctx.log('wikipedia answered HTTP ' + res.status);
  } catch (e) { ctx.log('wikipedia fetch failed'); }
  const ok = !!d && typeof d === 'object' && typeof d.extract === 'string' && d.extract.length > 0;

  const head = ok ? String(d.title || title).slice(0, 40) : title.slice(0, 40);
  const desc = ok && d.description ? String(d.description).slice(0, 70) : '';
  const body = ok ? brief(String(d.extract).replace(/\s*\([^)]*\)/g, (m) => (m.length > 40 ? '' : m)), 300) : 'Wikipedia did not answer just now, or there is no article with this exact title. Try again in a minute.';
  const size = head.length > 22 ? 76 : 104;

  const html =
    '<div class="c"><div class="bar"></div><div class="in"><div class="top">ENCYCLOPEDIA SUMMARY</div>' +
    '<div><div class="hd">' + esc(head) + '</div>' + (desc ? '<div class="de">' + esc(desc) + '</div>' : '') + '</div>' +
    '<div class="bd">' + esc(body) + '</div><div class="ft">From Wikipedia, the free encyclopedia</div></div></div>';
  const css =
    '.c{width:100%;height:100%;display:flex;flex-direction:row;background:#fbf9f4}' +
    '.bar{width:26px;background:' + (ok ? 'linear-gradient(180deg,#1d4ed8,#0ea5e9)' : '#b8b2a3') + '}' +
    '.in{box-sizing:border-box;flex:1;padding:52px 76px 44px 66px;display:flex;flex-direction:column;justify-content:space-between}' +
    '.top{font-size:22px;font-weight:700;letter-spacing:6px;color:#8a8470}' +
    '.hd{font-size:' + size + 'px;font-weight:800;color:#16213a;letter-spacing:-3px;line-height:1.05}' +
    '.de{margin-top:10px;font-size:32px;color:#1d4ed8;font-weight:700}' +
    '.bd{font-size:33px;line-height:1.42;color:#2e3445}' +
    '.ft{font-size:22px;color:#9a947f;border-top:2px solid #e8e2d2;padding-top:16px}';
  return ctx.render({ html, css, width: 1200, height: 630 });
}
`;

const HN_TOP_STORY = String.raw`// Top story card: the current #1 story of a public tech news feed (Hacker News API, no key). Needs an account (ctx.fetch is off in the anonymous demo).
//   GET /w/hcf/hn-top-story.png?rank=1
export default async function (ctx: Ctx): Promise<Result> {
  const rank = Math.min(10, Math.max(1, Math.round(Number(ctx.params.rank ?? 1)) || 1));
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '...' : s);
  const base = 'https://hacker-news.firebaseio.com/v0/';

  let it: any = null;
  try {
    // two requests: the ranked list of story ids, then the story itself
    const list = await ctx.fetch(base + 'topstories.json', { headers: { accept: 'application/json' } });
    const ids: any = list.ok ? await list.json() : null;
    if (Array.isArray(ids) && Number.isInteger(ids[rank - 1])) {
      const res = await ctx.fetch(base + 'item/' + ids[rank - 1] + '.json', { headers: { accept: 'application/json' } });
      if (res.ok) it = await res.json();
    }
  } catch (e) { ctx.log('feed fetch failed'); }
  const ok = !!it && typeof it === 'object' && typeof it.title === 'string';

  let host = 'discussion';
  try { if (ok && typeof it.url === 'string') host = new URL(it.url).hostname.replace(/^www\./, ''); } catch (e) { host = 'discussion'; }
  const title = ok ? cut(String(it.title), 120) : 'The feed is taking a break';
  const sub = ok ? 'by ' + cut(String(it.by ?? 'someone'), 20) : 'Nothing could be loaded just now. Try again in a minute.';
  const n = (v: any) => (Number.isFinite(Number(v)) ? String(Number(v)) : '0');
  const size = title.length > 80 ? 56 : title.length > 50 ? 68 : 80;

  const html =
    '<div class="c"><div class="top"><div class="rk">#' + rank + '</div><div class="lb">TOP STORY RIGHT NOW</div></div>' +
    '<div><div class="tt">' + esc(title) + '</div><div class="sb">' + esc(sub) + '</div></div>' +
    '<div class="ft">' + (ok ? '<div class="pill"><b>' + n(it.score) + '</b> points</div><div class="pill"><b>' + n(it.descendants) + '</b> comments</div>' : '') + '<div class="host">' + esc(cut(host, 34)) + '</div></div></div>';
  const css =
    '.c{box-sizing:border-box;width:100%;height:100%;padding:62px 80px;display:flex;flex-direction:column;justify-content:space-between;background:linear-gradient(160deg,#24201b,#14110e)}' +
    '.top{display:flex;flex-direction:row;align-items:center;gap:22px}' +
    '.rk{font-size:46px;font-weight:800;color:#14110e;background:' + (ok ? '#f59e0b' : '#6b625a') + ';padding:4px 24px;border-radius:14px}.lb{font-size:24px;font-weight:700;letter-spacing:6px;color:#a89c8d}' +
    '.tt{font-size:' + size + 'px;font-weight:800;color:#fff7ea;letter-spacing:-2px;line-height:1.08}.sb{font-size:32px;color:#a89c8d;margin-top:20px}' +
    '.ft{display:flex;flex-direction:row;align-items:center;gap:18px}' +
    '.pill{font-size:28px;color:#d9cdbd;background:#312b24;padding:10px 24px;border-radius:30px}.pill b{color:#f59e0b;font-size:32px}' +
    '.host{font-size:28px;color:#7e7365;margin-left:auto}';
  return ctx.render({ html, css, width: 1200, height: 630 });
}
`;

const WEATHER_CARD = String.raw`// Weather card: current temperature and conditions from Open-Meteo (free, no key). Needs an account (ctx.fetch is off in the anonymous demo).
//   GET /w/hcf/weather-card.png?name=Reykjavik&lat=64.15&lon=-21.94&units=c
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const place = (p.name ?? 'Reykjavik').slice(0, 24) || 'Reykjavik';
  const lat = Math.max(-90, Math.min(90, Number(p.lat ?? 64.15))), lon = Math.max(-180, Math.min(180, Number(p.lon ?? -21.94)));
  const fahrenheit = (p.units ?? 'c').toLowerCase() === 'f';
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');

  let cur: any = null;
  try {
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + (Number.isFinite(lat) ? lat : 64.15) + '&longitude=' + (Number.isFinite(lon) ? lon : -21.94) +
      '&current=temperature_2m,weather_code,wind_speed_10m&wind_speed_unit=kmh' + (fahrenheit ? '&temperature_unit=fahrenheit' : '');
    const res = await ctx.fetch(url, { headers: { accept: 'application/json' } });
    if (res.ok) cur = (await res.json())?.current;
    else ctx.log('open-meteo answered HTTP ' + res.status);
  } catch (e) { ctx.log('open-meteo fetch failed'); }
  const ok = !!cur && Number.isFinite(Number(cur.temperature_2m));

  // WMO weather codes -> a label, a kind of picture and a palette (sky top, sky bottom, ink)
  const code = ok ? Number(cur.weather_code) : -1;
  const kind = code === 0 || code === 1 ? 'sun' : code === 2 ? 'part' : code === 3 ? 'cloud' : code === 45 || code === 48 ? 'fog' : (code >= 51 && code <= 67) || (code >= 80 && code <= 82) ? 'rain' : (code >= 71 && code <= 77) || code === 85 || code === 86 ? 'snow' : code >= 95 ? 'storm' : 'none';
  const label = ({ sun: code === 0 ? 'Clear sky' : 'Mostly clear', part: 'Partly cloudy', cloud: 'Overcast', fog: 'Foggy', rain: 'Rain', snow: 'Snow', storm: 'Thunderstorm', none: 'No data' } as Record<string, string>)[kind];
  const pal = ({ sun: ['#38bdf8', '#fde68a'], part: ['#60a5fa', '#cbd5e1'], cloud: ['#64748b', '#94a3b8'], fog: ['#94a3b8', '#cbd5e1'], rain: ['#334155', '#64748b'], snow: ['#7dd3fc', '#e2e8f0'], storm: ['#1e1b4b', '#475569'], none: ['#475569', '#94a3b8'] } as Record<string, string[]>)[kind];
  const deg = ok ? Math.round(Number(cur.temperature_2m)) : null;
  const wind = ok && Number.isFinite(Number(cur.wind_speed_10m)) ? Math.round(Number(cur.wind_speed_10m)) + ' km/h' : '-';

  // the picture: only divs. A cloud is three circles on a rounded base.
  const cloud = (x: number, y: number, c: string) =>
    '<div class="ab" style="left:' + x + 'px;top:' + (y + 40) + 'px;width:230px;height:70px;border-radius:35px;background:' + c + '"></div>' +
    '<div class="ab" style="left:' + (x + 30) + 'px;top:' + y + 'px;width:100px;height:100px;border-radius:50px;background:' + c + '"></div>' +
    '<div class="ab" style="left:' + (x + 95) + 'px;top:' + (y + 14) + 'px;width:120px;height:120px;border-radius:60px;background:' + c + '"></div>';
  const sun = '<div class="ab" style="left:20px;top:0;width:190px;height:190px;border-radius:95px;background:#fcd34d;box-shadow:0 0 90px #fde68a"></div>';
  let art = '';
  if (kind === 'sun') art = sun;
  else if (kind === 'part') art = sun + cloud(90, 90, '#f1f5f9');
  else if (kind === 'cloud' || kind === 'storm' || kind === 'rain' || kind === 'snow') art = cloud(30, 20, kind === 'cloud' ? '#e2e8f0' : '#cbd5e1');
  else if (kind === 'fog') for (let i = 0; i < 4; i++) art += '<div class="ab" style="left:' + (20 + (i % 2) * 40) + 'px;top:' + (40 + i * 44) + 'px;width:200px;height:20px;border-radius:10px;background:#f1f5f9;opacity:.8"></div>';
  if (kind === 'rain' || kind === 'storm') for (let i = 0; i < 5; i++) art += '<div class="ab" style="left:' + (60 + i * 40) + 'px;top:150px;width:8px;height:44px;border-radius:4px;background:#7dd3fc;transform:rotate(18deg)"></div>';
  if (kind === 'snow') for (let i = 0; i < 6; i++) art += '<div class="ab" style="left:' + (56 + i * 32) + 'px;top:' + (160 + (i % 2) * 22) + 'px;width:14px;height:14px;border-radius:7px;background:#ffffff"></div>';
  if (kind === 'storm') art += '<div class="ab" style="left:150px;top:128px;width:34px;height:70px;background:#fde047;transform:rotate(20deg)"></div>';

  const html =
    '<div class="c"><div class="l"><div class="pl">' + esc(place) + '</div><div class="lb">' + (ok ? 'RIGHT NOW  /  ' + (fahrenheit ? 'FAHRENHEIT' : 'CELSIUS') : 'WEATHER') + '</div>' +
    '<div class="tp">' + (deg === null ? '?' : deg + '&deg;') + '</div>' +
    '<div class="cn">' + (ok ? esc(label) : 'Data unavailable right now') + '</div><div class="wn">' + (ok ? 'Wind ' + wind : 'Try again in a minute') + '</div></div>' +
    '<div class="art">' + art + '</div></div>';
  const css =
    '.c{box-sizing:border-box;width:100%;height:100%;padding:64px 90px;display:flex;flex-direction:row;align-items:center;justify-content:space-between;background:linear-gradient(160deg,' + pal[0] + ',' + pal[1] + ')}' +
    '.l{display:flex;flex-direction:column}.pl{font-size:60px;font-weight:800;color:#ffffff;letter-spacing:-1px}.lb{font-size:22px;font-weight:700;letter-spacing:6px;color:#ffffffbb;margin-top:6px}' +
    '.tp{font-size:230px;font-weight:800;color:#ffffff;letter-spacing:-10px;line-height:1.05;margin-top:14px}' +
    '.cn{font-size:46px;font-weight:700;color:#ffffff}.wn{font-size:30px;color:#ffffffcc;margin-top:8px}' +
    '.art{position:relative;width:260px;height:220px;transform:scale(1.35)}.ab{position:absolute}';
  return ctx.render({ html, css, width: 1200, height: 630 });
}
`;

export const FETCH_WORKERS: ExampleWorker[] = [
  {
    name: 'github-user-card', title: 'GitHub user card', category: 'fetch', tags: ['fetch', 'github', 'card'], needsFetch: true,
    description: 'Name, handle, bio, repositories, followers and join year of any GitHub user, read live from the public API. Falls back to a tidy offline card.',
    source: GITHUB_USER_CARD, params: { login: 'octocat' },
    fixtures: { fetch: { 'api.github.com/users/octocat': {
      login: 'octocat', id: 583231, node_id: 'MDQ6VXNlcjU4MzIzMQ==', type: 'User', site_admin: false, name: 'The Octocat', company: '@github', blog: 'https://github.blog', location: 'San Francisco',
      email: null, hireable: null, bio: 'A friendly cat-shaped mascot who loves helping people review pull requests.', twitter_username: null, public_repos: 8, public_gists: 8, followers: 17420, following: 9, created_at: '2011-01-25T18:44:36Z', updated_at: '2026-11-02T09:12:51Z',
    } } },
  },
  {
    name: 'npm-package-card', title: 'Package card', category: 'fetch', tags: ['fetch', 'npm', 'card'], needsFetch: true,
    description: 'Latest version, description, licence, dependency count and size of any package in the public npm registry, drawn as a clean card. Offline fallback included.',
    source: NPM_PACKAGE_CARD, params: { pkg: 'lodash' },
    fixtures: { fetch: { 'registry.npmjs.org/lodash/latest': {
      name: 'lodash', version: '4.17.21', description: 'Lodash modular utilities.', keywords: ['modules', 'stdlib', 'util'], homepage: 'https://lodash.com/', license: 'MIT', main: 'lodash.js',
      author: { name: 'John-David Dalton', email: 'john.david.dalton@gmail.com' }, repository: { type: 'git', url: 'git+https://github.com/lodash/lodash.git' }, dependencies: {},
      dist: { shasum: '679591c564c3bffaae8454cf0b3df370c3d6911c', tarball: 'https://registry.npmjs.org/lodash/-/lodash-4.17.21.tgz', fileCount: 1054, unpackedSize: 1412415 },
    } } },
  },
  {
    name: 'wiki-summary-card', title: 'Wikipedia summary card', category: 'fetch', tags: ['fetch', 'wikipedia', 'knowledge'], needsFetch: true,
    description: 'The title, one-line description and opening sentences of any Wikipedia article as a paper-style card. Change ?title to explain anything. Offline fallback.',
    source: WIKI_SUMMARY_CARD, params: { title: 'Aurora' },
    fixtures: { fetch: { 'en.wikipedia.org/api/rest_v1/page/summary/Aurora': {
      type: 'standard', title: 'Aurora', displaytitle: '<span class="mw-page-title-main">Aurora</span>', description: "Natural light display in Earth's sky", lang: 'en', dir: 'ltr',
      extract: "An aurora (plural: auroras or aurorae), also commonly known as the northern lights (aurora borealis) or southern lights (aurora australis), is a natural light display in Earth's sky, predominantly observed in high-latitude regions around the Arctic and Antarctic. Auroras display dynamic patterns of radiant lights that appear as curtains, rays, spirals or dynamic flickers covering the entire sky.",
      content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Aurora' } },
    } } },
  },
  {
    name: 'hn-top-story', title: 'Top tech story', category: 'fetch', tags: ['fetch', 'news', 'card'], needsFetch: true,
    description: 'The number-one story of a public tech news feed right now, with score, comments and source site. Two API calls; ?rank picks another position. Offline fallback.',
    source: HN_TOP_STORY, params: { rank: '1' },
    fixtures: { fetch: {
      'v0/topstories.json': [41830012, 41829554, 41827301, 41826990, 41825118],
      'v0/item/41830012.json': { by: 'pixelgardener', descendants: 187, id: 41830012, kids: [41830440, 41830301], score: 642, time: 1766130000, title: 'A tiny database engine that fits in a single source file', type: 'story', url: 'https://www.example-labs.dev/posts/tiny-database' },
    } },
  },
  {
    name: 'weather-card', title: 'Weather card', category: 'fetch', tags: ['fetch', 'weather', 'card'], needsFetch: true,
    description: 'Current temperature, conditions and wind for any place from the free Open-Meteo API, with a sky colour and a picture to match. Offline fallback included.',
    source: WEATHER_CARD, params: { name: 'Reykjavik', lat: '64.15', lon: '-21.94', units: 'c' },
    fixtures: { fetch: { 'api.open-meteo.com/v1/forecast': {
      latitude: 64.14, longitude: -21.94, generationtime_ms: 0.05, utc_offset_seconds: 0, timezone: 'GMT', elevation: 11,
      current_units: { time: 'iso8601', interval: 'seconds', temperature_2m: '°C', weather_code: 'wmo code', wind_speed_10m: 'km/h' },
      current: { time: '2026-12-19T14:00', interval: 900, temperature_2m: 3.4, weather_code: 3, wind_speed_10m: 18.2 },
    } } },
  },
];
