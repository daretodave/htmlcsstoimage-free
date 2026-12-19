import type { ExampleWorker } from '../types.js';

const PULSE_RINGS = String.raw`// Pulse rings: three rings that expand and fade, looping forever. GET /w/hcf/pulse-rings.gif (or .mp4) ?color=38bdf8&label=Listening
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const color = /^[0-9a-f]{6}$/i.test(p.color ?? '') ? '#' + p.color : '#38bdf8';
  const label = (p.label ?? 'Listening').slice(0, 20);
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');

  // {{ ... }} is filled per frame by the renderer: t runs 0..1 over the loop. (t+k)%1 staggers the rings, so frame 1 follows the last frame.
  const S = 400, R0 = 60, R1 = 340;
  let rings = '';
  for (let k = 0; k < 3; k++) {
    const ph = '((t+' + (k / 3).toFixed(3) + ')%1)';
    const size = '(' + R0 + '+' + ph + '*' + (R1 - R0) + ')';
    rings += '<div class="r" style="width:{{ ' + size + ' }}px;height:{{ ' + size + ' }}px;left:{{ ' + S / 2 + '-' + size + '/2 }}px;top:{{ ' + S / 2 + '-' + size + '/2 }}px;opacity:{{ 0.9-' + ph + '*0.9 }}"></div>';
  }
  const html = '<div class="s">' + rings + '<div class="dot"></div><div class="lab">' + esc(label) + '</div></div>';
  const css =
    '.s{position:relative;width:100%;height:100%;overflow:hidden;background:linear-gradient(160deg,#0b1020,#111a35)}' +
    '.r{position:absolute;border-radius:999px;border:6px solid ' + color + '}' +
    '.dot{position:absolute;left:' + (S / 2 - 30) + 'px;top:' + (S / 2 - 30) + 'px;width:60px;height:60px;border-radius:30px;background:' + color + ';box-shadow:0 0 40px ' + color + '}' +
    '.lab{position:absolute;left:0;top:' + (S - 54) + 'px;width:' + S + 'px;text-align:center;font-size:22px;letter-spacing:6px;color:#9fb3d9;text-transform:uppercase}';
  const fps = 15, secs = 2;
  return ctx.render({ html, css, width: S, height: S, format: ctx.format === 'mp4' ? 'mp4' : 'gif', fps, duration: secs, frameCount: fps * secs });
}
`;


const LOADER_DOTS = String.raw`// Loader dots: three dots bounce in turn over soft shadows, looping forever.
//   GET /w/hcf/loader-dots.gif (or .mp4) ?color=ec4899&label=Loading
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const color = /^[0-9a-f]{6}$/i.test(p.color ?? '') ? '#' + p.color : '#ec4899';
  const label = (p.label ?? 'Loading').slice(0, 20);
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');

  // {{ ... }} is evaluated per frame (t runs 0..1). max(0, sin(2*pi*x)) is a bounce for half of the cycle and a rest for the other half.
  const W = 400, H = 240, D = 38, GAP = 74;
  let dots = '';
  for (let k = 0; k < 3; k++) {
    const x = W / 2 - D / 2 + (k - 1) * GAP;
    const bounce = 'max(0,sin(2*pi*((t+' + (0.88 * k).toFixed(2) + ')%1)))';
    dots += '<div class="shadow" style="left:' + (x - 4) + 'px;width:{{ ' + (D + 8) + '-14*' + bounce + ' }}px;opacity:{{ 0.35-0.2*' + bounce + ' }}"></div>';
    dots += '<div class="dot" style="left:' + x + 'px;top:{{ 112-60*' + bounce + ' }}px"></div>';
  }
  const html = '<div class="s">' + dots + '<div class="lab">' + esc(label) + '</div></div>';
  const css =
    '.s{position:relative;width:100%;height:100%;overflow:hidden;background:#fff5f9}' +
    '.dot{position:absolute;width:' + D + 'px;height:' + D + 'px;border-radius:' + D / 2 + 'px;background:' + color + '}' +
    '.shadow{position:absolute;top:170px;height:10px;border-radius:5px;background:#7a2b4d}' +
    '.lab{position:absolute;left:0;top:196px;width:' + W + 'px;text-align:center;font-size:18px;font-weight:700;letter-spacing:5px;color:#b0507a;text-transform:uppercase}';
  const fps = 15, secs = 2;
  return ctx.render({ html, css, width: W, height: H, format: ctx.format === 'mp4' ? 'mp4' : 'gif', fps, duration: secs, frameCount: fps * secs });
}
`;

const GRADIENT_SWEEP = String.raw`// Gradient sweep: a skeleton "loading" card with a soft highlight sliding across it, looping forever.
//   GET /w/hcf/gradient-sweep.gif (or .mp4) ?base=dbe2ef&shine=ffffff
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const hex = (v: string | undefined, d: string) => (/^[0-9a-f]{6}$/i.test(v ?? '') ? '#' + v : d);
  const base = hex(p.base, '#dbe2ef'), shine = hex(p.shine, '#ffffff');
  const W = 480, H = 270;

  // The highlight is a tilted translucent band; its left edge moves from off-screen left to off-screen right as t goes 0..1.
  const html =
    '<div class="s">' +
      '<div class="row"><div class="av"></div><div class="col"><div class="b" style="width:200px;height:16px"></div><div class="b" style="width:120px;height:12px"></div></div></div>' +
      '<div class="b hero"></div>' +
      '<div class="b" style="width:424px;height:12px"></div><div class="b" style="width:380px;height:12px"></div><div class="b" style="width:250px;height:12px"></div>' +
      '<div class="band"></div>' +
    '</div>';
  const css =
    '.s{position:relative;box-sizing:border-box;width:100%;height:100%;overflow:hidden;padding:28px;display:flex;flex-direction:column;gap:14px;background:#f5f7fb}' +
    '.row{display:flex;flex-direction:row;align-items:center;gap:16px}.col{display:flex;flex-direction:column;gap:10px}' +
    '.b{background:' + base + ';border-radius:8px}' +
    '.av{width:56px;height:56px;border-radius:28px;background:' + base + '}' +
    '.hero{width:424px;height:84px;border-radius:14px}' +
    '.band{position:absolute;top:-60px;width:120px;height:400px;transform:rotate(14deg);left:{{ -220+t*900 }}px;background:linear-gradient(90deg,rgba(255,255,255,0),' + shine + ',rgba(255,255,255,0));opacity:.85}';
  const fps = 15, secs = 2;
  return ctx.render({ html, css, width: W, height: H, format: ctx.format === 'mp4' ? 'mp4' : 'gif', fps, duration: secs, frameCount: fps * secs });
}
`;

const COUNTDOWN = String.raw`// Countdown 3-2-1: big numbers pop in and fade out one after another, then it starts over.
//   GET /w/hcf/countdown-321.gif (or .mp4) ?label=Get+ready&color=a78bfa
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const color = /^[0-9a-f]{6}$/i.test(p.color ?? '') ? '#' + p.color : '#a78bfa';
  const label = (p.label ?? 'Get ready').slice(0, 24);
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const S = 400;

  // u = t%1 (so t=1 is exactly t=0), step = floor(u*3) is 0,1,2, and q = (u*3)%1 is the progress inside the current number.
  const u = '(t%1)', step = 'floor(' + u + '*3)', q = '((' + u + '*3)%1)';
  let layers = '';
  for (let k = 0; k < 3; k++) {
    const on = 'max(0,1-abs(' + step + '-' + k + '))'; // 1 while this number's turn, else 0
    layers += '<div class="n" style="opacity:{{ ' + on + '*(1-0.7*' + q + ') }};font-size:{{ 210-80*' + q + ' }}px">' + (3 - k) + '</div>';
  }
  const html =
    '<div class="s"><div class="ring" style="width:{{ 260+110*' + q + ' }}px;height:{{ 260+110*' + q + ' }}px;left:{{ ' + S / 2 + '-(260+110*' + q + ')/2 }}px;top:{{ ' + S / 2 + '-(260+110*' + q + ')/2 }}px;opacity:{{ 0.8-0.8*' + q + ' }}"></div>' +
    layers + '<div class="lab">' + esc(label) + '</div></div>';
  const css =
    '.s{position:relative;width:100%;height:100%;overflow:hidden;background:linear-gradient(160deg,#1a1033,#0d0820)}' +
    '.ring{position:absolute;border-radius:999px;border:6px solid ' + color + '}' +
    '.n{position:absolute;left:0;top:0;width:' + S + 'px;height:' + S + 'px;display:flex;align-items:center;justify-content:center;font-weight:800;color:#ffffff;line-height:1}' +
    '.lab{position:absolute;left:0;top:' + (S - 48) + 'px;width:' + S + 'px;text-align:center;font-size:20px;font-weight:700;letter-spacing:7px;color:' + color + ';text-transform:uppercase}';
  const fps = 15, secs = 2;
  return ctx.render({ html, css, width: S, height: S, format: ctx.format === 'mp4' ? 'mp4' : 'gif', fps, duration: secs, frameCount: fps * secs });
}
`;

const TYPEWRITER = String.raw`// Typewriter: a line of text typed out letter by letter in a terminal window, with a blinking cursor. Plays once per loop.
//   GET /w/hcf/typewriter.gif (or .mp4) ?text=Hello,+world.+Ship+it.&color=34d399
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const color = /^[0-9a-f]{6}$/i.test(p.color ?? '') ? '#' + p.color : '#34d399';
  const text = (p.text ?? 'Hello, world. Ship it.').trim().slice(0, 28) || 'Hello';
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const W = 480, H = 270, MAXW = 340;

  // The renderer cannot measure text, so estimate each letter's width (in em) for Inter Bold: narrow, wide and average letters.
  const em = (ch: string) => ('ijl.,:;!|\' '.includes(ch) ? 0.3 : 'frt()'.includes(ch) ? 0.4 : 'mwMW'.includes(ch) ? 0.9 : ch >= 'A' && ch <= 'Z' ? 0.68 : 0.55);
  const chars = Array.from(text);
  const total = chars.reduce((a, ch) => a + em(ch), 0);
  const size = Math.min(38, Math.floor(MAXW / total));
  // Width of the revealed part = sum of letter widths, each switching on in turn while t runs 0..0.55 (steps, so it jumps letter by letter).
  const n = chars.length;
  const steps = chars.map((ch, i) => (em(ch) * size).toFixed(1) + '*min(1,max(0,(t*' + (n / 0.55).toFixed(2) + '-' + i + ')*50))').join('+');
  const blink = 'round(abs(sin(t*pi*7)))';

  const html =
    '<div class="s"><div class="bar"><div class="d" style="background:#ff5f57"></div><div class="d" style="background:#febc2e"></div><div class="d" style="background:#28c840"></div></div>' +
    '<div class="line"><div class="pr">&gt;</div><div class="clip" style="width:{{ ' + steps + ' }}px"><div class="txt">' + esc(text) + '</div></div><div class="cur" style="opacity:{{ ' + blink + ' }}"></div></div></div>';
  const css =
    '.s{width:100%;height:100%;background:#0f1419;display:flex;flex-direction:column}' +
    '.bar{display:flex;flex-direction:row;gap:8px;padding:14px 16px;background:#1b222c}.d{width:12px;height:12px;border-radius:6px}' +
    '.line{display:flex;flex-direction:row;align-items:center;padding:0 40px;height:200px}' +
    '.pr{font-size:' + size + 'px;font-weight:700;color:' + color + ';margin-right:14px}' +
    '.clip{overflow:hidden;height:' + Math.round(size * 1.3) + 'px;display:flex;align-items:center}' +
    '.txt{font-size:' + size + 'px;font-weight:700;color:#e6edf3;white-space:nowrap}' +
    '.cur{width:' + Math.max(8, Math.round(size * 0.3)) + 'px;height:' + Math.round(size * 1.1) + 'px;margin-left:4px;background:' + color + '}';
  const fps = 15, secs = 2;
  return ctx.render({ html, css, width: W, height: H, format: ctx.format === 'mp4' ? 'mp4' : 'gif', fps, duration: secs, frameCount: fps * secs });
}
`;

const EQUALIZER = String.raw`// Equalizer: twelve bars dancing to an imaginary beat. Each bar has its own speed (1x, 2x or 3x per loop) so it repeats seamlessly.
//   GET /w/hcf/equalizer.gif (or .mp4) ?from=f97316&to=ec4899
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const hex = (v: string | undefined, d: string) => (/^[0-9a-f]{6}$/i.test(v ?? '') ? v! : d);
  const a = hex(p.from, 'f97316'), b = hex(p.to, 'ec4899');
  const W = 480, H = 270, N = 12, BW = 24, GAP = 12;
  const mix = (i: number) => {
    const f = i / (N - 1);
    return '#' + [0, 2, 4].map((o) => Math.round(parseInt(a.slice(o, o + 2), 16) * (1 - f) + parseInt(b.slice(o, o + 2), 16) * f).toString(16).padStart(2, '0')).join('');
  };
  // height = 40 + 150 * (0.5 + 0.5 * sin(2*pi*(speed*t + phase))): a whole number of sine cycles per loop, so t=1 looks like t=0.
  let bars = '';
  for (let i = 0; i < N; i++) {
    const speed = 1 + (i * 5) % 3, phase = ((i * 0.37) % 1).toFixed(2);
    bars += '<div class="bar" style="background:' + mix(i) + ';height:{{ 40+75+75*sin(2*pi*(' + speed + '*t+' + phase + ')) }}px"></div>';
  }
  const html = '<div class="s"><div class="row">' + bars + '</div></div>';
  const css =
    '.s{width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:linear-gradient(180deg,#171226,#0b0813)}' +
    '.row{display:flex;flex-direction:row;align-items:flex-end;gap:' + GAP + 'px;height:' + 200 + 'px;width:' + (N * BW + (N - 1) * GAP) + 'px}' +
    '.bar{width:' + BW + 'px;border-radius:12px}';
  const fps = 15, secs = 2;
  return ctx.render({ html, css, width: W, height: H, format: ctx.format === 'mp4' ? 'mp4' : 'gif', fps, duration: secs, frameCount: fps * secs });
}
`;

const ORBIT = String.raw`// Orbit: a planet circles a glowing sun and a moon circles the planet. Each turns a whole number of times per loop.
//   GET /w/hcf/orbit.gif (or .mp4) ?sun=fbbf24&planet=38bdf8
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const hex = (v: string | undefined, d: string) => (/^[0-9a-f]{6}$/i.test(v ?? '') ? '#' + v : d);
  const sun = hex(p.sun, '#fbbf24'), planet = hex(p.planet, '#38bdf8');
  const S = 400, R = 160, PR = 22, MR = 44, MD = 8; // orbit box radius, planet radius, moon orbit radius, moon radius

  // Trick: a square the size of the orbit, rotated around its centre, carries the planet on its top edge.
  // The moon does the same inside a smaller square that sits on the planet (it is a child of the big square, so it travels with it).
  const stars = [[40, 50], [340, 40], [70, 330], [350, 320], [200, 20], [24, 190], [376, 200], [300, 372], [120, 372], [250, 70]]
    .map(([x, y], i) => '<div class="star" style="left:' + x + 'px;top:' + y + 'px;width:' + (3 + (i % 2)) + 'px;height:' + (3 + (i % 2)) + 'px"></div>').join('');
  const html =
    '<div class="s">' + stars +
      '<div class="path"></div><div class="glow"></div><div class="sun"></div>' +
      '<div class="arm" style="transform:rotate({{ t*360 }}deg)">' +
        '<div class="planet"></div>' +
        '<div class="mwrap" style="transform:rotate({{ t*1080 }}deg)"><div class="moon"></div></div>' +
      '</div>' +
    '</div>';
  const c = S / 2;
  const css =
    '.s{position:relative;width:100%;height:100%;overflow:hidden;background:radial-gradient(circle,#161b3d,#070a1c)}' +
    '.star{position:absolute;border-radius:2px;background:#cfd8ff;opacity:.7}' +
    '.path{position:absolute;left:' + (c - R + PR) + 'px;top:' + (c - R + PR) + 'px;width:' + 2 * (R - PR) + 'px;height:' + 2 * (R - PR) + 'px;border-radius:999px;border:2px dashed #39407a}' +
    '.glow{position:absolute;left:' + (c - 70) + 'px;top:' + (c - 70) + 'px;width:140px;height:140px;border-radius:70px;background:radial-gradient(circle,' + sun + ' 0%,rgba(0,0,0,0) 70%);opacity:.55}' +
    '.sun{position:absolute;left:' + (c - 34) + 'px;top:' + (c - 34) + 'px;width:68px;height:68px;border-radius:34px;background:' + sun + '}' +
    '.arm{position:absolute;left:' + (c - R) + 'px;top:' + (c - R) + 'px;width:' + 2 * R + 'px;height:' + 2 * R + 'px}' +
    '.planet{position:absolute;left:' + (R - PR) + 'px;top:0;width:' + 2 * PR + 'px;height:' + 2 * PR + 'px;border-radius:' + PR + 'px;background:' + planet + '}' +
    '.mwrap{position:absolute;left:' + (R - MR) + 'px;top:' + (PR - MR) + 'px;width:' + 2 * MR + 'px;height:' + 2 * MR + 'px}' +
    '.moon{position:absolute;left:' + (MR - MD) + 'px;top:0;width:' + 2 * MD + 'px;height:' + 2 * MD + 'px;border-radius:' + MD + 'px;background:#e5e7eb}';
  const fps = 15, secs = 2;
  return ctx.render({ html, css, width: S, height: S, format: ctx.format === 'mp4' ? 'mp4' : 'gif', fps, duration: secs, frameCount: fps * secs });
}
`;

const CONFETTI = String.raw`// Confetti: coloured squares tumble down behind a cheerful message. Every piece falls exactly once per loop.
//   GET /w/hcf/confetti.gif (or .mp4) ?text=Well+done!&sub=Level+complete
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const text = (p.text ?? 'Well done!').slice(0, 16);
  const sub = (p.sub ?? 'Level complete').slice(0, 28);
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const W = 480, H = 270, N = 26;
  const colors = ['#f43f5e', '#f59e0b', '#22c55e', '#38bdf8', '#a78bfa', '#fb7185'];

  // A tiny seeded random generator: the same pieces appear on every frame, only t changes.
  let seed = 7;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  let pieces = '';
  for (let i = 0; i < N; i++) {
    const x = Math.round(10 + rnd() * (W - 20)), off = rnd().toFixed(2), size = 8 + Math.floor(rnd() * 8), spin = 1 + Math.floor(rnd() * 2), sway = 6 + Math.round(rnd() * 10);
    const ph = '((t+' + off + ')%1)';
    pieces += '<div class="c" style="width:' + size + 'px;height:' + Math.round(size * 1.5) + 'px;background:' + colors[i % colors.length] +
      ';left:{{ ' + x + '+' + sway + '*sin(2*pi*' + ph + ') }}px;top:{{ -24+' + ph + '*' + (H + 48) + ' }}px;transform:rotate({{ ' + spin * 360 + '*' + ph + ' }}deg)"></div>';
  }
  const html = '<div class="s">' + pieces + '<div class="msg"><div class="h">' + esc(text) + '</div><div class="u">' + esc(sub) + '</div></div></div>';
  const css =
    '.s{position:relative;width:100%;height:100%;overflow:hidden;background:#1e1b4b}' +
    '.msg{position:absolute;left:0;top:0;width:' + W + 'px;height:' + H + 'px;display:flex;flex-direction:column;align-items:center;justify-content:center}' +
    '.h{font-size:60px;font-weight:800;color:#ffffff;letter-spacing:-2px}.u{margin-top:6px;font-size:22px;font-weight:700;color:#c4b5fd;letter-spacing:4px;text-transform:uppercase}' +
    '.c{position:absolute;border-radius:2px}';
  const fps = 12, secs = 2;
  return ctx.render({ html, css, width: W, height: H, format: ctx.format === 'mp4' ? 'mp4' : 'gif', fps, duration: secs, frameCount: fps * secs });
}
`;

export const ANIMATED_WORKERS: ExampleWorker[] = [
  {
    name: 'pulse-rings', title: 'Pulse rings', category: 'animated', tags: ['animation', 'gif', 'loader'],
    description: 'Three rings expand and fade around a glowing dot: a seamless 2-second loop as GIF or MP4. Pick the colour and label.',
    source: PULSE_RINGS, params: { color: '38bdf8', label: 'Listening' },
  },
  {
    name: 'loader-dots', title: 'Loader dots', category: 'animated', tags: ['animation', 'loader', 'gif'],
    description: 'Three dots bounce in turn over little shadows: a friendly 2-second loading loop as GIF or MP4. Pick the dot colour and the label.',
    source: LOADER_DOTS, params: { color: 'ec4899', label: 'Loading' },
  },
  {
    name: 'gradient-sweep', title: 'Gradient sweep', category: 'animated', tags: ['animation', 'skeleton', 'loader'],
    description: 'A skeleton loading card with a soft highlight sliding across it, like a shimmering placeholder. Seamless GIF or MP4 loop; choose the base and shine colours.',
    source: GRADIENT_SWEEP, params: { base: 'dbe2ef', shine: 'ffffff' },
  },
  {
    name: 'countdown-321', title: 'Countdown 3-2-1', category: 'animated', tags: ['animation', 'countdown', 'gif'],
    description: 'Big numbers 3, 2, 1 pop in and fade out with a pulsing ring, then the loop restarts. Edit the label and the accent colour.',
    source: COUNTDOWN, params: { label: 'Get ready', color: 'a78bfa' },
  },
  {
    name: 'typewriter', title: 'Typewriter terminal', category: 'animated', tags: ['animation', 'typing', 'terminal'],
    description: 'Your line of text typed out letter by letter in a dark terminal window with a blinking cursor. Set ?text and the accent colour. Plays once per loop.',
    source: TYPEWRITER, params: { text: 'Hello, world. Ship it.', color: '34d399' }, noLoopCheck: true,
  },
  {
    name: 'equalizer', title: 'Equalizer bars', category: 'animated', tags: ['animation', 'audio', 'music'],
    description: 'Twelve bars bounce like a music equalizer, fading from one colour to another. A seamless GIF or MP4 loop with a dark stage.',
    source: EQUALIZER, params: { from: 'f97316', to: 'ec4899' },
  },
  {
    name: 'orbit', title: 'Orbit', category: 'animated', tags: ['animation', 'space', 'orbit'],
    description: 'A planet circles a glowing sun while its moon circles the planet, drawn with rotated divs. Pick the sun and planet colours.',
    source: ORBIT, params: { sun: 'fbbf24', planet: '38bdf8' },
  },
  {
    name: 'confetti', title: 'Confetti burst', category: 'animated', tags: ['animation', 'celebrate', 'confetti'],
    description: 'Coloured confetti tumbles and spins behind a cheerful message. Edit the headline and the small line under it. Seamless loop.',
    source: CONFETTI, params: { text: 'Well done!', sub: 'Level complete' },
  },
];
