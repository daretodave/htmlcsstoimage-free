import type { ExampleTemplate } from '../types.js';

// December 2027 starts on a Wednesday: three empty cells, then 1..31 (five rows of seven).
const calCells = Array.from({ length: 35 }, (_, i) => i - 2);
const calRows = Array.from({ length: 5 }, (_, r) => `<div class="wk">${calCells.slice(r * 7, r * 7 + 7).map((d) => (d < 1 || d > 31 ? '<div class="dy"></div>' : d === 14 ? `<div class="dy"><div class="hi">${d}</div></div>` : `<div class="dy"><div class="nu${(d + 2) % 7 === 0 || (d + 2) % 7 === 6 ? ' we' : ''}">${d}</div></div>`)).join('')}</div>`).join('');
// A checkmark drawn from two rotated bars (the check glyph is not reliably drawn everywhere).
const tick = '<div class="s1"></div><div class="s2"></div>';
const todo = (done: boolean, v: string, text: string) => `<div class="it ${done ? 'dn' : ''}"><div class="bx${done ? ' on' : ''}">${done ? tick : ''}</div><div class="tx">{{${v}|${text}}}</div></div>`;

export const MISC_TEMPLATES: ExampleTemplate[] = [
  {
    slug: 'calendar-page', title: 'Misc: Calendar page', category: 'misc', width: 900, height: 1000, format: 'png',
    description: 'A wall-calendar page for a 31-day month starting on a Wednesday (December 2027 by default) with one highlighted date and a note line. Edit month, year and note.',
    css: `.cal{box-sizing:border-box;width:100%;height:100%;overflow:hidden;background:#fbf7ef;display:flex;flex-direction:column}
.top{height:232px;background:linear-gradient(135deg,{{accent|#e4572e}},{{accent2|#f2a65a}});padding:0 64px;display:flex;flex-direction:column;justify-content:center}
.yr{font-size:30px;font-weight:700;color:#ffe9d6;letter-spacing:8px}
.mo{font-size:104px;font-weight:700;color:#fff;letter-spacing:-3px;line-height:1.05}
.body{flex:1;padding:36px 56px 30px;display:flex;flex-direction:column}
.hd,.wk{display:flex;flex-direction:row}
.hd{margin-bottom:8px}
.h{flex:1;text-align:center;font-size:24px;font-weight:700;color:#a0958a;letter-spacing:2px}
.wk{height:98px}
.dy{flex:1;display:flex;flex-direction:row;align-items:center;justify-content:center}
.nu{font-size:38px;font-weight:700;color:#3a2f2a}.we{color:#c2b6aa}
.hi{width:84px;height:84px;border-radius:42px;background:{{accent|#e4572e}};color:#fff;font-size:40px;font-weight:700;display:flex;flex-direction:row;align-items:center;justify-content:center}
.note{display:flex;flex-direction:row;align-items:center;gap:16px;font-size:28px;color:#6b5f56;padding-top:10px;border-top:3px solid #eadfce}
.nd{width:18px;height:18px;border-radius:9px;background:{{accent|#e4572e}}}`,
    html: `<div class="cal"><div class="top"><div class="yr">{{year|2027}}</div><div class="mo">{{month|December}}</div></div><div class="body"><div class="hd"><div class="h">SUN</div><div class="h">MON</div><div class="h">TUE</div><div class="h">WED</div><div class="h">THU</div><div class="h">FRI</div><div class="h">SAT</div></div>${calRows}<div class="note"><div class="nd"></div><div>{{note|14th: launch day, cake at four}}</div></div></div></div>`,
  },
  {
    slug: 'checklist-card', title: 'Misc: Checklist card', category: 'misc', width: 1000, height: 1000, format: 'png',
    description: 'A square to-do card with six rows, drawn checkboxes (three done), crossed-out finished items and a progress chip. Edit the title and each task.',
    css: `.ck{box-sizing:border-box;width:100%;height:100%;overflow:hidden;background:#e8f1ef;padding:60px;display:flex;flex-direction:column;justify-content:center}
.card{background:#fff;border-radius:36px;padding:48px 54px;box-shadow:0 20px 50px rgba(20,70,60,.18);display:flex;flex-direction:column}
.hd{display:flex;flex-direction:row;justify-content:space-between;align-items:center;margin-bottom:22px}
.ti{font-size:54px;font-weight:700;color:#0f2e2a;letter-spacing:-1.5px}
.chip{font-size:24px;font-weight:700;color:#fff;background:{{accent|#0d9488}};padding:8px 22px;border-radius:24px}
.it{display:flex;flex-direction:row;align-items:center;gap:26px;height:104px;border-top:3px solid #edf3f1}
.bx{position:relative;box-sizing:border-box;width:50px;height:50px;border-radius:14px;border:4px solid #a9bfba;background:#fff}
.bx.on{background:{{accent|#0d9488}};border:4px solid {{accent|#0d9488}}}
.s1{position:absolute;left:7px;top:24px;width:14px;height:6px;border-radius:3px;background:#fff;transform:rotate(45deg)}
.s2{position:absolute;left:13px;top:19px;width:26px;height:6px;border-radius:3px;background:#fff;transform:rotate(-50deg)}
.tx{font-size:36px;font-weight:700;color:#1b3a35}
.dn .tx{color:#9db3ae;font-weight:400}`,
    html: `<div class="ck"><div class="card"><div class="hd"><div class="ti">{{title|Launch day}}</div><div class="chip">{{progress|3 of 6 done}}</div></div>${todo(true, 'a', 'Final QA pass')}${todo(true, 'b', 'Write release notes')}${todo(true, 'c', 'Update the docs')}${todo(false, 'd', 'Schedule the announcement')}${todo(false, 'e', 'Brief the support team')}${todo(false, 'f', 'Order celebration snacks')}</div></div>`,
  },
  {
    slug: 'polaroid-frame', title: 'Misc: Polaroid frame', category: 'misc', width: 1000, height: 1200, format: 'png',
    description: 'An instant-photo frame, slightly tilted on a warm table: a sunset gradient scene made of divs, a thick white border and a caption with a date line.',
    css: `.pg{box-sizing:border-box;position:relative;width:100%;height:100%;overflow:hidden;background:linear-gradient(160deg,#d9c9b0,#c4b093)}
.pol{position:absolute;left:100px;top:110px;width:800px;height:980px;background:#fdfcf9;border-radius:10px;box-shadow:0 30px 60px rgba(60,40,10,.35);transform:rotate(-3deg);padding:48px 48px 0;box-sizing:border-box;display:flex;flex-direction:column}
.ph{position:relative;width:704px;height:704px;overflow:hidden;background:linear-gradient(180deg,{{sky1|#3b2a78}} 0%,{{sky2|#e0568a}} 55%,{{sky3|#ffb55a}} 100%)}
.sun{position:absolute;left:252px;top:360px;width:200px;height:200px;border-radius:100px;background:#fff1b8;box-shadow:0 0 90px #ffd27a}
.h1{position:absolute;left:-120px;top:520px;width:600px;height:400px;border-radius:300px;background:#2b1d52}
.h2{position:absolute;left:260px;top:560px;width:640px;height:400px;border-radius:320px;background:#1d1340}
.cap{margin-top:40px;font-size:56px;font-weight:700;color:#2d2a26;letter-spacing:-1px;text-align:center}
.dt{margin-top:8px;font-size:30px;color:#8d857a;text-align:center;letter-spacing:4px}`,
    html: `<div class="pg"><div class="pol"><div class="ph"><div class="sun"></div><div class="h1"></div><div class="h2"></div></div><div class="cap">{{caption|Summer at the lake}}</div><div class="dt">{{date|AUGUST 2027}}</div></div></div>`,
  },
  {
    slug: 'book-cover', title: 'Misc: Book cover', category: 'misc', width: 900, height: 1350, format: 'png',
    description: 'A modern novel cover with a big title, an author line and a geometric sunrise motif built from circles and bands. Edit the title, tagline, author and colours.',
    css: `.bk{box-sizing:border-box;position:relative;width:100%;height:100%;overflow:hidden;background:{{bg|#12332e}}}
.c1{position:absolute;left:100px;top:420px;width:700px;height:700px;border-radius:350px;background:{{accent|#f4b860}}}
.c2{position:absolute;left:190px;top:510px;width:520px;height:520px;border-radius:260px;background:{{bg|#12332e}}}
.c3{position:absolute;left:280px;top:600px;width:340px;height:340px;border-radius:170px;background:{{accent2|#e76f51}}}
.c4{position:absolute;left:370px;top:690px;width:160px;height:160px;border-radius:80px;background:#fff4dc}
.bar1{position:absolute;left:0;top:1000px;width:900px;height:34px;background:{{bg|#12332e}}}
.bar2{position:absolute;left:0;top:1060px;width:900px;height:20px;background:{{bg|#12332e}}}
.bar3{position:absolute;left:0;top:1110px;width:900px;height:10px;background:{{bg|#12332e}}}
.top{position:absolute;left:70px;top:70px;width:760px;display:flex;flex-direction:column}
.tg{font-size:26px;font-weight:700;color:{{accent|#f4b860}};letter-spacing:6px}
.ti{margin-top:26px;font-size:112px;font-weight:700;color:#fff4dc;line-height:1;letter-spacing:-4px}
.au{position:absolute;left:70px;top:1220px;font-size:38px;font-weight:700;color:#fff4dc;letter-spacing:10px}
.ed{position:absolute;right:70px;top:1228px;font-size:22px;color:{{accent|#f4b860}};letter-spacing:4px}`,
    html: `<div class="bk"><div class="c1"></div><div class="c2"></div><div class="c3"></div><div class="c4"></div><div class="bar1"></div><div class="bar2"></div><div class="bar3"></div><div class="top"><div class="tg">{{tagline|A NOVEL}}</div><div class="ti">{{title|The Quiet Orchard}}</div></div><div class="au">{{author|INES CALLOWAY}}</div><div class="ed">{{edition|FIRST EDITION}}</div></div>`,
  },
];
