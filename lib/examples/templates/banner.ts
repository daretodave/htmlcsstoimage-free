import type { ExampleTemplate } from '../types.js';

export const BANNER_TEMPLATES: ExampleTemplate[] = [
  {
    slug: 'social-header-wide', title: 'Banner: Wide social header', category: 'banner', width: 1500, height: 500, format: 'png',
    description: 'Wide profile header with a bold name, a one-line pitch and a row of topic chips on a deep gradient with soft glow circles. Keep key text left of center.',
    css: `.b{box-sizing:border-box;position:relative;width:100%;height:100%;overflow:hidden;background:linear-gradient(120deg,{{c1|#0f172a}},{{c2|#1e3a8a}});display:flex;flex-direction:column;justify-content:center;padding:0 90px 0 380px}
.g1{position:absolute;right:-100px;top:-180px;width:640px;height:640px;border-radius:320px;background:radial-gradient(circle,{{accent|#38bdf8}} 0%,rgba(0,0,0,0) 68%);opacity:.55}
.g2{position:absolute;left:-120px;bottom:-260px;width:620px;height:620px;border-radius:310px;background:radial-gradient(circle,#a78bfa 0%,rgba(0,0,0,0) 68%);opacity:.5}
.nm{position:relative;font-size:88px;font-weight:700;letter-spacing:-3px;color:#ffffff;line-height:1}
.pt{position:relative;font-size:34px;color:#bfd0f5;margin-top:16px;max-width:900px}
.ch{position:relative;display:flex;flex-direction:row;gap:14px;margin-top:34px}
.c{padding:8px 22px;border-radius:24px;border:3px solid {{accent|#38bdf8}};color:{{accent|#38bdf8}};font-size:24px;font-weight:700}`,
    html: `<div class="b"><div class="g1"></div><div class="g2"></div><div class="nm">{{name|Nora Castellane}}</div><div class="pt">{{pitch|Designing calm, useful software for small teams.}}</div>
<div class="ch"><div class="c">{{t1|Product design}}</div><div class="c">{{t2|Open source}}</div><div class="c">{{t3|Writing}}</div></div></div>`,
  },
  {
    slug: 'linkedin-style-header', title: 'Banner: Professional header', category: 'banner', width: 1584, height: 396, format: 'png',
    description: 'Light, corporate-friendly cover with a headline, a supporting line and three proof points, split by a thin accent rule. Text stays clear of the avatar zone.',
    css: `.b{box-sizing:border-box;position:relative;width:100%;height:100%;overflow:hidden;background:#f8fafc;display:flex;flex-direction:row;align-items:center;padding:0 80px 0 440px}
.st{position:absolute;left:0;top:0;width:18px;height:396px;background:{{accent|#2563eb}}}
.sh1{position:absolute;right:-60px;top:-110px;width:420px;height:420px;border-radius:210px;background:{{accent|#2563eb}};opacity:.1}
.sh2{position:absolute;right:160px;bottom:-190px;width:340px;height:340px;border-radius:170px;background:{{accent|#2563eb}};opacity:.08}
.l{position:relative;display:flex;flex-direction:column;width:560px}
.h{font-size:54px;font-weight:700;letter-spacing:-1.5px;color:#0f172a;line-height:1.08}
.s{font-size:26px;color:#475569;margin-top:14px;line-height:1.4}
.rule{position:relative;width:3px;height:200px;background:#cbd5e1;margin:0 50px}
.p{position:relative;display:flex;flex-direction:column;gap:20px}
.pi{display:flex;flex-direction:row;align-items:center;gap:14px}
.n{font-size:44px;font-weight:700;color:{{accent|#2563eb}};width:150px}
.pl{font-size:24px;color:#334155;width:300px}`,
    html: `<div class="b"><div class="st"></div><div class="sh1"></div><div class="sh2"></div><div class="l"><div class="h">{{headline|Helping teams ship reliable software, sooner}}</div><div class="s">{{sub|Engineering coach and consultant for growing companies}}</div></div>
<div class="rule"></div><div class="p"><div class="pi"><div class="n">{{n1|12 yrs}}</div><div class="pl">{{l1|in platform engineering}}</div></div><div class="pi"><div class="n">{{n2|80+}}</div><div class="pl">{{l2|teams coached}}</div></div><div class="pi"><div class="n">{{n3|4.9}}</div><div class="pl">{{l3|average workshop rating}}</div></div></div></div>`,
  },
  {
    slug: 'newsletter-masthead', title: 'Banner: Newsletter masthead', category: 'banner', width: 1200, height: 300, format: 'png',
    description: 'Warm editorial masthead for an email newsletter: big title, tagline, issue number and date, framed by thin top and bottom rules.',
    css: `.b{box-sizing:border-box;width:100%;height:100%;background:{{bg|#fff7ed}};padding:26px 70px;display:flex;flex-direction:column;justify-content:space-between;color:#431407}
.r{height:4px;background:{{accent|#ea580c}}}
.r2{height:2px;background:{{accent|#ea580c}}}
.row{display:flex;flex-direction:row;justify-content:space-between;align-items:center}
.t{font-size:92px;font-weight:700;letter-spacing:-4px;line-height:1}
.tg{font-size:24px;color:#9a3412;margin-top:8px}
.is{display:flex;flex-direction:column;align-items:flex-end}
.in{font-size:56px;font-weight:700;color:{{accent|#ea580c}};letter-spacing:-2px}
.d{font-size:20px;font-weight:700;letter-spacing:3px;color:#9a3412;text-transform:uppercase;margin-top:2px}`,
    html: `<div class="b"><div><div class="r"></div><div class="r2" style="margin-top:5px"></div></div><div class="row"><div><div class="t">{{title|The Weekly Sprout}}</div><div class="tg">{{tagline|Small ideas for a greener kitchen garden}}</div></div><div class="is"><div class="in">No. {{issue|42}}</div><div class="d">{{date|Dec 19, 2026}}</div></div></div><div><div class="r2"></div><div class="r2" style="margin-top:5px"></div></div></div>`,
  },
  {
    slug: 'promo-strip', title: 'Banner: Announcement strip', category: 'banner', width: 1200, height: 200, format: 'png',
    description: 'Thin announcement bar: a small NEW badge, one bold sentence and a call-to-action chip on a vivid gradient. Great for site tops and email heads.',
    css: `.b{box-sizing:border-box;width:100%;height:100%;background:linear-gradient(90deg,{{c1|#4f46e5}},{{c2|#9333ea}});display:flex;flex-direction:row;align-items:center;justify-content:space-between;padding:0 56px}
.l{display:flex;flex-direction:row;align-items:center;gap:26px}
.nw{padding:8px 18px;border-radius:8px;background:#fde047;color:#422006;font-size:22px;font-weight:700;letter-spacing:3px}
.tx{display:flex;flex-direction:column}
.h{font-size:36px;font-weight:700;color:#ffffff;letter-spacing:-1px}
.s{font-size:22px;color:#e0e7ff;margin-top:4px}
.cta{padding:18px 36px;border-radius:40px;background:#ffffff;color:{{c1|#4f46e5}};font-size:26px;font-weight:700}`,
    html: `<div class="b"><div class="l"><div class="nw">{{badge|NEW}}</div><div class="tx"><div class="h">{{headline|Dark mode is here for every team}}</div><div class="s">{{sub|Turn it on in Settings - it takes ten seconds.}}</div></div></div><div class="cta">{{cta|Try it now}} →</div></div>`,
  },
  {
    slug: 'webinar-banner', title: 'Banner: Webinar announcement', category: 'banner', width: 1200, height: 628, format: 'png',
    description: 'Webinar promo with a live-session label, a big topic title, date and time chips and a speaker initials circle with name and role.',
    css: `.b{box-sizing:border-box;position:relative;width:100%;height:100%;overflow:hidden;background:#0b1220;padding:64px 72px;display:flex;flex-direction:column;justify-content:space-between}
.gl{position:absolute;right:-160px;top:-200px;width:700px;height:700px;border-radius:350px;background:radial-gradient(circle,{{accent|#14b8a6}} 0%,rgba(0,0,0,0) 66%);opacity:.5}
.lv{position:relative;display:flex;flex-direction:row;align-items:center;gap:12px;font-size:24px;font-weight:700;letter-spacing:5px;color:{{accent|#14b8a6}};text-transform:uppercase}
.dot{width:16px;height:16px;border-radius:8px;background:{{accent|#14b8a6}}}
.h{position:relative;font-size:78px;font-weight:700;line-height:1.03;letter-spacing:-3px;color:#ffffff;max-width:900px}
.row{position:relative;display:flex;flex-direction:row;justify-content:space-between;align-items:center}
.chips{display:flex;flex-direction:row;gap:14px}
.c{padding:12px 26px;border-radius:12px;background:#16213a;border:2px solid #2b3b5e;color:#e2e8f0;font-size:28px;font-weight:700}
.sp{display:flex;flex-direction:row;align-items:center;gap:18px}
.av{width:76px;height:76px;border-radius:38px;background:{{accent|#14b8a6}};color:#06241f;font-size:32px;font-weight:700;display:flex;align-items:center;justify-content:center}
.sn{font-size:26px;font-weight:700;color:#ffffff}.sr{font-size:20px;color:#8ba0c5;margin-top:2px}`,
    html: `<div class="b"><div class="gl"></div><div class="lv"><div class="dot"></div><div>{{label|Free live webinar}}</div></div><div class="h">{{title|Designing dashboards people actually read}}</div>
<div class="row"><div class="chips"><div class="c">{{date|Thu, Jan 21}}</div><div class="c">{{time|16:00 UTC}}</div><div class="c">{{len|45 min}}</div></div><div class="sp"><div class="av">{{initials|MR}}</div><div><div class="sn">{{speaker|Mina Rao}}</div><div class="sr">{{role|Data design lead}}</div></div></div></div></div>`,
  },
  {
    slug: 'sale-banner', title: 'Banner: Spring sale', category: 'banner', width: 1200, height: 628, format: 'png',
    description: 'Bold retail promo: a huge percent-off number, a season headline, end date and a shop-now button on a fresh green and yellow palette.',
    css: `.b{box-sizing:border-box;position:relative;width:100%;height:100%;overflow:hidden;background:{{bg|#14532d}};padding:60px 76px;display:flex;flex-direction:column;justify-content:center}
.s1{position:absolute;right:-140px;top:-140px;width:620px;height:620px;border-radius:310px;background:{{accent|#facc15}}}
.s2{position:absolute;right:120px;bottom:-200px;width:380px;height:380px;border-radius:190px;background:#22c55e;opacity:.55}
.pc{position:absolute;right:70px;top:130px;width:380px;display:flex;flex-direction:column;align-items:center;transform:rotate(-6deg)}
.pn{font-size:168px;font-weight:700;letter-spacing:-8px;line-height:1;color:#14532d}
.po{font-size:40px;font-weight:700;letter-spacing:8px;color:#14532d;margin-top:-6px}
.k{position:relative;font-size:26px;font-weight:700;letter-spacing:8px;color:{{accent|#facc15}};text-transform:uppercase}
.h{position:relative;font-size:112px;font-weight:700;line-height:.98;letter-spacing:-4px;color:#ffffff;margin-top:14px;max-width:640px}
.d{position:relative;font-size:30px;color:#bbf7d0;margin-top:22px}
.btn{position:relative;align-self:flex-start;margin-top:34px;padding:18px 44px;border-radius:40px;background:{{accent|#facc15}};color:#14532d;font-size:30px;font-weight:700}`,
    html: `<div class="b"><div class="s1"></div><div class="s2"></div><div class="pc"><div class="pn">{{percent|30}}%</div><div class="po">OFF</div></div><div class="k">{{kicker|Limited time}}</div><div class="h">{{headline|Spring sale}}</div><div class="d">{{dates|On all garden gear until March 31}}</div><div class="btn">{{cta|Shop now}}</div></div>`,
  },
];
