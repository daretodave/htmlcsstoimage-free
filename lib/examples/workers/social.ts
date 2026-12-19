import type { ExampleWorker } from '../types.js';

// All sources are String.raw with no backticks and no dollar-brace, so they embed safely (same rule as lib/workers/samples.ts).

const OG_TITLE = String.raw`// OG title: a calm, light link-preview image. GET /w/hcf/og-title.png?title=How+we+test+our+releases&subtitle=Notes+from+the+team&site=fieldnotes.dev
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const title = (p.title ?? 'A gentle guide to boring, reliable releases').slice(0, 90);
  const subtitle = (p.subtitle ?? 'What we learned shipping every single day for a year').slice(0, 110);
  const site = (p.site ?? 'fieldnotes.dev').slice(0, 30);
  const accent = /^[0-9a-f]{6}$/i.test(p.accent ?? '') ? '#' + p.accent : '#e4572e';
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  // Long titles get a smaller size so they never overflow the card.
  const size = title.length > 60 ? 70 : title.length > 36 ? 84 : 100;

  const html =
    '<div class="page"><div class="bar"></div><div class="body">' +
      '<div class="site"><div class="mark"></div>' + esc(site) + '</div>' +
      '<div class="mid"><div class="title">' + esc(title) + '</div><div class="sub">' + esc(subtitle) + '</div></div>' +
      '<div class="rule"></div>' +
    '</div></div>';
  const css =
    '.page{box-sizing:border-box;width:100%;height:100%;display:flex;flex-direction:row;background:#f7f3ea}' +
    '.bar{width:28px;height:100%;background:' + accent + '}' +
    '.body{flex:1;display:flex;flex-direction:column;justify-content:space-between;padding:72px 84px 60px 84px}' +
    '.site{display:flex;flex-direction:row;align-items:center;gap:14px;font-size:30px;font-weight:700;color:#2b2a28;letter-spacing:1px}' +
    '.mark{width:22px;height:22px;border-radius:11px;background:' + accent + '}' +
    '.title{font-size:' + size + 'px;font-weight:800;line-height:1.04;letter-spacing:-3px;color:#16151a}' +
    '.sub{margin-top:26px;font-size:38px;line-height:1.3;color:#6a665c;max-width:900px}' +
    '.rule{height:6px;width:140px;background:#16151a;border-radius:3px}';
  return ctx.render({ html, css, width: 1200, height: 630 });
}
`;

const QUOTE_CARD = String.raw`// Quote card: a big square quote on a warm gradient. GET /w/hcf/quote-card.png?quote=Make+it+work,+then+make+it+beautiful&author=Ada+Reyes&role=Illustrator
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const quote = (p.quote ?? 'Make it work, make it right, then make it beautiful.').slice(0, 160);
  const author = (p.author ?? 'Ada Reyes').slice(0, 30);
  const role = (p.role ?? 'Illustrator and tinkerer').slice(0, 40);
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const size = quote.length > 110 ? 62 : quote.length > 70 ? 74 : 88;

  const html =
    '<div class="q"><div class="blob"></div>' +
      '<div class="mark">&#8220;</div>' +
      '<div class="text">' + esc(quote) + '</div>' +
      '<div class="who"><div class="line"></div><div><div class="a">' + esc(author) + '</div><div class="r">' + esc(role) + '</div></div></div>' +
    '</div>';
  const css =
    '.q{box-sizing:border-box;position:relative;width:100%;height:100%;overflow:hidden;display:flex;flex-direction:column;justify-content:center;padding:100px;background:linear-gradient(145deg,#ff9966,#ff5e62 55%,#c13584)}' +
    '.blob{position:absolute;right:-220px;top:-220px;width:640px;height:640px;border-radius:320px;background:rgba(255,255,255,.14)}' +
    '.mark{position:relative;font-size:300px;font-weight:800;line-height:.7;height:150px;color:rgba(255,255,255,.5)}' +
    '.text{position:relative;font-size:' + size + 'px;font-weight:800;line-height:1.12;letter-spacing:-2px;color:#ffffff;margin:30px 0 60px}' +
    '.who{position:relative;display:flex;flex-direction:row;align-items:center;gap:24px}' +
    '.line{width:70px;height:6px;background:#ffffff;border-radius:3px}' +
    '.a{font-size:38px;font-weight:700;color:#ffffff}.r{font-size:28px;color:rgba(255,255,255,.8);margin-top:4px}';
  return ctx.render({ html, css, width: 1080, height: 1080 });
}
`;

const ANNOUNCEMENT = String.raw`// Announcement: a loud, sunny "we are launching" card. GET /w/hcf/announcement.png?kicker=Now+live&headline=Meet+Orbit+2.0&detail=Faster+boards,+calmer+inboxes&date=March+3
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const kicker = (p.kicker ?? 'Big news').slice(0, 20);
  const headline = (p.headline ?? 'We are launching Orbit 2.0').slice(0, 60);
  const detail = (p.detail ?? 'Faster boards, calmer inboxes and a brand new look.').slice(0, 100);
  const date = (p.date ?? 'Live March 3').slice(0, 24);
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const size = headline.length > 36 ? 78 : 92;

  const html =
    '<div class="a"><div class="circle"></div><div class="dots"></div>' +
      '<div class="kick">' + esc(kicker) + '</div>' +
      '<div class="head">' + esc(headline) + '</div>' +
      '<div class="det">' + esc(detail) + '</div>' +
      '<div class="sticker">' + esc(date) + '</div>' +
    '</div>';
  const css =
    '.a{box-sizing:border-box;position:relative;width:100%;height:100%;overflow:hidden;display:flex;flex-direction:column;justify-content:center;padding:0 90px;background:#ffd23f}' +
    '.circle{position:absolute;right:-140px;bottom:-240px;width:640px;height:640px;border-radius:320px;background:#ff6b35}' +
    '.dots{position:absolute;right:70px;top:50px;width:110px;height:110px;border-radius:55px;border:12px dashed #16151a}' +
    '.kick{position:relative;align-self:flex-start;font-size:28px;font-weight:700;letter-spacing:4px;text-transform:uppercase;color:#ffd23f;background:#16151a;padding:8px 24px;border-radius:30px}' +
    '.head{position:relative;margin-top:28px;font-size:' + size + 'px;font-weight:800;line-height:1;letter-spacing:-4px;color:#16151a;max-width:860px}' +
    '.det{position:relative;margin-top:28px;font-size:36px;line-height:1.3;color:#3b2f0a;max-width:560px}' +
    '.sticker{position:absolute;right:110px;bottom:84px;font-size:34px;font-weight:800;color:#16151a;background:#ffffff;padding:16px 30px;border-radius:14px;border:5px solid #16151a;transform:rotate(-6deg)}';
  return ctx.render({ html, css, width: 1200, height: 630 });
}
`;

const TESTIMONIAL = String.raw`// Testimonial: a customer quote on a white card with five stars and an initials avatar (the person is invented).
//   GET /w/hcf/testimonial.png?quote=...&name=Priya+Nair&role=Ops+lead,+Brightside&stars=5
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const quote = (p.quote ?? 'We replaced three tools with this one and our Monday meeting got ten minutes shorter. The team actually enjoys opening it.').slice(0, 220);
  const name = (p.name ?? 'Priya Nair').slice(0, 30);
  const role = (p.role ?? 'Operations lead, Brightside').slice(0, 44);
  const stars = Math.max(0, Math.min(5, Math.round(Number(p.stars ?? 5)) || 0));
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
  const star = (on: boolean) => '<div class="st" style="color:' + (on ? '#f5a623' : '#dfe3ec') + '">&#9733;</div>';
  let row = ''; for (let i = 0; i < 5; i++) row += star(i < stars);
  const size = quote.length > 150 ? 40 : 48;

  const html =
    '<div class="bg"><div class="card">' +
      '<div class="stars">' + row + '</div>' +
      '<div class="quote">' + esc(quote) + '</div>' +
      '<div class="who"><div class="av">' + esc(initials) + '</div><div><div class="n">' + esc(name) + '</div><div class="r">' + esc(role) + '</div></div></div>' +
    '</div></div>';
  const css =
    '.bg{box-sizing:border-box;width:100%;height:100%;display:flex;align-items:center;justify-content:center;padding:50px;background:linear-gradient(135deg,#dbeafe,#e0e7ff 60%,#fce7f3)}' +
    '.card{box-sizing:border-box;width:100%;height:100%;display:flex;flex-direction:column;justify-content:space-between;padding:54px 70px;background:#ffffff;border-radius:34px;box-shadow:0 30px 70px rgba(60,70,140,.25)}' +
    '.stars{display:flex;flex-direction:row;gap:6px}.st{font-size:54px;line-height:1}' +
    '.quote{font-size:' + size + 'px;font-weight:700;line-height:1.28;letter-spacing:-1px;color:#1b2033}' +
    '.who{display:flex;flex-direction:row;align-items:center;gap:22px}' +
    '.av{width:84px;height:84px;border-radius:42px;background:linear-gradient(135deg,#6366f1,#ec4899);color:#ffffff;font-size:34px;font-weight:800;display:flex;align-items:center;justify-content:center}' +
    '.n{font-size:32px;font-weight:700;color:#1b2033}.r{font-size:25px;color:#6b7390;margin-top:2px}';
  return ctx.render({ html, css, width: 1200, height: 630 });
}
`;

const EVENT_TICKET = String.raw`// Event ticket: a ticket with a dashed tear-off stub (the event is invented).
//   GET /w/hcf/event-ticket.png?event=Lanternfall+Night+Market&date=SAT+OCT+18&time=6:30+PM&place=Harbor+Green,+Pier+4&seat=GA-0427
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const event = (p.event ?? 'Lanternfall Night Market').slice(0, 44);
  const date = (p.date ?? 'SAT OCT 18').slice(0, 14);
  const time = (p.time ?? '6:30 PM').slice(0, 10);
  const place = (p.place ?? 'Harbor Green, Pier 4').slice(0, 36);
  const seat = (p.seat ?? 'GA-0427').slice(0, 12);
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const size = event.length > 28 ? 62 : 76;
  // fake barcode: bars of varying width, deterministic from the seat text
  let bars = ''; let seed = 7; for (const ch of seat) seed = (seed * 31 + ch.charCodeAt(0)) % 9973;
  for (let i = 0; i < 20; i++) { seed = (seed * 48271) % 2147483647; bars += '<div style="width:' + (3 + (seed % 3) * 3) + 'px;height:100%;background:#0f2a3a;margin-right:' + (3 + (seed % 2) * 3) + 'px"></div>'; }

  const html =
    '<div class="bg"><div class="t">' +
      '<div class="main"><div class="tag">ADMIT ONE</div><div class="ev">' + esc(event) + '</div>' +
        '<div class="info"><div class="cell"><div class="k">DATE</div><div class="v">' + esc(date) + '</div></div>' +
        '<div class="cell"><div class="k">DOORS</div><div class="v">' + esc(time) + '</div></div>' +
        '<div class="cell"><div class="k">PLACE</div><div class="v">' + esc(place) + '</div></div></div></div>' +
      '<div class="tear"><div class="notch top"></div><div class="dash"></div><div class="notch bot"></div></div>' +
      '<div class="stub"><div class="k">ENTRY</div><div class="seat">' + esc(seat) + '</div><div class="bars">' + bars + '</div></div>' +
    '</div></div>';
  const css =
    '.bg{box-sizing:border-box;width:100%;height:100%;display:flex;align-items:center;justify-content:center;padding:40px;background:#13293d}' +
    '.t{box-sizing:border-box;width:100%;height:100%;display:flex;flex-direction:row;background:#fdf6e3;border-radius:28px;overflow:hidden}' +
    '.main{box-sizing:border-box;flex:1;display:flex;flex-direction:column;justify-content:space-between;padding:44px 44px;background:linear-gradient(160deg,#fdf6e3,#f6e7c1)}' +
    '.tag{align-self:flex-start;font-size:22px;font-weight:700;letter-spacing:5px;color:#fdf6e3;background:#e4572e;padding:6px 18px;border-radius:8px}' +
    '.ev{font-size:' + size + 'px;font-weight:800;line-height:1.02;letter-spacing:-2px;color:#13293d}' +
    '.info{display:flex;flex-direction:row;gap:34px}.k{font-size:20px;font-weight:700;letter-spacing:4px;color:#a0793a}.v{font-size:27px;font-weight:700;color:#13293d;margin-top:4px;white-space:nowrap}' +
    '.tear{position:relative;width:0;height:100%}' +
    '.dash{position:absolute;left:-2px;top:30px;width:0;height:340px;border-left:4px dashed #c9b27c}' +
    '.notch{position:absolute;left:-24px;width:48px;height:48px;border-radius:24px;background:#13293d}.top{top:-24px}.bot{bottom:-24px}' +
    '.stub{box-sizing:border-box;width:250px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:#f6e7c1}' +
    '.seat{font-size:46px;font-weight:800;color:#e4572e;letter-spacing:1px}' +
    '.bars{display:flex;flex-direction:row;height:90px;margin-top:10px}';
  return ctx.render({ html, css, width: 1200, height: 500 });
}
`;

const PODCAST_COVER = String.raw`// Podcast cover: square cover art with a big episode number (the show is invented). GET /w/hcf/podcast-cover.png?show=The+Slow+Lane&episode=42&host=Hosted+by+Jo+and+Sam
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const show = (p.show ?? 'The Slow Lane').slice(0, 28);
  const episode = (p.episode ?? '42').replace(/[^0-9A-Za-z]/g, '').slice(0, 4) || '1';
  const host = (p.host ?? 'Hosted by Jo and Sam').slice(0, 36);
  const topic = (p.topic ?? 'Small habits, big weekends').slice(0, 48);
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  // diagonal stripes as rotated bars (no repeating pseudo elements needed)
  let stripes = ''; for (let i = 0; i < 9; i++) stripes += '<div class="sp" style="left:' + (i * 150 - 100) + 'px;background:' + (i % 2 ? '#ff4d8d' : '#ff7a3d') + '"></div>';

  const html =
    '<div class="c"><div class="field">' + stripes + '</div>' +
      '<div class="top"><div class="pill">EPISODE</div></div>' +
      '<div class="num">' + esc(episode) + '</div>' +
      '<div class="bottom"><div class="show">' + esc(show) + '</div><div class="topic">' + esc(topic) + '</div><div class="host">' + esc(host) + '</div></div>' +
    '</div>';
  const css =
    '.c{box-sizing:border-box;position:relative;width:100%;height:100%;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;padding:80px;background:#1d0b3b}' +
    '.field{position:absolute;left:0;top:0;width:1080px;height:1080px;overflow:hidden;opacity:.28}' +
    '.sp{position:absolute;top:-300px;width:60px;height:1700px;transform:rotate(30deg)}' +
    '.top{position:relative}.pill{display:inline-block;font-size:32px;font-weight:700;letter-spacing:8px;color:#1d0b3b;background:#ffd23f;padding:10px 28px;border-radius:40px}' +
    '.num{position:relative;font-size:420px;font-weight:800;line-height:.9;letter-spacing:-20px;color:#ffffff}' +
    '.bottom{position:relative;display:flex;flex-direction:column}' +
    '.show{font-size:92px;font-weight:800;line-height:1;letter-spacing:-3px;color:#ffd23f}' +
    '.topic{margin-top:18px;font-size:38px;color:#ffffff}.host{margin-top:30px;font-size:30px;letter-spacing:2px;color:#c9b8ff}';
  return ctx.render({ html, css, width: 1080, height: 1080 });
}
`;

const RELEASE_NOTES = String.raw`// Release notes: a version number and tagged change lines (NEW, FIX, IMPROVED). Items are "TAG:text" joined with a pipe.
//   GET /w/hcf/release-notes.png?version=v2.4.0&date=Oct+18&items=NEW:Dark+mode|FIX:Export+no+longer+hangs|IMPROVED:Faster+uploads
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const version = (p.version ?? 'v2.4.0').slice(0, 12);
  const date = (p.date ?? 'October 18').slice(0, 20);
  const product = (p.product ?? 'Paperboat').slice(0, 24);
  const raw = p.items ?? 'NEW:Dark mode for every screen|NEW:Drag to reorder your boards|IMPROVED:Uploads are twice as fast|FIX:Export no longer hangs on big files';
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const colors: Record<string, string[]> = { NEW: ['#16a34a', '#052e16'], FIX: ['#f43f5e', '#ffffff'], IMPROVED: ['#38bdf8', '#04283d'], CHANGED: ['#f59e0b', '#2b1a00'] };
  const items = raw.split('|').map((s) => s.trim()).filter(Boolean).slice(0, 4).map((s) => {
    const i = s.indexOf(':'); const tag = (i > 0 && i < 12 ? s.slice(0, i) : 'NEW').toUpperCase(); const text = i > 0 && i < 12 ? s.slice(i + 1) : s;
    return { tag, text: text.trim().slice(0, 56) };
  });
  const rows = items.map((it) => {
    const c = colors[it.tag] ?? ['#a78bfa', '#1e1147'];
    return '<div class="row"><div class="chip" style="background:' + c[0] + ';color:' + c[1] + '">' + esc(it.tag) + '</div><div class="txt">' + esc(it.text) + '</div></div>';
  }).join('');

  const html =
    '<div class="p"><div class="head"><div><div class="prod">' + esc(product) + ' release notes</div><div class="ver">' + esc(version) + '</div></div><div class="date">' + esc(date) + '</div></div>' +
    '<div class="list">' + rows + '</div></div>';
  const css =
    '.p{box-sizing:border-box;width:100%;height:100%;display:flex;flex-direction:column;justify-content:space-between;padding:56px 72px;background:#101218}' +
    '.head{display:flex;flex-direction:row;justify-content:space-between;align-items:flex-end}' +
    '.prod{font-size:28px;letter-spacing:3px;color:#7c849c;text-transform:uppercase}.ver{font-size:120px;font-weight:800;line-height:1;letter-spacing:-5px;color:#ffffff}' +
    '.date{font-size:32px;color:#9aa3bd;padding-bottom:14px}' +
    '.list{display:flex;flex-direction:column;gap:16px}' +
    '.row{display:flex;flex-direction:row;align-items:center;gap:24px;padding:16px 24px;background:#1a1d27;border-radius:16px}' +
    '.chip{width:170px;text-align:center;font-size:22px;font-weight:800;letter-spacing:2px;padding:8px 0;border-radius:10px}' +
    '.txt{font-size:34px;color:#e6e9f5}';
  return ctx.render({ html, css, width: 1200, height: 630 });
}
`;

const NEWSLETTER_HEADER = String.raw`// Newsletter header: a wide banner with the issue number and date (the newsletter is invented).
//   GET /w/hcf/newsletter-header.png?name=The+Sunday+Sprout&issue=87&date=Oct+19&tagline=Five+good+ideas+for+curious+people
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const name = (p.name ?? 'The Sunday Sprout').slice(0, 30);
  const issue = (p.issue ?? '87').replace(/[^0-9]/g, '').slice(0, 4) || '1';
  const date = (p.date ?? 'October 19').slice(0, 20);
  const tagline = (p.tagline ?? 'Five good ideas for curious people').slice(0, 54);
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');

  const html =
    '<div class="h"><div class="left"><div class="name">' + esc(name) + '</div><div class="tag">' + esc(tagline) + '</div></div>' +
    '<div class="right"><div class="no">NO.</div><div class="iss">' + esc(issue) + '</div><div class="dt">' + esc(date) + '</div></div></div>';
  const css =
    '.h{box-sizing:border-box;width:100%;height:100%;display:flex;flex-direction:row;align-items:center;justify-content:space-between;padding:0 70px;background:#e9f2e1;border-top:14px solid #2f6b3a;border-bottom:3px solid #2f6b3a}' +
    '.name{font-size:84px;font-weight:800;letter-spacing:-3px;color:#173d20;line-height:1}' +
    '.tag{margin-top:14px;font-size:32px;color:#4b7a55}' +
    '.right{display:flex;flex-direction:column;align-items:center;justify-content:center;width:190px;height:190px;border-radius:95px;background:#2f6b3a}' +
    '.no{font-size:20px;font-weight:700;letter-spacing:4px;color:#b7dcbd}.iss{font-size:80px;font-weight:800;line-height:1;color:#ffffff;letter-spacing:-3px}.dt{font-size:20px;color:#b7dcbd;margin-top:2px}';
  return ctx.render({ html, css, width: 1200, height: 300 });
}
`;

export const SOCIAL_WORKERS: ExampleWorker[] = [
  { name: 'og-title', title: 'OG title card', category: 'social', tags: ['og', 'social', 'blog'], description: 'A calm light link-preview image: big title, subtitle, site name and an accent bar. Long titles shrink to fit.', source: OG_TITLE, params: { title: 'A gentle guide to boring, reliable releases', subtitle: 'What we learned shipping every single day for a year', site: 'fieldnotes.dev', accent: 'e4572e' } },
  { name: 'quote-card', title: 'Quote card', category: 'social', tags: ['quote', 'social', 'square'], description: 'A square quote card on a warm gradient with a giant quote mark, the author and a role line. Text size adapts to length.', source: QUOTE_CARD, params: { quote: 'Make it work, make it right, then make it beautiful.', author: 'Ada Reyes', role: 'Illustrator and tinkerer' } },
  { name: 'announcement', title: 'Announcement card', category: 'social', tags: ['announcement', 'launch', 'social'], description: 'A loud sunny launch announcement: kicker, headline, detail line and a tilted date sticker.', source: ANNOUNCEMENT, params: { kicker: 'Big news', headline: 'We are launching Orbit 2.0', detail: 'Faster boards, calmer inboxes and a brand new look.', date: 'Live March 3' } },
  { name: 'testimonial', title: 'Testimonial card', category: 'social', tags: ['testimonial', 'quote', 'stars'], description: 'A customer quote on a white card with star rating and an initials avatar. The person in the default is invented.', source: TESTIMONIAL, params: { quote: 'We replaced three tools with this one and our Monday meeting got ten minutes shorter.', name: 'Priya Nair', role: 'Operations lead, Brightside', stars: '5' } },
  { name: 'event-ticket', title: 'Event ticket', category: 'social', tags: ['ticket', 'event', 'invite'], description: 'A cream event ticket with a dashed tear-off stub, notches, date, doors time, place and a generated barcode.', source: EVENT_TICKET, params: { event: 'Lanternfall Night Market', date: 'SAT OCT 18', time: '6:30 PM', place: 'Harbor Green, Pier 4', seat: 'GA-0427' } },
  { name: 'podcast-cover', title: 'Podcast cover', category: 'social', tags: ['podcast', 'cover', 'square'], description: 'Bold 1080 square podcast cover art with striped backdrop, giant episode number, show name, topic and hosts.', source: PODCAST_COVER, params: { show: 'The Slow Lane', episode: '42', topic: 'Small habits, big weekends', host: 'Hosted by Jo and Sam' } },
  { name: 'release-notes', title: 'Release notes card', category: 'social', tags: ['changelog', 'release', 'dark'], description: 'A dark changelog card: version number, date and up to four lines tagged NEW, FIX or IMPROVED with coloured chips.', source: RELEASE_NOTES, params: { product: 'Paperboat', version: 'v2.4.0', date: 'October 18', items: 'NEW:Dark mode for every screen|NEW:Drag to reorder your boards|IMPROVED:Uploads are twice as fast|FIX:Export no longer hangs on big files' } },
  { name: 'newsletter-header', title: 'Newsletter header', category: 'social', tags: ['newsletter', 'header', 'banner'], description: 'A wide green newsletter masthead with the name, tagline and a round issue-number badge with the date.', source: NEWSLETTER_HEADER, params: { name: 'The Sunday Sprout', issue: '87', date: 'October 19', tagline: 'Five good ideas for curious people' } },
];
