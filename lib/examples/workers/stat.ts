import type { ExampleWorker } from '../types.js';

// All sources are String.raw with no backticks and no dollar-brace, so they embed safely (same rule as lib/workers/samples.ts).

const GAUGE_RING = String.raw`// Gauge ring: a score out of 100 drawn as a ring of tiny bars (the renderer has no conic-gradient or SVG).
//   GET /w/hcf/gauge-ring.png?label=Health+score&value=82&note=Up+6+this+week&color=2dd4bf
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const label = (p.label ?? 'Health score').slice(0, 28);
  const note = (p.note ?? 'Up 6 points this week').slice(0, 40);
  const value = Math.max(0, Math.min(100, Math.round(Number(p.value ?? 82)) || 0));
  const color = /^[0-9a-f]{6}$/i.test(p.color ?? '') ? '#' + p.color : '#2dd4bf';
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');

  // Each bar sits at the top of a square that is rotated around the ring's centre: 120 of them make a smooth circle.
  const SIZE = 400, THICK = 40, STEPS = 120;
  const barW = Math.ceil((Math.PI * SIZE) / STEPS * 1.5);
  const bars = (from: number, to: number, fill: string) => {
    let out = '';
    for (let i = 0; i <= STEPS; i++) {
      const deg = from + ((to - from) * i) / STEPS;
      out += '<div class="sq" style="transform:rotate(' + deg.toFixed(2) + 'deg)"><div class="bar" style="width:' + barW + 'px;background:' + fill + '"></div></div>';
    }
    return out;
  };
  const end = (value / 100) * 360;
  const track = bars(0, 360, '#262b3a');
  const arc = value > 0 ? bars(0, end, color) : '';

  const html =
    '<div class="page">' +
      '<div class="left"><div class="chip">' + esc(label) + '</div><div class="note">' + esc(note) + '</div></div>' +
      '<div class="ring">' + track + arc +
        '<div class="mid"><div class="num">' + value + '</div><div class="of">out of 100</div></div></div>' +
    '</div>';
  const css =
    '.page{box-sizing:border-box;width:100%;height:100%;display:flex;flex-direction:row;align-items:center;justify-content:space-between;padding:0 110px;background:linear-gradient(135deg,#12151f,#0a0c12)}' +
    '.left{display:flex;flex-direction:column;max-width:520px}' +
    '.chip{font-size:64px;font-weight:800;color:#ffffff;letter-spacing:-2px;line-height:1.05}' +
    '.note{margin-top:22px;font-size:34px;color:' + color + ';font-weight:700}' +
    '.ring{position:relative;width:' + SIZE + 'px;height:' + SIZE + 'px}' +
    '.sq{position:absolute;left:0;top:0;width:' + SIZE + 'px;height:' + SIZE + 'px;display:flex;flex-direction:row;justify-content:center}' +
    '.bar{height:' + THICK + 'px}' +
    '.mid{position:absolute;left:0;top:0;width:' + SIZE + 'px;height:' + SIZE + 'px;display:flex;flex-direction:column;align-items:center;justify-content:center}' +
    '.num{font-size:150px;font-weight:800;color:#ffffff;letter-spacing:-6px;line-height:1}' +
    '.of{font-size:26px;color:#6f7690;letter-spacing:3px;margin-top:6px}';
  return ctx.render({ html, css, width: 1200, height: 630 });
}
`;

const KPI_TRIO = String.raw`// KPI trio: three metrics side by side on a light dashboard card.
//   GET /w/hcf/kpi-trio.png?title=This+week&v1=12,480&v2=1,932&v3=3.4%25&accent=4f46e5
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const accent = /^[0-9a-f]{6}$/i.test(p.accent ?? '') ? '#' + p.accent : '#4f46e5';
  const title = (p.title ?? 'This week at a glance').slice(0, 40);
  const items = [
    { l: 'Visitors', v: p.v1 ?? '12,480', d: p.d1 ?? '+8.2%' },
    { l: 'Signups', v: p.v2 ?? '1,932', d: p.d2 ?? '-2.1%' },
    { l: 'Conversion', v: p.v3 ?? '3.4%', d: p.d3 ?? '+0.6%' },
  ];
  // a delta that starts with "-" is drawn red, anything else green
  const cards = items.map((it) => {
    const down = it.d.trim().startsWith('-');
    return '<div class="card"><div class="top"></div><div class="l">' + esc(it.l.slice(0, 18)) + '</div>' +
      '<div class="v">' + esc(it.v.slice(0, 9)) + '</div>' +
      '<div class="d ' + (down ? 'dn' : 'up') + '">' + esc(it.d.slice(0, 8)) + '</div></div>';
  }).join('');
  const html = '<div class="page"><div class="head"><div class="t">' + esc(title) + '</div><div class="chip">Live</div></div><div class="row">' + cards + '</div></div>';
  const css =
    '.page{box-sizing:border-box;width:100%;height:100%;padding:60px 64px;background:#f2f4fb;display:flex;flex-direction:column;justify-content:center}' +
    '.head{display:flex;flex-direction:row;align-items:center;justify-content:space-between;margin-bottom:36px}' +
    '.t{font-size:44px;font-weight:800;color:#161a2e;letter-spacing:-1px}' +
    '.chip{font-size:22px;font-weight:700;color:#ffffff;background:' + accent + ';padding:6px 22px;border-radius:30px;letter-spacing:2px}' +
    '.row{display:flex;flex-direction:row;gap:28px}' +
    '.card{flex:1;display:flex;flex-direction:column;background:#ffffff;border-radius:26px;padding:0 32px 34px;box-shadow:0 14px 34px rgba(30,40,90,.12);overflow:hidden}' +
    '.top{height:10px;margin:0 -32px 30px;background:' + accent + '}' +
    '.l{font-size:28px;color:#6b7390;font-weight:700}' +
    '.v{font-size:88px;font-weight:800;color:#161a2e;letter-spacing:-3px;line-height:1.1;margin:10px 0 18px}' +
    '.d{font-size:28px;font-weight:700;padding:6px 18px;border-radius:20px;align-self:flex-start}' +
    '.up{color:#047857;background:#d1fae5}.dn{color:#b91c1c;background:#fee2e2}';
  return ctx.render({ html, css, width: 1200, height: 630 });
}
`;

const PROGRESS_STACK = String.raw`// Progress stack: three labelled progress bars on a dark plum card. Each bar is "Name:percent".
//   GET /w/hcf/progress-stack.png?title=Sprint+9&bar1=Design:82&bar2=Build:64&bar3=Launch:37
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const title = (p.title ?? 'Sprint 9 progress').slice(0, 36);
  const parse = (v: string | undefined, d: string) => {
    const [name, pct] = (v ?? d).split(':');
    const x = Number(pct);
    return { name: name.trim().slice(0, 24), pct: Math.min(100, Math.max(0, Number.isFinite(x) ? Math.round(x) : 50)) };
  };
  const bars = [parse(p.bar1, 'Design:82'), parse(p.bar2, 'Build:64'), parse(p.bar3, 'Launch:37')];
  const fills = ['#ff7a59,#ff4f8b', '#f472b6,#a78bfa', '#a78bfa,#60a5fa'];
  const TRACK = 872; // card width 1000 minus 2 x 64 padding
  const rows = bars.map((b, i) =>
    '<div class="r"><div class="lab"><span class="n">' + esc(b.name) + '</span><span class="pc">' + b.pct + '%</span></div>' +
    '<div class="track"><div class="fill" style="width:' + Math.max(28, Math.round((TRACK * b.pct) / 100)) + 'px;background:linear-gradient(90deg,' + fills[i] + ')"></div></div></div>').join('');
  const html = '<div class="c"><div class="t">' + esc(title) + '</div><div class="sub">Three workstreams, updated today</div>' + rows + '</div>';
  const css =
    '.c{box-sizing:border-box;width:100%;height:100%;padding:56px 64px;background:linear-gradient(160deg,#241640,#150d28);display:flex;flex-direction:column;justify-content:space-between}' +
    '.t{font-size:48px;font-weight:800;color:#ffffff;letter-spacing:-1px}' +
    '.sub{font-size:24px;color:#9a8cc0;margin-top:-6px}' +
    '.lab{display:flex;flex-direction:row;justify-content:space-between;align-items:baseline;margin-bottom:12px}' +
    '.n{font-size:32px;font-weight:700;color:#efe9ff}.pc{font-size:32px;font-weight:800;color:#ffffff}' +
    '.track{height:30px;border-radius:15px;background:#33264f;display:flex;flex-direction:row}' +
    '.fill{height:30px;border-radius:15px}';
  return ctx.render({ html, css, width: 1000, height: 560 });
}
`;

const THERMOMETER = String.raw`// Thermometer: a vertical goal gauge, "73% of the team goal". Pure divs.
//   GET /w/hcf/thermometer.png?label=Team+goal&done=146&goal=200&unit=tasks
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const label = (p.label ?? 'Team goal').slice(0, 24);
  const unit = (p.unit ?? 'tasks').slice(0, 14);
  const goal = Math.max(1, Math.round(Number(p.goal ?? 200)) || 200);
  const done = Math.max(0, Math.round(Number(p.done ?? 146)) || 0);
  const pct = Math.min(100, Math.round((done / goal) * 100));
  const mood = pct >= 100 ? 'Goal reached' : pct >= 60 ? 'On track' : 'Keep going';

  // Geometry (px): the tube runs from y=0 to 540, the bulb sits at the bottom, the fill travels along a 400 px track.
  const TOP = 40, LEN = 400, BASE = TOP + LEN; // track from y=40 (100%) to y=440 (0%)
  const fillTop = BASE - Math.round((LEN * pct) / 100);
  const ticks = [100, 75, 50, 25, 0].map((v) => '<div class="tk" style="top:' + (BASE - (LEN * v) / 100 - 14) + 'px">' + v + '</div>').join('');
  const html =
    '<div class="page"><div class="gauge">' +
      '<div class="tube"></div><div class="fill" style="top:' + fillTop + 'px;height:' + (540 - fillTop) + 'px"></div>' +
      '<div class="bulb"></div><div class="shine"></div>' + ticks +
    '</div>' +
    '<div class="txt"><div class="k">' + esc(label.toUpperCase()) + '</div><div class="big">' + pct + '%</div>' +
      '<div class="s">' + done + ' of ' + goal + ' ' + esc(unit) + '</div><div class="mood">' + mood + '</div></div></div>';
  const css =
    '.page{box-sizing:border-box;width:100%;height:100%;display:flex;flex-direction:row;align-items:center;justify-content:center;gap:90px;background:linear-gradient(160deg,#e8f1ff,#fdfdff)}' +
    '.gauge{position:relative;width:300px;height:680px}' +
    '.tube{position:absolute;left:50px;top:0;width:100px;height:540px;border-radius:50px 50px 0 0;background:#d6e4fb}' +
    '.fill{position:absolute;left:64px;width:72px;border-radius:36px 36px 0 0;background:#ff6b3d}' +
    '.bulb{position:absolute;left:10px;top:470px;width:180px;height:180px;border-radius:90px;background:#ff6b3d;box-shadow:0 12px 30px rgba(255,107,61,.4)}' +
    '.shine{position:absolute;left:46px;top:506px;width:44px;height:44px;border-radius:22px;background:rgba(255,255,255,.35)}' +
    '.tk{position:absolute;left:170px;font-size:26px;font-weight:700;color:#6b83ad;width:70px}' +
    '.txt{display:flex;flex-direction:column}' +
    '.k{font-size:28px;font-weight:700;letter-spacing:6px;color:#6b83ad}' +
    '.big{font-size:200px;font-weight:800;color:#12264a;letter-spacing:-8px;line-height:1.05}' +
    '.s{font-size:40px;font-weight:700;color:#30476f}' +
    '.mood{margin-top:28px;align-self:flex-start;font-size:28px;font-weight:700;color:#ffffff;background:#ff6b3d;padding:8px 26px;border-radius:30px}';
  return ctx.render({ html, css, width: 1000, height: 720 });
}
`;

const UPTIME_BARS = String.raw`// Uptime bars: 99.98% over 30 days, one bar per day (amber = degraded, red = down).
//   GET /w/hcf/uptime-bars.png?name=status.example.dev&uptime=99.98&degraded=9,10&down=22
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const name = (p.name ?? 'status.example.dev').slice(0, 30);
  const uptime = Math.min(100, Math.max(0, Number(p.uptime ?? 99.98) || 99.98)).toFixed(2);
  const days = (v: string | undefined, d: string) => (v ?? d).split(',').map((x) => Math.round(Number(x))).filter((x) => x >= 1 && x <= 30);
  const degraded = days(p.degraded, '9,10'), down = days(p.down, '22');
  let bars = '';
  for (let d = 1; d <= 30; d++) {
    const c = down.includes(d) ? '#ef4444' : degraded.includes(d) ? '#fbbf24' : '#34d399';
    bars += '<div class="b" style="background:' + c + '"></div>';
  }
  const html =
    '<div class="c"><div class="top"><div><div class="k">' + esc(name) + '</div><div class="big">' + uptime + '%</div></div>' +
      '<div class="leg"><div class="li"><span class="sw" style="background:#34d399"></span>Operational</div><div class="li"><span class="sw" style="background:#fbbf24"></span>Degraded</div><div class="li"><span class="sw" style="background:#ef4444"></span>Down</div></div></div>' +
    '<div><div class="bars">' + bars + '</div><div class="ax"><span>30 days ago</span><span>Today</span></div></div></div>';
  const css =
    '.c{box-sizing:border-box;width:100%;height:100%;padding:56px 64px;background:linear-gradient(160deg,#0f2a21,#08130f);display:flex;flex-direction:column;justify-content:space-between}' +
    '.top{display:flex;flex-direction:row;justify-content:space-between;align-items:flex-start}' +
    '.k{font-size:30px;font-weight:700;color:#7fd8b4;letter-spacing:2px}' +
    '.big{font-size:150px;font-weight:800;color:#ffffff;letter-spacing:-6px;line-height:1.05}' +
    '.leg{display:flex;flex-direction:column;gap:12px;margin-top:8px}.li{display:flex;flex-direction:row;align-items:center;gap:12px;font-size:24px;color:#a7c4b8}' +
    '.sw{width:18px;height:18px;border-radius:5px}' +
    '.bars{display:flex;flex-direction:row;gap:10px}.b{width:26px;height:96px;border-radius:7px}' +
    '.ax{display:flex;flex-direction:row;justify-content:space-between;margin-top:14px;font-size:22px;color:#6f9a89}';
  return ctx.render({ html, css, width: 1200, height: 500 });
}
`;

const NUMBER_LIGHT = String.raw`// Number light: one huge number on a cream, magazine-style card with a caption.
//   GET /w/hcf/number-light.png?number=42&label=Field+notes&caption=Hours+saved+every+week&accent=c2410c
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const accent = /^[0-9a-f]{6}$/i.test(p.accent ?? '') ? '#' + p.accent : '#c2410c';
  const number = (p.number ?? '42').slice(0, 5);
  const label = (p.label ?? 'Field notes').slice(0, 24);
  const caption = (p.caption ?? 'Hours saved every week by a handful of small automations.').slice(0, 90);
  const foot = (p.footer ?? 'Based on 120 team surveys, 2026').slice(0, 50);
  const size = number.length <= 2 ? 400 : number.length === 3 ? 330 : 260;
  const html =
    '<div class="c"><div class="top"><div class="k">' + esc(label.toUpperCase()) + '</div><div class="no">No. 07</div></div>' +
    '<div class="mid"><div class="num" style="font-size:' + size + 'px">' + esc(number) + '</div><div class="rule"></div>' +
    '<div class="cap"><div class="dash"></div><div class="ct">' + esc(caption) + '</div></div></div>' +
    '<div class="foot">' + esc(foot) + '</div></div>';
  const css =
    '.c{box-sizing:border-box;width:100%;height:100%;padding:56px 72px;background:#f6f0e2;display:flex;flex-direction:column;justify-content:space-between}' +
    '.top{display:flex;flex-direction:row;justify-content:space-between;border-bottom:3px solid #1d1b16;padding-bottom:16px}' +
    '.k{font-size:26px;font-weight:800;letter-spacing:6px;color:#1d1b16}.no{font-size:26px;font-weight:700;color:' + accent + '}' +
    '.mid{display:flex;flex-direction:row;align-items:center;gap:48px}' +
    '.num{font-weight:800;color:#1d1b16;letter-spacing:-16px;line-height:1}' +
    '.rule{width:3px;height:260px;background:#1d1b16}' +
    '.cap{display:flex;flex-direction:column;flex:1}.dash{width:70px;height:10px;background:' + accent + ';margin-bottom:24px}' +
    '.ct{font-size:44px;font-weight:700;line-height:1.2;color:#2c2920}' +
    '.foot{font-size:24px;color:#7b725c}';
  return ctx.render({ html, css, width: 1200, height: 630 });
}
`;

const COUNTDOWN_TILES = String.raw`// Countdown tiles: days, hours and minutes left, as frosted tiles on a gradient. Values come from the params (static).
//   GET /w/hcf/countdown-tiles.png?title=Launch+in&days=12&hours=07&minutes=45&date=Dec+31+at+09:00+UTC
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const title = (p.title ?? 'Launch in').slice(0, 30);
  const date = (p.date ?? 'Dec 31 at 09:00 UTC').slice(0, 36);
  const two = (v: string | undefined, d: string, max: number) => {
    const x = Math.min(max, Math.max(0, Math.floor(Number(v ?? d)) || 0));
    return (x < 10 ? '0' : '') + x;
  };
  const units: [string, string][] = [[two(p.days, '12', 999), 'DAYS'], [two(p.hours, '07', 23), 'HOURS'], [two(p.minutes, '45', 59), 'MINUTES']];
  const tiles = units.map(([v, l], i) => (i ? '<div class="col">:</div>' : '') + '<div class="tile"><div class="n">' + v + '</div><div class="u">' + l + '</div></div>').join('');
  const html = '<div class="c"><div class="t">' + esc(title.toUpperCase()) + '</div><div class="row">' + tiles + '</div><div class="d">' + esc(date) + '</div></div>';
  const css =
    '.c{box-sizing:border-box;width:100%;height:100%;background:linear-gradient(120deg,#312e81,#6d28d9 60%,#be185d);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:30px}' +
    '.t{font-size:28px;font-weight:700;letter-spacing:10px;color:#e9ddff}' +
    '.row{display:flex;flex-direction:row;align-items:center;gap:26px}' +
    '.tile{width:230px;height:200px;border-radius:28px;background:rgba(255,255,255,.14);border:2px solid rgba(255,255,255,.3);display:flex;flex-direction:column;align-items:center;justify-content:center}' +
    '.n{font-size:120px;font-weight:800;color:#ffffff;letter-spacing:-4px;line-height:1.05}.u{font-size:22px;font-weight:700;letter-spacing:5px;color:#d8c8ff}' +
    '.col{font-size:90px;font-weight:800;color:#e9ddff;margin-top:-30px}' +
    '.d{font-size:28px;color:#f1e8ff}';
  return ctx.render({ html, css, width: 1100, height: 460 });
}
`;

const BATTERY = String.raw`// Battery: a battery-level gauge built from ten segments, green / amber / red by level.
//   GET /w/hcf/battery.png?level=78&label=Charging&device=Field+sensor+12
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const level = Math.min(100, Math.max(0, Math.round(Number(p.level ?? 78)) || 0));
  const label = (p.label ?? 'Charging').slice(0, 20);
  const device = (p.device ?? 'Field sensor 12').slice(0, 30);
  const color = level > 50 ? '#4ade80' : level > 20 ? '#fbbf24' : '#f87171';
  const on = Math.round(level / 10);
  let segs = '';
  for (let i = 0; i < 10; i++) segs += '<div class="seg" style="background:' + (i < on ? color : '#232b33') + '"></div>';
  const html =
    '<div class="c"><div class="bat"><div class="body">' + segs + '</div><div class="nub"></div></div>' +
    '<div class="txt"><div class="dev">' + esc(device) + '</div><div class="pc" style="color:' + color + '">' + level + '%</div><div class="lab">' + esc(label) + '</div></div></div>';
  const css =
    '.c{box-sizing:border-box;width:100%;height:100%;padding:0 70px;background:#0f1418;display:flex;flex-direction:row;align-items:center;justify-content:space-between}' +
    '.bat{display:flex;flex-direction:row;align-items:center}' +
    '.body{width:520px;height:250px;box-sizing:border-box;border:12px solid #dfe6ec;border-radius:42px;padding:16px;display:flex;flex-direction:row;gap:9px}' +
    '.seg{flex:1;border-radius:12px}' +
    '.nub{width:26px;height:100px;border-radius:0 14px 14px 0;background:#dfe6ec}' +
    '.txt{display:flex;flex-direction:column;align-items:flex-end}' +
    '.dev{font-size:28px;color:#8b98a5;letter-spacing:1px}' +
    '.pc{font-size:150px;font-weight:800;letter-spacing:-6px;line-height:1.05}' +
    '.lab{font-size:34px;font-weight:700;color:#dfe6ec;letter-spacing:4px}';
  return ctx.render({ html, css, width: 1100, height: 460 });
}
`;

const RATING_BREAKDOWN = String.raw`// Rating breakdown: 4.8 out of 5 with partly filled stars and a five-row distribution.
//   GET /w/hcf/rating-breakdown.png?rating=4.8&count=2,481&dist=70,20,6,3,1&title=Pocket+Planner
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const rating = Math.min(5, Math.max(0, Number(p.rating ?? 4.8) || 0));
  const count = (p.count ?? '2,481').slice(0, 9);
  const title = (p.title ?? 'Pocket Planner').slice(0, 26);
  // dist = share of 5, 4, 3, 2, 1 star reviews in percent
  const dist = (p.dist ?? '70,20,6,3,1').split(',').map((x) => Math.min(100, Math.max(0, Number(x) || 0))).concat([0, 0, 0, 0, 0]).slice(0, 5);
  // each star is a 62 px cell: a grey star underneath, a gold one clipped to the filled fraction on top
  let stars = '';
  for (let i = 0; i < 5; i++) {
    const f = Math.min(1, Math.max(0, rating - i));
    stars += '<div class="st"><div class="g">&#9733;</div><div class="clip" style="width:' + Math.round(62 * f) + 'px"><div class="gold">&#9733;</div></div></div>';
  }
  const rows = dist.map((v, i) =>
    '<div class="r"><div class="rl">' + (5 - i) + ' &#9733;</div><div class="tr"><div class="fl" style="width:' + Math.max(v ? 10 : 0, Math.round(4.6 * v)) + 'px"></div></div><div class="rp">' + Math.round(v) + '%</div></div>').join('');
  const html =
    '<div class="c"><div class="l"><div class="tt">' + esc(title) + '</div><div class="big">' + rating.toFixed(1) + '</div><div class="stars">' + stars + '</div><div class="cnt">' + esc(count) + ' reviews</div></div>' +
    '<div class="rt">' + rows + '</div></div>';
  const css =
    '.c{box-sizing:border-box;width:100%;height:100%;padding:0 80px;background:#fff7e0;display:flex;flex-direction:row;align-items:center;justify-content:space-between}' +
    '.l{display:flex;flex-direction:column}.tt{font-size:30px;font-weight:700;color:#8a6a1f;letter-spacing:2px}' +
    '.big{font-size:210px;font-weight:800;color:#2b2210;letter-spacing:-8px;line-height:1.05}' +
    '.stars{display:flex;flex-direction:row}.st{position:relative;width:62px;height:66px}' +
    '.g,.gold{position:absolute;left:0;top:0;width:62px;text-align:center;font-size:62px;line-height:66px}.g{color:#ead9a6}.gold{color:#f5a40b}' +
    '.clip{position:absolute;left:0;top:0;height:66px;overflow:hidden}' +
    '.cnt{font-size:30px;color:#8a6a1f;margin-top:14px}' +
    '.rt{display:flex;flex-direction:column;gap:20px}.r{display:flex;flex-direction:row;align-items:center;gap:18px}' +
    '.rl{width:70px;font-size:28px;font-weight:700;color:#5b4719}' +
    '.tr{width:460px;height:24px;border-radius:12px;background:#f1e4b8;display:flex;flex-direction:row}.fl{height:24px;border-radius:12px;background:#f5a40b}' +
    '.rp{width:70px;font-size:26px;font-weight:700;color:#5b4719;text-align:right}';
  return ctx.render({ html, css, width: 1200, height: 560 });
}
`;

const STREAK_COUNTER = String.raw`// Streak counter: a big day streak on a warm gradient, with a row of dots for this week.
//   GET /w/hcf/streak-counter.png?days=42&week=1111100&today=4&label=day+streak
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const days = String(Math.max(0, Math.min(9999, Math.floor(Number(p.days ?? 42)) || 0)));
  const label = (p.label ?? 'day streak').slice(0, 18);
  const week = (p.week ?? '1111100').padEnd(7, '0').slice(0, 7);
  const today = Math.min(6, Math.max(0, Math.floor(Number(p.today ?? 4)) || 0));
  const size = days.length <= 2 ? 360 : days.length === 3 ? 290 : 220;
  const letters = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const dots = letters.map((ch, i) => {
    const done = week[i] === '1';
    const cls = i === today ? 'dot now' : done ? 'dot done' : 'dot';
    return '<div class="dc"><div class="' + cls + '">' + (done ? '&#10003;' : '') + '</div><div class="dl">' + ch + '</div></div>';
  }).join('');
  const html = '<div class="c"><div class="chip">KEEP IT UP</div><div class="num" style="font-size:' + size + 'px">' + days + '</div><div class="lab">' + esc(label) + '</div><div class="row">' + dots + '</div></div>';
  const css =
    '.c{box-sizing:border-box;width:100%;height:100%;background:linear-gradient(160deg,#ff9a3d,#f0436b 70%,#c026d3);display:flex;flex-direction:column;align-items:center;justify-content:center}' +
    '.chip{font-size:26px;font-weight:700;letter-spacing:8px;color:#ffffff;border:3px solid rgba(255,255,255,.85);padding:8px 30px;border-radius:40px}' +
    '.num{font-weight:800;color:#ffffff;letter-spacing:-14px;line-height:1.05;margin-top:10px;text-shadow:0 8px 30px rgba(120,20,60,.35)}' +
    '.lab{font-size:64px;font-weight:700;color:#fff1e6;margin-top:-10px;margin-bottom:56px}' +
    '.row{display:flex;flex-direction:row;gap:26px}.dc{display:flex;flex-direction:column;align-items:center;gap:14px}' +
    '.dot{width:78px;height:78px;border-radius:39px;background:rgba(255,255,255,.22);display:flex;align-items:center;justify-content:center;font-size:40px;font-weight:800;color:#f0436b}' +
    '.done{background:#ffffff}.now{background:#ffffff;box-shadow:0 0 0 9px rgba(255,255,255,.4)}' +
    '.dl{font-size:28px;font-weight:700;color:#fff1e6}';
  return ctx.render({ html, css, width: 900, height: 900 });
}
`;

const SPEEDOMETER = String.raw`// Speedometer: a half-circle gauge made of 60 colour-graded bars plus a rotated needle.
//   GET /w/hcf/speedometer.png?label=Speed&value=128&max=200&unit=km/h
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const label = (p.label ?? 'Speed').slice(0, 20);
  const unit = (p.unit ?? 'km/h').slice(0, 8);
  const max = Math.max(1, Number(p.max ?? 200) || 200);
  const value = Math.min(max, Math.max(0, Number(p.value ?? 128) || 0));
  const f = value / max;

  const SIZE = 560, THICK = 54, STEPS = 60;
  const barW = Math.ceil(((Math.PI * SIZE) / (STEPS * 2)) * 2.4);
  const mix = (a: number[], b: number[], t: number) => a.map((x, i) => Math.round(x + (b[i] - x) * t));
  const G = [34, 197, 94], A = [250, 204, 21], R = [239, 68, 68];
  let bars = '';
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS, deg = -90 + 180 * t;
    const c = t < 0.5 ? mix(G, A, t * 2) : mix(A, R, (t - 0.5) * 2);
    bars += '<div class="sq" style="transform:rotate(' + deg.toFixed(1) + 'deg)"><div class="bar" style="width:' + barW + 'px;background:rgb(' + c.join(',') + ');opacity:' + (t <= f + 0.001 ? 1 : 0.22) + '"></div></div>';
  }
  const needle = '<div class="sq" style="transform:rotate(' + (-90 + 180 * f).toFixed(1) + 'deg)"><div class="nd"></div></div>';
  const html =
    '<div class="c"><div class="k">' + esc(label.toUpperCase()) + '</div><div class="g">' + bars + needle + '<div class="hub"><div class="pin"></div></div></div>' +
    '<div class="ends"><span>0</span><span>' + Math.round(max) + '</span></div>' +
    '<div class="val">' + Math.round(value) + '<span class="u">' + esc(unit) + '</span></div></div>';
  const css =
    '.c{box-sizing:border-box;width:100%;height:100%;background:radial-gradient(circle at 50% 30%,#12303a,#071014 70%);display:flex;flex-direction:column;align-items:center;justify-content:center}' +
    '.k{font-size:28px;font-weight:700;letter-spacing:10px;color:#6fb2c4;margin-bottom:26px}' +
    '.g{position:relative;width:' + SIZE + 'px;height:' + (SIZE / 2 + 24) + 'px;overflow:hidden}' +
    '.sq{position:absolute;left:0;top:0;width:' + SIZE + 'px;height:' + SIZE + 'px;display:flex;flex-direction:row;justify-content:center;align-items:flex-start}' +
    '.bar{height:' + THICK + 'px;border-radius:3px}' +
    '.nd{margin-top:46px;width:14px;height:' + (SIZE / 2 - 46) + 'px;border-radius:7px;background:#ffffff}' +
    '.hub{position:absolute;left:' + (SIZE / 2 - 30) + 'px;top:' + (SIZE / 2 - 30) + 'px;width:60px;height:60px;border-radius:30px;background:#ffffff;display:flex;align-items:center;justify-content:center}' +
    '.pin{width:24px;height:24px;border-radius:12px;background:#0b1a20}' +
    '.ends{display:flex;flex-direction:row;justify-content:space-between;width:' + (SIZE - 20) + 'px;font-size:26px;font-weight:700;color:#5f8b98;margin-top:6px}' +
    '.val{display:flex;flex-direction:row;align-items:baseline;gap:14px;font-size:120px;font-weight:800;color:#ffffff;letter-spacing:-4px;line-height:1.1;margin-top:4px}.u{font-size:36px;font-weight:700;color:#6fb2c4;letter-spacing:0}';
  return ctx.render({ html, css, width: 1000, height: 760 });
}
`;

const SCOREBOARD = String.raw`// Scoreboard: a generic Home vs Away result card with invented teams. Colours are per team.
//   GET /w/hcf/scoreboard.png?home=Harbor+Hawks&away=Ridge+Rovers&hs=3&as=2&status=Full+time&venue=Harbor+Park
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const hex = (v: string | undefined, d: string) => (/^[0-9a-f]{6}$/i.test(v ?? '') ? '#' + v : d);
  const home = (p.home ?? 'Harbor Hawks').slice(0, 20), away = (p.away ?? 'Ridge Rovers').slice(0, 20);
  const hs = String(Math.max(0, Math.min(99, Math.floor(Number(p.hs ?? 3)) || 0))), as = String(Math.max(0, Math.min(99, Math.floor(Number(p.as ?? 2)) || 0)));
  const status = (p.status ?? 'Full time').slice(0, 16), venue = (p.venue ?? 'Harbor Park  /  Sat 19:30').slice(0, 40);
  const c1 = hex(p.c1, '#2563eb'), c2 = hex(p.c2, '#e11d48');
  const initials = (s: string) => s.split(/\s+/).map((w) => w[0] ?? '').join('').slice(0, 2).toUpperCase();
  const panel = (name: string, color: string, side: string) =>
    '<div class="pn" style="background:linear-gradient(' + (side === 'l' ? '100deg' : '260deg') + ',' + color + ',#0b1226 85%)"><div class="crest" style="color:' + color + '">' + esc(initials(name)) + '</div><div class="nm">' + esc(name) + '</div><div class="tag">' + (side === 'l' ? 'HOME' : 'AWAY') + '</div></div>';
  const html =
    '<div class="c"><div class="row">' + panel(home, c1, 'l') +
    '<div class="mid"><div class="st">' + esc(status.toUpperCase()) + '</div><div class="sc"><span>' + hs + '</span><span class="dash">-</span><span>' + as + '</span></div></div>' +
    panel(away, c2, 'r') + '</div><div class="ft">' + esc(venue) + '</div></div>';
  const css =
    '.c{width:100%;height:100%;background:#0b1226;display:flex;flex-direction:column}' +
    '.row{flex:1;display:flex;flex-direction:row}' +
    '.pn{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px}' +
    '.crest{width:170px;height:170px;border-radius:85px;background:#ffffff;display:flex;align-items:center;justify-content:center;font-size:76px;font-weight:800;box-shadow:0 14px 40px rgba(0,0,0,.4)}' +
    '.nm{font-size:44px;font-weight:800;color:#ffffff;text-align:center;max-width:320px;line-height:1.1}.tag{font-size:22px;font-weight:700;letter-spacing:6px;color:#c3cbe6}' +
    '.mid{width:330px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#0b1226;gap:10px}' +
    '.st{font-size:24px;font-weight:700;letter-spacing:6px;color:#0b1226;background:#fbbf24;padding:6px 22px;border-radius:30px}' +
    '.sc{display:flex;flex-direction:row;align-items:center;gap:14px;font-size:170px;font-weight:800;color:#ffffff;letter-spacing:-6px;line-height:1.05}.dash{color:#4b5578;font-size:110px}' +
    '.ft{height:70px;display:flex;align-items:center;justify-content:center;background:#060a18;font-size:26px;letter-spacing:3px;color:#8b95b8}';
  return ctx.render({ html, css, width: 1200, height: 630 });
}
`;

export const STAT_WORKERS: ExampleWorker[] = [
  {
    name: 'gauge-ring', title: 'Gauge ring', category: 'stat', tags: ['gauge', 'score', 'dashboard'],
    description: 'A score out of 100 as a big glowing ring with a headline and a note. Pure divs: 120 tiny rotated bars make the circle.',
    source: GAUGE_RING, params: { label: 'Health score', value: '82', note: 'Up 6 points this week', color: '2dd4bf' },
  },
  {
    name: 'kpi-trio', title: 'KPI trio', category: 'stat', tags: ['kpi', 'dashboard', 'light'],
    description: 'Three headline metrics side by side on a clean light dashboard card, each with a coloured delta pill.',
    source: KPI_TRIO, params: { title: 'This week at a glance', v1: '12,480', v2: '1,932', v3: '3.4%', accent: '4f46e5' },
  },
  {
    name: 'progress-stack', title: 'Progress stack', category: 'stat', tags: ['progress', 'bars', 'dashboard'],
    description: 'Three labelled progress bars on a deep plum card with gradient fills. Each bar is just Name:percent.',
    source: PROGRESS_STACK, params: { title: 'Sprint 9 progress', bar1: 'Design:82', bar2: 'Build:64', bar3: 'Launch:37' },
  },
  {
    name: 'thermometer', title: 'Goal thermometer', category: 'stat', tags: ['goal', 'gauge', 'progress'],
    description: 'A vertical team-goal thermometer with ticks, a big percentage and a mood chip. Built from plain divs.',
    source: THERMOMETER, params: { label: 'Team goal', done: '146', goal: '200', unit: 'tasks' },
  },
  {
    name: 'uptime-bars', title: 'Uptime bars', category: 'stat', tags: ['uptime', 'status', 'dashboard'],
    description: '99.98% uptime with 30 daily status bars: green, amber for degraded days, red for outage days.',
    source: UPTIME_BARS, params: { name: 'status.example.dev', uptime: '99.98', degraded: '9,10', down: '22' },
  },
  {
    name: 'number-light', title: 'Number light', category: 'stat', tags: ['number', 'editorial', 'light'],
    description: 'One giant number on a cream magazine-style card with a rule, a caption and a footnote.',
    source: NUMBER_LIGHT, params: { number: '42', label: 'Field notes', caption: 'Hours saved every week by a handful of small automations.', accent: 'c2410c' },
  },
  {
    name: 'countdown-tiles', title: 'Countdown tiles', category: 'stat', tags: ['countdown', 'event', 'tiles'],
    description: 'Days, hours and minutes left as frosted glass tiles on a violet-to-pink gradient. Values come from params.',
    source: COUNTDOWN_TILES, params: { title: 'Launch in', days: '12', hours: '07', minutes: '45', date: 'Dec 31 at 09:00 UTC' },
  },
  {
    name: 'battery', title: 'Battery level', category: 'stat', tags: ['battery', 'gauge', 'device'],
    description: 'A battery gauge built from ten segments that turn green, amber or red with the level, plus a big percentage.',
    source: BATTERY, params: { level: '78', label: 'Charging', device: 'Field sensor 12' },
  },
  {
    name: 'rating-breakdown', title: 'Rating breakdown', category: 'stat', tags: ['rating', 'reviews', 'stars'],
    description: 'A 4.8 rating with partly filled gold stars and a five-row distribution chart. Warm cream card.',
    source: RATING_BREAKDOWN, params: { rating: '4.8', count: '2,481', dist: '70,20,6,3,1', title: 'Pocket Planner' },
  },
  {
    name: 'streak-counter', title: 'Streak counter', category: 'stat', tags: ['streak', 'habit', 'square'],
    description: 'A big day streak on a warm orange-to-magenta gradient with a week of dots showing which days are done.',
    source: STREAK_COUNTER, params: { days: '42', week: '1111100', today: '4', label: 'day streak' },
  },
  {
    name: 'speedometer', title: 'Speedometer', category: 'stat', tags: ['gauge', 'speed', 'dark'],
    description: 'A half-circle gauge of 60 colour-graded bars with a rotated needle and a big readout. Green to red.',
    source: SPEEDOMETER, params: { label: 'Speed', value: '128', max: '200', unit: 'km/h' },
  },
  {
    name: 'scoreboard', title: 'Scoreboard', category: 'stat', tags: ['sports', 'score', 'card'],
    description: 'A generic Home vs Away result card with crests, a big score and a status chip. Invented teams, your colours.',
    source: SCOREBOARD, params: { home: 'Harbor Hawks', away: 'Ridge Rovers', hs: '3', as: '2', status: 'Full time' },
  },
];
