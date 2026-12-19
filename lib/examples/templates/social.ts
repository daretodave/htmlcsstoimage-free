import type { ExampleTemplate } from '../types.js';

export const SOCIAL_TEMPLATES: ExampleTemplate[] = [
  {
    slug: 'quote-bold', title: 'Quote: Bold', category: 'social', width: 1080, height: 1080, format: 'png',
    description: 'Loud square quote card on a saturated background with an oversized quotation mark and a clear attribution line.',
    css: `.q{box-sizing:border-box;position:relative;width:100%;height:100%;overflow:hidden;background:{{bg|#ffd23f}};display:flex;flex-direction:column;justify-content:space-between;padding:100px}
.mk{font-size:380px;font-weight:800;line-height:.7;color:{{ink|#1a1a1a}};height:200px}
blockquote{margin:0;font-size:84px;line-height:1.08;font-weight:800;letter-spacing:-3px;color:{{ink|#1a1a1a}}}
.who{display:flex;flex-direction:row;align-items:center;gap:22px}
.bar{width:70px;height:10px;background:{{ink|#1a1a1a}};border-radius:5px}
.nm{font-size:36px;font-weight:700;color:{{ink|#1a1a1a}}}`,
    html: `<div class="q"><div class="mk">&#8220;</div><blockquote>{{quote|Done is better than perfect, and shipped beats both.}}</blockquote><div class="who"><div class="bar"></div><div class="nm">{{author|Maren Holt}}, {{role|Product designer}}</div></div></div>`,
  },
  {
    slug: 'quote-split', title: 'Quote: Split portrait', category: 'social', width: 1080, height: 1350, format: 'png',
    description: 'Tall quote card: a colored header block with an initials monogram above a light panel holding the quote and name.',
    css: `.q{box-sizing:border-box;width:100%;height:100%;display:flex;flex-direction:column;background:#f6f1ea}
.top{height:480px;background:linear-gradient(135deg,{{c1|#0f766e}},{{c2|#115e59}});display:flex;flex-direction:column;align-items:center;justify-content:center}
.mono{width:240px;height:240px;border-radius:120px;background:#fef3c7;color:#115e59;font-size:100px;font-weight:800;display:flex;align-items:center;justify-content:center}
.bot{display:flex;flex-direction:column;justify-content:space-between;flex:1;padding:80px 90px}
blockquote{margin:0;font-size:66px;line-height:1.16;font-weight:700;letter-spacing:-2px;color:#1c1917}
.nm{font-size:40px;font-weight:800;color:#115e59}
.rl{font-size:30px;color:#78716c;margin-top:6px}`,
    html: `<div class="q"><div class="top"><div class="mono">{{initials|LP}}</div></div><div class="bot"><blockquote>{{quote|Good teams do not avoid hard conversations. They make them feel safe.}}</blockquote><div><div class="nm">{{author|Lena Park}}</div><div class="rl">{{role|Engineering manager}}</div></div></div></div>`,
  },
  {
    slug: 'announcement-square', title: 'Announcement: Square', category: 'social', width: 1080, height: 1080, format: 'png',
    description: 'Square announcement post with a tilted label, a big headline, supporting line and a call-to-action button.',
    css: `.a{box-sizing:border-box;position:relative;width:100%;height:100%;overflow:hidden;background:{{bg|#111827}};display:flex;flex-direction:column;justify-content:center;padding:100px}
.c1{position:absolute;right:-200px;top:-200px;width:640px;height:640px;border-radius:320px;background:{{accent|#f97316}};opacity:.9}
.c2{position:absolute;right:-150px;bottom:-190px;width:460px;height:460px;border-radius:230px;border:60px solid {{accent2|#6366f1}};opacity:.8}
.lb{position:relative;align-self:flex-start;background:{{accent|#f97316}};color:#111827;font-size:34px;font-weight:800;letter-spacing:4px;padding:12px 30px;border-radius:12px;transform:rotate(-4deg)}
h1{position:relative;margin:50px 0 0;font-size:128px;line-height:1;letter-spacing:-5px;color:#fff}
.sub{position:relative;margin-top:32px;font-size:44px;line-height:1.3;color:#d1d5db;max-width:800px}
.btn{position:relative;align-self:flex-start;margin-top:60px;background:#fff;color:#111827;font-size:38px;font-weight:700;padding:22px 50px;border-radius:50px}`,
    html: `<div class="a"><div class="c1"></div><div class="c2"></div><div class="lb">{{label|BIG NEWS}}</div><h1>{{title|We are going global}}</h1><div class="sub">{{subtitle|New regions open next week, with faster pages for everyone.}}</div><div class="btn">{{cta|Read the details}}</div></div>`,
  },
  {
    slug: 'testimonial-card', title: 'Testimonial: Five stars', category: 'social', width: 1080, height: 1080, format: 'png',
    description: 'Customer testimonial with a row of five star diamonds, a generous quote and an initials avatar with name and company.',
    css: `.t{box-sizing:border-box;width:100%;height:100%;background:{{bg|#eef2ff}};display:flex;align-items:center;justify-content:center;padding:70px}
.card{display:flex;flex-direction:column;width:100%;background:#fff;border-radius:48px;padding:80px;box-shadow:0 30px 80px rgba(67,56,202,.18)}
.st{display:flex;flex-direction:row;gap:18px;margin-bottom:46px}
.s{width:44px;height:44px;background:{{accent|#f59e0b}};transform:rotate(45deg);border-radius:8px}
blockquote{margin:0;font-size:58px;line-height:1.22;font-weight:700;letter-spacing:-1.5px;color:#1e1b4b}
.who{display:flex;flex-direction:row;align-items:center;gap:26px;margin-top:60px}
.av{width:100px;height:100px;border-radius:50px;background:{{accent2|#4f46e5}};color:#fff;font-size:40px;font-weight:800;display:flex;align-items:center;justify-content:center}
.nm{font-size:36px;font-weight:800;color:#1e1b4b}
.co{font-size:28px;color:#6b7280;margin-top:4px}
.sc{margin-left:auto;font-size:34px;font-weight:800;color:{{accent|#f59e0b}}}`,
    html: `<div class="t"><div class="card"><div class="st"><div class="s"></div><div class="s"></div><div class="s"></div><div class="s"></div><div class="s"></div></div><blockquote>{{quote|We cut our weekly reporting from four hours to ten minutes. I cannot imagine going back.}}</blockquote><div class="who"><div class="av">{{initials|DM}}</div><div><div class="nm">{{name|Diego Marin}}</div><div class="co">{{company|Operations lead, Brightwell}}</div></div><div class="sc">{{score|5.0 / 5}}</div></div></div></div>`,
  },
  {
    slug: 'microblog-post', title: 'Microblog post', category: 'social', width: 1200, height: 675, format: 'png',
    description: 'A generic social post mockup: initials avatar, display name, handle, post text and reply, repost and like counters.',
    css: `.m{box-sizing:border-box;width:100%;height:100%;background:linear-gradient(135deg,{{c1|#dbeafe}},{{c2|#e9d5ff}});display:flex;align-items:center;justify-content:center;padding:60px}
.p{display:flex;flex-direction:column;width:100%;background:#fff;border-radius:36px;padding:56px 64px;box-shadow:0 24px 60px rgba(30,41,59,.16)}
.h{display:flex;flex-direction:row;align-items:center;gap:24px}
.av{width:96px;height:96px;border-radius:48px;background:{{accent|#7c3aed}};color:#fff;font-size:40px;font-weight:800;display:flex;align-items:center;justify-content:center}
.nm{font-size:38px;font-weight:800;color:#0f172a}
.hd{font-size:28px;color:#64748b;margin-top:2px}
.tx{margin-top:34px;font-size:50px;line-height:1.25;letter-spacing:-1px;color:#0f172a;font-weight:700}
.ct{display:flex;flex-direction:row;gap:46px;margin-top:40px;font-size:28px;color:#64748b;border-top:2px solid #e2e8f0;padding-top:28px}
.ct b{color:#0f172a}`,
    html: `<div class="m"><div class="p"><div class="h"><div class="av">{{initials|SO}}</div><div><div class="nm">{{name|Sofia Okafor}}</div><div class="hd">@{{handle|sofia_makes}}  ·  {{time|2h}}</div></div></div><div class="tx">{{text|Just shipped a tiny tool that turns a URL into a pretty preview image. Took one afternoon and zero servers.}}</div><div class="ct"><div><b>{{replies|48}}</b> replies</div><div><b>{{reposts|212}}</b> reposts</div><div><b>{{likes|1.9k}}</b> likes</div></div></div></div>`,
  },
  {
    slug: 'tip-of-the-day', title: 'Tip of the day', category: 'social', width: 1080, height: 1350, format: 'png',
    description: 'Portrait tip card with a huge tip number, a short headline, an explanation and a footer handle. Easy to batch.',
    css: `.t{box-sizing:border-box;position:relative;width:100%;height:100%;overflow:hidden;background:{{bg|#0b3d2e}};display:flex;flex-direction:column;justify-content:space-between;padding:100px 90px}
.lb{font-size:34px;font-weight:700;letter-spacing:8px;color:{{accent|#a3e635}}}
.num{font-size:380px;font-weight:800;letter-spacing:-18px;line-height:.9;color:{{accent|#a3e635}};opacity:.25;position:absolute;right:60px;top:40px}
h1{position:relative;margin:0;font-size:112px;line-height:1.02;letter-spacing:-4px;color:#fff}
p{position:relative;margin:36px 0 0;font-size:48px;line-height:1.35;color:#d1fae5}
.ft{display:flex;flex-direction:row;justify-content:space-between;align-items:center;font-size:32px;color:#86efac;border-top:3px solid #166534;padding-top:34px}`,
    html: `<div class="t"><div class="num">{{number|7}}</div><div class="lb">{{label|TIP OF THE DAY}}</div><div><h1>{{title|Name things for the reader}}</h1><p>{{body|A good name saves a comment. If you cannot name it clearly, the idea is probably still fuzzy.}}</p></div><div class="ft"><div>@{{handle|codecraft.daily}}</div><div>{{cta|Save for later}}</div></div></div>`,
  },
  {
    slug: 'stat-highlight', title: 'Stat highlight', category: 'social', width: 1080, height: 1080, format: 'png',
    description: 'One giant percentage with a plain-language sentence and a source line. Built for sharing a single striking number.',
    css: `.s{box-sizing:border-box;width:100%;height:100%;background:{{bg|#fff1f2}};display:flex;flex-direction:column;justify-content:space-between;padding:100px}
.lb{font-size:32px;font-weight:700;letter-spacing:6px;color:{{accent|#e11d48}}}
.big{font-size:340px;font-weight:800;letter-spacing:-16px;line-height:1;color:{{accent|#e11d48}}}
.tx{font-size:62px;line-height:1.15;font-weight:700;letter-spacing:-2px;color:#2a0a12;max-width:860px;margin-top:10px}
.src{font-size:28px;color:#9f5b69;border-top:3px solid #fecdd3;padding-top:28px}`,
    html: `<div class="s"><div class="lb">{{label|DID YOU KNOW?}}</div><div><div class="big">{{stat|73%}}</div><div class="tx">{{text|of readers decide in three seconds whether to keep reading.}}</div></div><div class="src">{{source|Source: Example Reader Survey, 2026}}</div></div>`,
  },
  {
    slug: 'before-after', title: 'Before and after', category: 'social', width: 1200, height: 675, format: 'png',
    description: 'Two-column comparison with a muted Before panel and a bright After panel, each with a headline and three short points.',
    css: `.ba{box-sizing:border-box;width:100%;height:100%;display:flex;flex-direction:row;background:#111}
.c{display:flex;flex-direction:column;flex:1;padding:64px 56px}
.b{background:#d6d3d1}
.a{background:linear-gradient(160deg,{{c1|#16a34a}},{{c2|#065f46}})}
.tg{font-size:28px;font-weight:700;letter-spacing:6px}
.b .tg{color:#57534e}.a .tg{color:#bbf7d0}
.hd{font-size:70px;font-weight:800;line-height:1.05;letter-spacing:-2.5px;margin:18px 0 34px}
.b .hd{color:#292524}.a .hd{color:#fff}
.it{font-size:34px;font-weight:700;margin-bottom:20px;padding-left:26px}
.b .it{color:#44403c;border-left:8px solid #a8a29e}
.a .it{color:#ecfdf5;border-left:8px solid #86efac}`,
    html: `<div class="ba"><div class="c b"><div class="tg">BEFORE</div><div class="hd">{{h1|Messy and slow}}</div><div class="it">{{b1|Twelve tabs open}}</div><div class="it">{{b2|Manual copy and paste}}</div><div class="it">{{b3|Hours every week}}</div></div><div class="c a"><div class="tg">AFTER</div><div class="hd">{{h2|Clear and quick}}</div><div class="it">{{a1|One shared dashboard}}</div><div class="it">{{a2|Everything automated}}</div><div class="it">{{a3|Done in minutes}}</div></div></div>`,
  },
];
