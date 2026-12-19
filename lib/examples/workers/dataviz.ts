import type { ExampleWorker } from '../types.js';

// Everything here is drawn with divs and flex only (the renderer has no SVG and no conic-gradient).
// Sources are String.raw with no backticks and no dollar-brace, so they embed safely.

const BAR_CHART = String.raw`// Bar chart: vertical bars with value labels, the tallest one highlighted.
//   GET /w/hcf/bar-chart.png?title=Orders+this+week&labels=Mon,Tue,Wed,Thu,Fri,Sat,Sun&values=12,19,8,24,17,29,14&color=3b82f6
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const title = (p.title ?? 'Orders this week').slice(0, 40);
  const color = /^[0-9a-f]{6}$/i.test(p.color ?? '') ? '#' + p.color : '#3b82f6';
  const labels = (p.labels ?? 'Mon,Tue,Wed,Thu,Fri,Sat,Sun').split(',').map((s) => s.trim().slice(0, 8));
  // numbers only, 2 to 10 of them; anything unreadable becomes 0
  const values = (p.values ?? '12,19,8,24,17,29,14').split(',').slice(0, 10).map((s) => Math.max(0, Number(s) || 0));
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const max = Math.max(1, ...values), top = values.indexOf(Math.max(...values));
  const AREA = 360; // pixel height of the plot

  let grid = ''; for (let i = 0; i <= 4; i++) grid += '<div class="g" style="top:' + Math.round((AREA * i) / 4) + 'px"></div>';
  const cols = values.map((v, i) => {
    const h = Math.max(6, Math.round((v / max) * (AREA - 40)));
    const hot = i === top;
    return '<div class="col"><div class="val" style="color:' + (hot ? color : '#6b7280') + '">' + v + '</div>' +
      '<div class="bar" style="height:' + h + 'px;background:' + (hot ? color : '#c9d6f2') + '"></div></div>';
  }).join('');
  const names = values.map((_, i) => '<div class="nm">' + esc(labels[i] ?? '') + '</div>').join('');

  const html =
    '<div class="p"><div class="t">' + esc(title) + '</div>' +
    '<div class="plot"><div class="grid">' + grid + '</div><div class="cols">' + cols + '</div></div>' +
    '<div class="names">' + names + '</div></div>';
  const css =
    '.p{box-sizing:border-box;width:100%;height:100%;display:flex;flex-direction:column;padding:48px 70px;background:#fbfcff}' +
    '.t{font-size:44px;font-weight:800;letter-spacing:-1px;color:#12172b;margin-bottom:26px}' +
    '.plot{position:relative;height:' + AREA + 'px}' +
    '.grid{position:absolute;left:0;top:0;width:100%;height:' + AREA + 'px}' +
    '.g{position:absolute;left:0;width:100%;height:2px;background:#e6eaf5}' +
    '.cols{position:absolute;left:0;top:0;width:100%;height:' + AREA + 'px;display:flex;flex-direction:row;align-items:flex-end;gap:22px}' +
    '.col{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end}' +
    '.val{font-size:28px;font-weight:700;margin-bottom:8px}' +
    '.bar{width:100%;border-radius:12px 12px 0 0}' +
    '.names{display:flex;flex-direction:row;gap:22px;margin-top:14px}.nm{flex:1;text-align:center;font-size:26px;color:#6b7280}';
  return ctx.render({ html, css, width: 1200, height: 630 });
}
`;

const SPARKLINE = String.raw`// Sparkline: a big number with a smooth trend line drawn from rotated segments and a soft area underneath.
//   GET /w/hcf/sparkline.png?label=Daily+visitors&value=18,420&delta=%2B6.2%25&values=12,14,13,17,16,21,19,24,22,27,26,31&color=22d3ee
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const label = (p.label ?? 'Daily visitors').slice(0, 28);
  const value = (p.value ?? '18,420').slice(0, 10);
  const delta = (p.delta ?? '+6.2%').slice(0, 8);
  const color = /^[0-9a-f]{6}$/i.test(p.color ?? '') ? '#' + p.color : '#22d3ee';
  const nums = (p.values ?? '12,14,13,17,16,21,19,24,22,27,26,31,29,35').split(',').slice(0, 40).map((s) => Number(s)).filter((n) => Number.isFinite(n));
  const values = nums.length >= 2 ? nums : [1, 3, 2, 5];
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');

  const W = 620, H = 300, PAD = 24;
  const lo = Math.min(...values), hi = Math.max(...values), span = Math.max(1e-9, hi - lo);
  const X = (i: number) => (i * W) / (values.length - 1);
  const Y = (v: number) => H - PAD - ((v - lo) / span) * (H - PAD * 2);
  let seg = '', area = '';
  for (let i = 0; i < values.length - 1; i++) {
    const x1 = X(i), y1 = Y(values[i]), x2 = X(i + 1), y2 = Y(values[i + 1]);
    const len = Math.hypot(x2 - x1, y2 - y1) + 4, ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
    // each segment is a thin bar centred on the midpoint of two data points and rotated to join them
    seg += '<div style="position:absolute;left:' + ((x1 + x2) / 2 - len / 2).toFixed(1) + 'px;top:' + ((y1 + y2) / 2 - 3).toFixed(1) + 'px;width:' + len.toFixed(1) + 'px;height:6px;border-radius:3px;background:' + color + ';transform:rotate(' + ang.toFixed(2) + 'deg)"></div>';
  }
  // the area under the line: thin vertical strips whose height follows the interpolated line
  for (let x = 0; x < W; x += 8) {
    const f = (x / W) * (values.length - 1), i = Math.min(values.length - 2, Math.floor(f)), v = values[i] + (values[i + 1] - values[i]) * (f - i);
    area += '<div style="position:absolute;left:' + x + 'px;top:' + Y(v).toFixed(1) + 'px;width:8px;height:' + (H - Y(v)).toFixed(1) + 'px;background:linear-gradient(180deg,' + color + '55,' + color + '00)"></div>';
  }
  const last = values.length - 1;
  const dot = '<div style="position:absolute;left:' + (X(last) - 14) + 'px;top:' + (Y(values[last]) - 14) + 'px;width:28px;height:28px;border-radius:14px;background:#0b1020;border:6px solid ' + color + '"></div>';

  const html =
    '<div class="p"><div class="l"><div class="lab">' + esc(label) + '</div><div class="num">' + esc(value) + '</div><div class="d">' + esc(delta) + '<span> vs last period</span></div></div>' +
    '<div class="chart">' + area + seg + dot + '</div></div>';
  const css =
    '.p{box-sizing:border-box;width:100%;height:100%;display:flex;flex-direction:row;align-items:center;justify-content:space-between;padding:0 90px 0 80px;background:linear-gradient(135deg,#0b1020,#151b3a)}' +
    '.l{display:flex;flex-direction:column;width:400px}' +
    '.lab{font-size:32px;letter-spacing:3px;text-transform:uppercase;color:#7f8bb8}' +
    '.num{font-size:128px;font-weight:800;color:#ffffff;letter-spacing:-5px;line-height:1.05;margin:10px 0}' +
    '.d{align-self:flex-start;font-size:34px;font-weight:700;color:#0b1020;background:' + color + ';padding:6px 22px;border-radius:30px}.d span{font-weight:400;color:#0b1020}' +
    '.chart{position:relative;width:' + W + 'px;height:' + H + 'px}';
  return ctx.render({ html, css, width: 1200, height: 630 });
}
`;

const DONUT_CHART = String.raw`// Donut chart: up to 4 segments as a ring of tiny rotated bars, with a legend. Segments are "Name:value" pairs.
//   GET /w/hcf/donut-chart.png?title=Time+spent&data=Design:40,Build:30,Review:20,Admin:10
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const title = (p.title ?? 'Where the week goes').slice(0, 36);
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const palette = ['#f97316', '#14b8a6', '#6366f1', '#e11d74'];
  let segs = (p.data ?? 'Design:40,Build:30,Review:20,Admin:10').split(',').slice(0, 4).map((s, i) => {
    const k = s.lastIndexOf(':'); const name = (k > 0 ? s.slice(0, k) : s).trim().slice(0, 14) || 'Item ' + (i + 1);
    return { name, v: Math.max(0, Number(k > 0 ? s.slice(k + 1) : s) || 0), c: palette[i] };
  }).filter((s) => s.v > 0);
  if (!segs.length) segs = [{ name: 'Empty', v: 1, c: palette[0] }];
  const total = segs.reduce((a, s) => a + s.v, 0);

  // 240 bars around the circle, each coloured by the segment its angle falls in; bars within 1 degree of a boundary are skipped to leave a gap.
  const SIZE = 440, THICK = 70, STEPS = 240, barW = Math.ceil((Math.PI * SIZE) / STEPS * 1.5);
  const bounds: number[] = []; let acc = 0; for (const s of segs) { acc += (s.v / total) * 360; bounds.push(acc); }
  let ring = '';
  for (let i = 0; i < STEPS; i++) {
    const deg = (i * 360) / STEPS;
    const k = bounds.findIndex((b) => deg < b);
    const edge = segs.length > 1 && [0, ...bounds].some((b) => Math.abs(deg - b) < 1.6);
    if (edge) continue;
    ring += '<div class="sq" style="transform:rotate(' + deg.toFixed(2) + 'deg)"><div class="bar" style="width:' + barW + 'px;background:' + segs[Math.max(0, k)].c + '"></div></div>';
  }
  const legend = segs.map((s) =>
    '<div class="li"><div class="sw" style="background:' + s.c + '"></div><div class="nm">' + esc(s.name) + '</div><div class="pc">' + Math.round((s.v / total) * 100) + '%</div></div>').join('');

  const html =
    '<div class="p"><div class="ring">' + ring + '<div class="mid"><div class="big">' + Math.round((segs[0].v / total) * 100) + '%</div><div class="sm">' + esc(segs[0].name) + '</div></div></div>' +
    '<div class="r"><div class="t">' + esc(title) + '</div>' + legend + '</div></div>';
  const css =
    '.p{box-sizing:border-box;width:100%;height:100%;display:flex;flex-direction:row;align-items:center;justify-content:space-around;padding:0 70px;background:#fff7ec}' +
    '.ring{position:relative;width:' + SIZE + 'px;height:' + SIZE + 'px}' +
    '.sq{position:absolute;left:0;top:0;width:' + SIZE + 'px;height:' + SIZE + 'px;display:flex;flex-direction:row;justify-content:center}.bar{height:' + THICK + 'px}' +
    '.mid{position:absolute;left:0;top:0;width:' + SIZE + 'px;height:' + SIZE + 'px;display:flex;flex-direction:column;align-items:center;justify-content:center}' +
    '.big{font-size:104px;font-weight:800;letter-spacing:-4px;color:#2b1a0a;line-height:1}.sm{font-size:28px;color:#8a6a4a;margin-top:6px}' +
    '.r{display:flex;flex-direction:column;width:450px}' +
    '.t{font-size:50px;font-weight:800;letter-spacing:-1px;line-height:1.05;color:#2b1a0a;margin-bottom:30px}' +
    '.li{display:flex;flex-direction:row;align-items:center;gap:20px;padding:15px 0;border-top:3px solid #f1dcc2}' +
    '.sw{width:34px;height:34px;border-radius:10px}.nm{flex:1;font-size:34px;color:#2b1a0a}.pc{font-size:34px;font-weight:800;color:#2b1a0a}';
  return ctx.render({ html, css, width: 1200, height: 630 });
}
`;

const HEATMAP = String.raw`// Heatmap: a 7 x 20 grid of rounded cells (a contribution calendar look). The pattern is deterministic: same ?seed, same picture.
//   GET /w/hcf/heatmap.png?title=Writing+streak&seed=7&color=34d399
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const title = (p.title ?? 'Writing streak').slice(0, 30);
  const base = /^[0-9a-f]{6}$/i.test(p.color ?? '') ? p.color! : '34d399';
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  let seed = (Math.floor(Number(p.seed ?? 7)) || 7) >>> 0;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };

  // five intensity levels: the accent colour mixed with the dark background
  const mix = (a: number, f: number) => { const bg = [24, 29, 40]; const c = [0, 2, 4].map((i) => parseInt(base.slice(i, i + 2), 16)); return 'rgb(' + c.map((v, i) => Math.round(bg[i] + (v - bg[i]) * f)).join(',') + ')'; };
  const levels = [mix(0, 0), mix(0, 0.28), mix(0, 0.52), mix(0, 0.78), mix(0, 1)];
  let total = 0, cols = '';
  for (let w = 0; w < 20; w++) {
    let col = '';
    for (let d = 0; d < 7; d++) {
      const weekend = d === 0 || d === 6;
      const r = rnd() * (weekend ? 0.7 : 1) * (0.55 + (w / 20) * 0.6); // busier lately
      const lv = r < 0.28 ? 0 : r < 0.5 ? 1 : r < 0.7 ? 2 : r < 0.86 ? 3 : 4;
      total += lv * 2;
      col += '<div class="c" style="background:' + levels[lv] + '"></div>';
    }
    cols += '<div class="w">' + col + '</div>';
  }
  const key = levels.map((c) => '<div class="k" style="background:' + c + '"></div>').join('');

  const html =
    '<div class="p"><div class="head"><div><div class="t">' + esc(title) + '</div><div class="s">' + total + ' entries in the last 20 weeks</div></div>' +
    '<div class="leg"><span>Less</span>' + key + '<span>More</span></div></div><div class="grid">' + cols + '</div></div>';
  const css =
    '.p{box-sizing:border-box;width:100%;height:100%;display:flex;flex-direction:column;justify-content:center;gap:34px;padding:0 70px;background:#10131c}' +
    '.head{display:flex;flex-direction:row;justify-content:space-between;align-items:flex-end}' +
    '.t{font-size:52px;font-weight:800;letter-spacing:-1px;color:#ffffff}.s{font-size:26px;color:#7e879f;margin-top:6px}' +
    '.leg{display:flex;flex-direction:row;align-items:center;gap:8px;font-size:22px;color:#7e879f}.k{width:26px;height:26px;border-radius:6px}.leg span{margin:0 8px}' +
    '.grid{display:flex;flex-direction:row;gap:8px}.w{flex:1;display:flex;flex-direction:column;gap:8px}.c{width:100%;height:38px;border-radius:8px}';
  return ctx.render({ html, css, width: 1200, height: 500 });
}
`;

const LEADERBOARD = String.raw`// Leaderboard: ranked rows with score bars and gold, silver and bronze medals (the players are invented).
//   GET /w/hcf/leaderboard.png?title=Weekly+Quiz+Night&data=Nova:9420,Quill:8710,Juniper:7960,Pepper:6100,Moss:5240
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const title = (p.title ?? 'Weekly Quiz Night').slice(0, 30);
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const rows = (p.data ?? 'Nova:9420,Quill:8710,Juniper:7960,Pepper:6100,Moss:5240').split(',').slice(0, 6).map((s, i) => {
    const k = s.lastIndexOf(':'); return { name: (k > 0 ? s.slice(0, k) : s).trim().slice(0, 16) || 'Player ' + (i + 1), score: Math.max(0, Number(k > 0 ? s.slice(k + 1) : 0) || 0) };
  }).sort((a, b) => b.score - a.score);
  const max = Math.max(1, ...rows.map((r) => r.score));
  const medal = ['#f5b301', '#aab4c8', '#c97b3d'];
  const fmt = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  const list = rows.map((r, i) => {
    const m = medal[i] ?? '#d9d4f2', w = Math.max(6, Math.round((r.score / max) * 100));
    return '<div class="row"><div class="rk" style="background:' + m + ';color:' + (i < 3 ? '#ffffff' : '#5b4fa8') + '">' + (i + 1) + '</div>' +
      '<div class="mid"><div class="nm">' + esc(r.name) + '</div><div class="track"><div class="fill" style="width:' + w + '%;background:' + (i === 0 ? 'linear-gradient(90deg,#8b5cf6,#d946ef)' : '#a99cf0') + '"></div></div></div>' +
      '<div class="sc">' + fmt(r.score) + '</div></div>';
  }).join('');

  const html = '<div class="p"><div class="hd"><div class="tag">LEADERBOARD</div><div class="t">' + esc(title) + '</div></div><div class="list">' + list + '</div></div>';
  const css =
    '.p{box-sizing:border-box;width:100%;height:100%;display:flex;flex-direction:column;padding:80px 70px;background:linear-gradient(170deg,#f5f2ff,#e6defb)}' +
    '.tag{font-size:26px;font-weight:700;letter-spacing:8px;color:#8b5cf6}.t{font-size:84px;font-weight:800;letter-spacing:-3px;line-height:1.02;color:#231a4a;margin-top:10px}' +
    '.list{display:flex;flex-direction:column;gap:22px;margin-top:56px}' +
    '.row{display:flex;flex-direction:row;align-items:center;gap:28px;padding:26px 34px;background:#ffffff;border-radius:28px;box-shadow:0 10px 30px rgba(80,50,160,.14)}' +
    '.rk{width:84px;height:84px;border-radius:42px;font-size:42px;font-weight:800;display:flex;align-items:center;justify-content:center}' +
    '.mid{flex:1;display:flex;flex-direction:column;gap:14px}.nm{font-size:40px;font-weight:700;color:#231a4a}' +
    '.track{height:18px;border-radius:9px;background:#efeafc;overflow:hidden}.fill{height:18px;border-radius:9px}' +
    '.sc{font-size:44px;font-weight:800;color:#231a4a;width:170px;text-align:right}';
  return ctx.render({ html, css, width: 1080, height: 1350 });
}
`;

const TIMELINE = String.raw`// Timeline: milestones along a horizontal line, alternating above and below. Items are "date|label" pairs joined with a semicolon.
//   GET /w/hcf/timeline.png?title=Project+Maple&items=Jan|Kickoff;Mar|First+prototype;May|Private+beta;Aug|Public+launch;Nov|Version+2
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const title = (p.title ?? 'Project Maple').slice(0, 30);
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const items = (p.items ?? 'Jan|Kickoff;Mar|First prototype;May|Private beta;Aug|Public launch;Nov|Version 2').split(';').slice(0, 6).map((s) => {
    const [d, ...rest] = s.split('|'); return { date: (d ?? '').trim().slice(0, 10), label: (rest.join('|') || d || '').trim().slice(0, 26) };
  });
  const colors = ['#0ea5e9', '#6366f1', '#14b8a6', '#f59e0b', '#ec4899', '#22c55e'];
  const W = 1200 - 160, step = W / items.length;

  // each milestone is a 'slot' as wide as its share of the line; even ones put the text above the line, odd ones below
  const slots = items.map((it, i) => {
    const up = i % 2 === 0, c = colors[i % colors.length];
    const card = '<div class="card" style="border-color:' + c + '"><div class="dt" style="color:' + c + '">' + esc(it.date) + '</div><div class="lb">' + esc(it.label) + '</div></div>';
    return '<div class="slot" style="width:' + step + 'px;left:' + Math.round(i * step) + 'px">' +
      '<div class="half top">' + (up ? card + '<div class="stem" style="background:' + c + '"></div>' : '') + '</div>' +
      '<div class="dot" style="background:' + c + '"></div>' +
      '<div class="half bot">' + (up ? '' : '<div class="stem" style="background:' + c + '"></div>' + card) + '</div></div>';
  }).join('');

  const html = '<div class="p"><div class="t">' + esc(title) + '</div><div class="stage"><div class="axis"></div>' + slots + '</div></div>';
  const css =
    '.p{box-sizing:border-box;position:relative;width:100%;height:100%;padding:44px 80px;background:#eef4ff}' +
    '.t{font-size:60px;font-weight:800;letter-spacing:-2px;color:#12214a}' +
    '.stage{position:relative;width:' + W + 'px;height:470px;margin-top:10px}' +
    '.axis{position:absolute;left:0;top:231px;width:' + W + 'px;height:8px;border-radius:4px;background:#b9c9ee}' +
    '.slot{position:absolute;top:0;height:470px;display:flex;flex-direction:column;align-items:center}' +
    '.half{width:100%;height:215px;display:flex;flex-direction:column;align-items:center}.top{justify-content:flex-end}.bot{justify-content:flex-start}' +
    '.dot{width:40px;height:40px;border-radius:20px;border:8px solid #eef4ff;margin:-1px 0;box-sizing:border-box;width:40px}' +
    '.stem{width:4px;height:34px}' +
    '.card{box-sizing:border-box;width:' + (step - 18) + 'px;padding:18px 8px 20px;text-align:center;background:#ffffff;border-radius:16px;border-top:6px solid #000;box-shadow:0 8px 20px rgba(30,60,140,.14)}' +
    '.dt{font-size:36px;font-weight:800}.lb{font-size:29px;line-height:1.2;color:#233258;margin-top:6px}';
  return ctx.render({ html, css, width: 1200, height: 630 });
}
`;

export const DATAVIZ_WORKERS: ExampleWorker[] = [
  { name: 'bar-chart', title: 'Bar chart', category: 'dataviz', tags: ['chart', 'bars', 'data'], description: 'A clean vertical bar chart from comma-separated labels and values, with gridlines, value labels and the tallest bar highlighted.', source: BAR_CHART, params: { title: 'Orders this week', labels: 'Mon,Tue,Wed,Thu,Fri,Sat,Sun', values: '12,19,8,24,17,29,14', color: '3b82f6' } },
  { name: 'sparkline', title: 'Sparkline stat', category: 'dataviz', tags: ['sparkline', 'trend', 'dashboard'], description: 'A big number beside a glowing trend line. The line is built from rotated bars and an area of gradient strips: no SVG.', source: SPARKLINE, params: { label: 'Daily visitors', value: '18,420', delta: '+6.2%', values: '12,14,13,17,16,21,19,24,22,27,26,31,29,35', color: '22d3ee' } },
  { name: 'donut-chart', title: 'Donut chart', category: 'dataviz', tags: ['donut', 'chart', 'legend'], description: 'A donut made of 240 tiny rotated bars with up to four named segments, percentages and a legend, on a warm cream card.', source: DONUT_CHART, params: { title: 'Where the week goes', data: 'Design:40,Build:30,Review:20,Admin:10' } },
  { name: 'heatmap', title: 'Heatmap calendar', category: 'dataviz', tags: ['heatmap', 'streak', 'calendar'], description: 'A 7 by 20 contribution-style heatmap with five intensity levels in any accent colour. Deterministic from the seed.', source: HEATMAP, params: { title: 'Writing streak', seed: '7', color: '34d399' } },
  { name: 'leaderboard', title: 'Leaderboard', category: 'dataviz', tags: ['ranking', 'leaderboard', 'game'], description: 'A tall ranking card with gold, silver and bronze medals, score bars and totals for up to six invented players.', source: LEADERBOARD, params: { title: 'Weekly Quiz Night', data: 'Nova:9420,Quill:8710,Juniper:7960,Pepper:6100,Moss:5240' } },
  { name: 'timeline', title: 'Timeline', category: 'dataviz', tags: ['timeline', 'roadmap', 'milestones'], description: 'A horizontal milestone timeline with coloured dots and cards that alternate above and below the line.', source: TIMELINE, params: { title: 'Project Maple', items: 'Jan|Kickoff;Mar|First prototype;May|Private beta;Aug|Public launch;Nov|Version 2' } },
];
