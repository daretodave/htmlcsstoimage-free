import type { ExampleTemplate } from '../types.js';

// Small generators keep the repetitive markup (bars around a ring, dots on orbits) readable. Everything they output is plain {{t}} math.
const loaderBars = Array.from({ length: 12 }, (_, k) => {
  const off = (1 - k / 12).toFixed(3); // bar k is brightest when the sweep reaches it; (t+off)%1 wraps, so t=1 equals t=0
  return `<div class="sq" style="transform:rotate(${k * 30}deg)"><div class="br" style="opacity:{{ 1-((t+${off})%1)*0.85 }}"></div></div>`;
}).join('');
const eqBars = [3, 2, 4, 3, 5, 2, 4, 3, 2, 5].map((c, k) => {
  const ph = (k * 0.17).toFixed(2), hue = ['#22d3ee', '#38bdf8', '#60a5fa', '#818cf8', '#a78bfa', '#c084fc', '#e879f9', '#f472b6', '#fb7185', '#fb923c'][k];
  return `<div class="eq" style="height:{{ 24+120*abs(sin(pi*(t*${c}+${ph}))) }}px;background:${hue}"></div>`;
}).join('');
const marqueeRow = (cls: string, v: string, def: string, fwd: boolean) => {
  // Each item is its own absolutely placed 480 px cell; cell k sits at k*480 - t*480 (or the mirror), five cells cover the 480 px window with margin.
  const items = Array.from({ length: 5 }, (_, k) => `<div class="it" style="left:{{ ${fwd ? `${k * 480}-t*480` : `${k * 480 - 960}+t*480`} }}px">{{${v}|${def}}}<span class="sep">●</span></div>`).join('');
  return `<div class="row ${cls}">${items}</div>`;
};

export const ANIMATED_TEMPLATES: ExampleTemplate[] = [
  {
    slug: 'anim-sweep-title', title: 'Animated: Gradient sweep title', category: 'animated', width: 480, height: 270, format: 'gif', duration: 2, fps: 12,
    description: 'A bold title with a light band sweeping across it, looping forever. Edit the words and the two colours.',
    css: `.a{box-sizing:border-box;position:relative;width:100%;height:100%;overflow:hidden;background:linear-gradient(135deg,{{c1|#1e1b4b}},{{c2|#4c1d95}});display:flex;flex-direction:column;align-items:center;justify-content:center}
.t{font-size:64px;font-weight:800;color:#fff;letter-spacing:-2px}
.s{margin-top:8px;font-size:22px;color:#c4b5fd;letter-spacing:6px}
.band{position:absolute;top:-40px;width:90px;height:360px;background:rgba(255,255,255,.22);transform:rotate(18deg);left:{{ -200+t*880 }}px}`,
    html: `<div class="a"><div class="t">{{title|Big Launch}}</div><div class="s">{{sub|COMING SOON}}</div><div class="band"></div></div>`,
  },
  {
    slug: 'anim-live-pulse', title: 'Animated: Live pulse', category: 'animated', width: 480, height: 270, format: 'gif', duration: 2, fps: 12,
    description: 'A LIVE chip with a pulsing red dot and a ring that expands and fades, looping every two seconds. Edit the headline and the label under it.',
    css: `.a{box-sizing:border-box;position:relative;width:100%;height:100%;overflow:hidden;background:linear-gradient(160deg,#16181f,#0b0c10);display:flex;flex-direction:column;align-items:center;justify-content:center}
.chip{display:flex;flex-direction:row;align-items:center;gap:20px;background:#262932;border-radius:44px;padding:12px 34px 12px 18px}
.dw{position:relative;width:44px;height:44px}
.ring{box-sizing:border-box;position:absolute;border-radius:100px;border:4px solid #ef4444;left:{{ 22-(11+((t)%1)*30) }}px;top:{{ 22-(11+((t)%1)*30) }}px;width:{{ 22+((t)%1)*60 }}px;height:{{ 22+((t)%1)*60 }}px;opacity:{{ 0.9-((t)%1)*0.9 }}}
.dot{position:absolute;border-radius:50px;background:#ef4444;left:{{ 22-(9+2.5*sin(2*pi*t)) }}px;top:{{ 22-(9+2.5*sin(2*pi*t)) }}px;width:{{ 18+5*sin(2*pi*t) }}px;height:{{ 18+5*sin(2*pi*t) }}px}
.lv{font-size:44px;font-weight:700;color:#fff;letter-spacing:6px}
.ti{margin-top:26px;font-size:30px;font-weight:700;color:#e8eaf2}
.su{margin-top:6px;font-size:18px;color:#8a90a6;letter-spacing:3px}`,
    html: `<div class="a"><div class="chip"><div class="dw"><div class="ring"></div><div class="dot"></div></div><div class="lv">{{chip|LIVE}}</div></div><div class="ti">{{title|Studio session}}</div><div class="su">{{sub|1,204 WATCHING}}</div></div>`,
  },
  {
    slug: 'anim-loader-ring', title: 'Animated: Loader ring', category: 'animated', width: 360, height: 360, format: 'gif', duration: 2, fps: 12,
    description: 'A spinning loader ring made of twelve bars with a fading tail, on a soft light background. Change the label in the middle and the bar colour.',
    css: `.a{box-sizing:border-box;position:relative;width:100%;height:100%;overflow:hidden;background:linear-gradient(160deg,#f5f6ff,#e6e9ff)}
.sq{position:absolute;left:40px;top:40px;width:280px;height:280px;display:flex;flex-direction:row;justify-content:center}
.br{width:16px;height:50px;border-radius:8px;background:{{color|#4f46e5}}}
.mid{position:absolute;left:0;top:0;width:360px;height:360px;display:flex;flex-direction:column;align-items:center;justify-content:center}
.lb{font-size:28px;font-weight:700;color:#272a66;letter-spacing:-1px}
.sb{font-size:13px;color:#7377b3;letter-spacing:3px;margin-top:6px}`,
    html: `<div class="a">${loaderBars}<div class="mid"><div class="lb">{{label|Loading}}</div><div class="sb">{{sub|PLEASE WAIT}}</div></div></div>`,
  },
  {
    slug: 'anim-equalizer-bars', title: 'Animated: Equalizer bars', category: 'animated', width: 480, height: 270, format: 'mp4', duration: 2, fps: 20,
    description: 'Ten rainbow equalizer bars bouncing in time under a now-playing title. A seamless two-second MP4 loop; edit the headline and the track name.',
    css: `.a{box-sizing:border-box;width:100%;height:100%;overflow:hidden;background:linear-gradient(180deg,#120f24,#070610);padding:26px 44px;display:flex;flex-direction:column;justify-content:space-between}
.hd{display:flex;flex-direction:column}
.k{font-size:16px;color:#a78bfa;letter-spacing:5px;font-weight:700}
.tr{font-size:32px;font-weight:700;color:#fff;margin-top:4px;letter-spacing:-1px}
.bars{display:flex;flex-direction:row;align-items:flex-end;gap:12px;height:150px}
.eq{flex:1;border-radius:6px 6px 0 0}`,
    html: `<div class="a"><div class="hd"><div class="k">{{kicker|NOW PLAYING}}</div><div class="tr">{{track|Midnight Drive}}</div></div><div class="bars">${eqBars}</div></div>`,
  },
  {
    slug: 'anim-marquee-text', title: 'Animated: Marquee text', category: 'animated', width: 480, height: 270, format: 'mp4', duration: 2, fps: 20,
    description: 'Three rows of bold text sliding in opposite directions and wrapping around without a jump, like a ticker. Edit the three phrases and the background.',
    css: `.a{box-sizing:border-box;width:100%;height:100%;overflow:hidden;background:{{bg|#fde047}};display:flex;flex-direction:column;justify-content:space-around}
.row{position:relative;height:72px;overflow:hidden}
.it{position:absolute;top:0;width:480px;height:72px;display:flex;flex-direction:row;align-items:center;justify-content:center;font-size:48px;font-weight:700;letter-spacing:-1px;white-space:nowrap}
.sep{font-size:22px;margin:0 18px}
.r1{background:#111111;color:#fde047}.r2{color:#111111}.r3{background:#ef4444;color:#ffffff}`,
    html: `<div class="a">${marqueeRow('r1', 'a', 'KEEP SHIPPING', true)}${marqueeRow('r2', 'b', 'SMALL RELEASES', false)}${marqueeRow('r3', 'c', 'STAY CURIOUS', true)}</div>`,
  },
  {
    slug: 'anim-orbit-logo', title: 'Animated: Orbit logo', category: 'animated', width: 480, height: 480, format: 'mp4', duration: 2, fps: 20,
    description: 'A gradient rounded-square mark with three dots orbiting it at different speeds and directions, then a caption. Loops seamlessly as MP4.',
    css: `.a{box-sizing:border-box;position:relative;width:100%;height:100%;overflow:hidden;background:radial-gradient(circle at 50% 42%,#1e2a5a,#0a0e24)}
.o{position:absolute;border-radius:300px;border:2px solid rgba(255,255,255,.12)}
.o1{left:100px;top:55px;width:280px;height:280px}.o2{left:60px;top:15px;width:360px;height:360px}.o3{left:20px;top:-25px;width:440px;height:440px}
.ly{position:absolute;display:flex;flex-direction:row;justify-content:center}
.l1{left:100px;top:55px;width:280px;height:280px;transform:rotate({{ t*360 }}deg)}
.l2{left:60px;top:15px;width:360px;height:360px;transform:rotate({{ 0-t*360 }}deg)}
.l3{left:20px;top:-25px;width:440px;height:440px;transform:rotate({{ t*720 }}deg)}
.d1{width:22px;height:22px;margin-top:-10px;border-radius:11px;background:#22d3ee}
.d2{width:28px;height:28px;margin-top:-13px;border-radius:14px;background:#f472b6}
.d3{width:16px;height:16px;margin-top:-7px;border-radius:8px;background:#fde68a}
.mk{position:absolute;left:180px;top:135px;width:120px;height:120px;border-radius:32px;background:linear-gradient(135deg,#6366f1,#ec4899);box-shadow:0 0 50px rgba(120,100,255,.6);transform:rotate({{ 8*sin(2*pi*t) }}deg)}
.cp{position:absolute;left:0;top:400px;width:480px;text-align:center;font-size:34px;font-weight:700;color:#fff;letter-spacing:8px}`,
    html: `<div class="a"><div class="o o1"></div><div class="o o2"></div><div class="o o3"></div><div class="ly l1"><div class="d1"></div></div><div class="ly l2"><div class="d2"></div></div><div class="ly l3"><div class="d3"></div></div><div class="mk"></div><div class="cp">{{name|Orbit}}</div></div>`,
  },
];
