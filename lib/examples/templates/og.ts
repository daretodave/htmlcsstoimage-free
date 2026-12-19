import type { ExampleTemplate } from '../types.js';

export const OG_TEMPLATES: ExampleTemplate[] = [
  {
    slug: 'og-aurora', title: 'OG: Aurora gradient', category: 'og', width: 1200, height: 630, format: 'png',
    description: 'Dark blog or link-preview card with a soft aurora glow, a big headline, an author line and a site tag.',
    css: `.og{box-sizing:border-box;position:relative;width:100%;height:100%;overflow:hidden;background:{{bg|#0b1020}};display:flex;flex-direction:column;justify-content:space-between;padding:72px 80px}
.g1{position:absolute;left:-180px;top:-220px;width:820px;height:820px;border-radius:410px;background:radial-gradient(circle,{{accent|#7c3aed}} 0%,rgba(0,0,0,0) 68%);opacity:.65}
.g2{position:absolute;right:-200px;bottom:-300px;width:900px;height:900px;border-radius:450px;background:radial-gradient(circle,{{accent2|#22d3ee}} 0%,rgba(0,0,0,0) 68%);opacity:.5}
.top{position:relative;display:flex;flex-direction:row;align-items:center;gap:14px;font-size:28px;font-weight:700;color:#e7eaf6;letter-spacing:1px}
.dot{width:18px;height:18px;border-radius:9px;background:{{accent2|#22d3ee}}}
.mid{position:relative;display:flex;flex-direction:column}
h1{margin:0;font-size:92px;line-height:1.02;letter-spacing:-3px;color:#fff;max-width:980px}
.sub{margin-top:24px;font-size:36px;color:#b8c0e0;max-width:900px;line-height:1.3}
.bot{position:relative;display:flex;flex-direction:row;justify-content:space-between;align-items:center;font-size:28px;color:#9aa4cc}
.by{font-weight:700;color:#fff}`,
    html: `<div class="og"><div class="g1"></div><div class="g2"></div>
<div class="top"><div class="dot"></div><div>{{site|northwind.dev}}</div></div>
<div class="mid"><h1>{{title|Shipping faster with small, boring releases}}</h1><div class="sub">{{subtitle|What changed when we stopped batching and started deploying every merge.}}</div></div>
<div class="bot"><div><span class="by">{{author|Maya Ortiz}}</span>  ·  {{date|Dec 19, 2026}}</div><div>{{read|6 min read}}</div></div></div>`,
  },
  {
    slug: 'og-minimal-light', title: 'OG: Minimal light', category: 'og', width: 1200, height: 630, format: 'png',
    description: 'Clean white link-preview card: small category label, a large headline, a thin accent rule and a quiet footer.',
    css: `.og{box-sizing:border-box;width:100%;height:100%;background:{{bg|#fafaf7}};display:flex;flex-direction:column;justify-content:space-between;padding:80px 96px;border-left:16px solid {{accent|#e8590c}}}
.cat{font-size:26px;font-weight:700;letter-spacing:5px;color:{{accent|#e8590c}};text-transform:uppercase}
h1{margin:0;font-size:96px;line-height:1.04;letter-spacing:-3.5px;color:{{ink|#16161a}};max-width:960px}
.rule{width:96px;height:8px;background:{{accent|#e8590c}};margin-top:36px;border-radius:4px}
.foot{display:flex;flex-direction:row;justify-content:space-between;align-items:center;font-size:28px;color:#6b6b76}
.site{font-weight:700;color:{{ink|#16161a}}}`,
    html: `<div class="og"><div class="cat">{{category|Essay}}</div><div><h1>{{title|The quiet power of writing things down}}</h1><div class="rule"></div></div><div class="foot"><div class="site">{{site|fieldnotes.example}}</div><div>{{author|Priya Raman}}  ·  {{date|Dec 2026}}</div></div></div>`,
  },
  {
    slug: 'og-code-terminal', title: 'OG: Code terminal', category: 'og', width: 1200, height: 630, format: 'png',
    description: 'A dark terminal window with traffic-light dots and a few command lines above a big headline. Great for dev tutorials.',
    css: `.og{box-sizing:border-box;width:100%;height:100%;background:linear-gradient(135deg,{{bg1|#1f2937}},{{bg2|#0b1220}});display:flex;flex-direction:column;justify-content:center;padding:60px 80px}
.win{display:flex;flex-direction:column;background:#0d1117;border:2px solid #30363d;border-radius:20px;box-shadow:0 30px 80px rgba(0,0,0,.5)}
.bar{display:flex;flex-direction:row;align-items:center;gap:12px;padding:18px 26px;background:#161b22;border-radius:18px 18px 0 0}
.d{width:18px;height:18px;border-radius:9px}
.bt{margin-left:18px;font-size:22px;color:#8b949e}
.body{display:flex;flex-direction:column;padding:34px 44px 44px}
.cmd{font-size:30px;color:#8b949e;margin-bottom:10px}
.p{color:{{accent|#3fb950}};font-weight:700}
.ok{font-size:30px;color:#7ee787;margin-bottom:28px}
h1{margin:0;font-size:78px;line-height:1.05;letter-spacing:-2.5px;color:#f0f6fc;max-width:960px}
.sub{margin-top:18px;font-size:32px;color:#79c0ff}`,
    html: `<div class="og"><div class="win"><div class="bar"><div class="d" style="background:#ff5f57"></div><div class="d" style="background:#febc2e"></div><div class="d" style="background:#28c840"></div><div class="bt">{{shell|~/projects/api  -  zsh}}</div></div><div class="body"><div class="cmd"><span class="p">$</span> {{cmd1|npm create fast-api@latest}}</div><div class="ok">{{result|Done in 2.1s. Server ready on port 3000.}}</div><h1>{{title|Build and ship an API in ten minutes}}</h1><div class="sub">{{subtitle|A hands-on guide for beginners}}</div></div></div></div>`,
  },
  {
    slug: 'og-changelog', title: 'OG: Changelog release', category: 'og', width: 1200, height: 630, format: 'png',
    description: 'Release announcement card with a huge version number and three change rows tagged New, Improved and Fixed.',
    css: `.og{box-sizing:border-box;width:100%;height:100%;background:{{bg|#101827}};display:flex;flex-direction:row;padding:70px 80px;gap:70px;align-items:center}
.l{display:flex;flex-direction:column;width:400px}
.k{font-size:26px;font-weight:700;letter-spacing:5px;color:{{accent|#38bdf8}}}
.v{font-size:150px;font-weight:800;letter-spacing:-8px;line-height:1;color:#fff;margin:10px 0}
.dt{font-size:28px;color:#8da0c0}
.r{display:flex;flex-direction:column;flex:1;gap:18px}
.row{display:flex;flex-direction:row;align-items:center;gap:22px;background:#18233a;border-radius:18px;padding:26px 30px}
.tag{width:130px;text-align:center;font-size:22px;font-weight:700;padding:8px 0;border-radius:10px;color:#0b1220}
.tx{font-size:32px;font-weight:700;color:#e8eefb}`,
    html: `<div class="og"><div class="l"><div class="k">{{product|ORBIT CLI}}</div><div class="v">{{version|v2.4}}</div><div class="dt">{{date|Released Dec 19, 2026}}</div></div><div class="r"><div class="row"><div class="tag" style="background:#4ade80">NEW</div><div class="tx">{{c1|Offline mode for every command}}</div></div><div class="row"><div class="tag" style="background:#38bdf8">IMPROVED</div><div class="tx">{{c2|Startup is 3x faster}}</div></div><div class="row"><div class="tag" style="background:#fbbf24">FIXED</div><div class="tx">{{c3|Paths with spaces on Windows}}</div></div></div></div>`,
  },
  {
    slug: 'og-docs-page', title: 'OG: Documentation page', category: 'og', width: 1200, height: 630, format: 'png',
    description: 'Docs-site preview: product mark, breadcrumb trail, page title and a short description on a soft light background.',
    css: `.og{box-sizing:border-box;width:100%;height:100%;background:linear-gradient(180deg,#f5f7ff,#e9edff);padding:70px 90px;display:flex;flex-direction:column;justify-content:space-between}
.top{display:flex;flex-direction:row;align-items:center;gap:18px}
.mark{width:56px;height:56px;border-radius:16px;background:{{accent|#4f46e5}};display:flex;align-items:center;justify-content:center;color:#fff;font-size:30px;font-weight:800}
.pn{font-size:32px;font-weight:700;color:#1e1b4b}
.docs{font-size:26px;color:#6366f1;background:#e0e7ff;padding:6px 18px;border-radius:20px;font-weight:700}
.crumb{font-size:28px;color:#6b7280;margin-bottom:22px}
h1{margin:0;font-size:92px;line-height:1.03;letter-spacing:-3px;color:#111827}
.ds{margin-top:26px;font-size:36px;line-height:1.35;color:#4b5563;max-width:920px}
.bot{font-size:26px;color:#6b7280}`,
    html: `<div class="og"><div class="top"><div class="mark">{{mark|N}}</div><div class="pn">{{product|Nimbus}}</div><div class="docs">DOCS</div></div><div><div class="crumb">{{crumb|Guides  /  Deployment  /  Environments}}</div><h1>{{title|Environment variables}}</h1><div class="ds">{{desc|Configure secrets and settings per environment without changing your code.}}</div></div><div class="bot">{{url|docs.nimbus.example/guides/environments}}</div></div>`,
  },
  {
    slug: 'og-blog-split', title: 'OG: Blog split', category: 'og', width: 1200, height: 630, format: 'png',
    description: 'Two-panel blog card: headline and byline on the left, a big colored block with a number or initials on the right.',
    css: `.og{box-sizing:border-box;width:100%;height:100%;display:flex;flex-direction:row;background:#fff7ed}
.l{display:flex;flex-direction:column;justify-content:space-between;width:720px;padding:70px 60px 70px 80px}
.tg{font-size:26px;font-weight:700;letter-spacing:4px;color:{{accent|#ea580c}}}
h1{margin:0;font-size:78px;line-height:1.05;letter-spacing:-2.5px;color:#2b1a0e}
.by{font-size:28px;color:#7c5a3c}
.by b{color:#2b1a0e}
.r{flex:1;background:linear-gradient(160deg,{{accent|#ea580c}},{{accent2|#be123c}});display:flex;flex-direction:column;align-items:center;justify-content:center}
.big{font-size:200px;font-weight:800;letter-spacing:-8px;line-height:1;color:#fff}
.cap{font-size:30px;letter-spacing:6px;color:#ffe4d0;font-weight:700}`,
    html: `<div class="og"><div class="l"><div class="tg">{{tag|FIELD GUIDE}}</div><h1>{{title|Seven habits of calm, fast teams}}</h1><div class="by">By <b>{{author|Jonas Weber}}</b>  ·  {{read|8 min read}}</div></div><div class="r"><div class="big">{{big|07}}</div><div class="cap">{{caption|HABITS}}</div></div></div>`,
  },
  {
    slug: 'og-product-launch', title: 'OG: Product launch', category: 'og', width: 1200, height: 630, format: 'png',
    description: 'Bold gradient launch card with a Now available chip, a giant product name and a one-line promise.',
    css: `.og{box-sizing:border-box;position:relative;width:100%;height:100%;overflow:hidden;background:linear-gradient(120deg,{{c1|#f43f5e}},{{c2|#8b5cf6}} 60%,{{c3|#3b82f6}});display:flex;flex-direction:column;justify-content:center;padding:0 90px}
.o1{position:absolute;right:-120px;top:-140px;width:560px;height:560px;border-radius:280px;border:70px solid rgba(255,255,255,.14)}
.o2{position:absolute;right:140px;bottom:-200px;width:420px;height:420px;border-radius:210px;background:rgba(255,255,255,.12)}
.chip{position:relative;display:flex;flex-direction:row;align-items:center;gap:12px;align-self:flex-start;background:#fff;color:{{c2|#8b5cf6}};font-size:28px;font-weight:700;padding:10px 26px;border-radius:40px}
.dot{width:14px;height:14px;border-radius:7px;background:#22c55e}
h1{position:relative;margin:34px 0 0;font-size:150px;line-height:1;letter-spacing:-6px;color:#fff}
.sub{position:relative;margin-top:26px;font-size:42px;color:#fdf2ff;max-width:820px;line-height:1.25}`,
    html: `<div class="og"><div class="o1"></div><div class="o2"></div><div class="chip"><div class="dot"></div><div>{{chip|Now available}}</div></div><h1>{{name|Lumen 2}}</h1><div class="sub">{{promise|The calmest way to plan your week, on every device.}}</div></div>`,
  },
  {
    slug: 'og-tutorial-steps', title: 'OG: Tutorial steps', category: 'og', width: 1200, height: 630, format: 'png',
    description: 'Tutorial cover with the title on top and three numbered step chips along the bottom. Works for how-to posts.',
    css: `.og{box-sizing:border-box;width:100%;height:100%;background:{{bg|#0f172a}};padding:70px 80px;display:flex;flex-direction:column;justify-content:space-between}
.lv{font-size:26px;font-weight:700;letter-spacing:5px;color:{{accent|#facc15}}}
h1{margin:14px 0 0;font-size:88px;line-height:1.04;letter-spacing:-3px;color:#fff;max-width:1000px}
.steps{display:flex;flex-direction:row;gap:22px}
.st{display:flex;flex-direction:row;align-items:center;gap:18px;flex:1;background:#1e293b;border-radius:20px;padding:22px 26px}
.n{width:52px;height:52px;border-radius:26px;background:{{accent|#facc15}};color:#0f172a;font-size:30px;font-weight:800;display:flex;align-items:center;justify-content:center}
.t{font-size:30px;font-weight:700;color:#e2e8f0}`,
    html: `<div class="og"><div><div class="lv">{{level|TUTORIAL  ·  BEGINNER}}</div><h1>{{title|Deploy your first site in three steps}}</h1></div><div class="steps"><div class="st"><div class="n">1</div><div class="t">{{s1|Create}}</div></div><div class="st"><div class="n">2</div><div class="t">{{s2|Connect}}</div></div><div class="st"><div class="n">3</div><div class="t">{{s3|Publish}}</div></div></div></div>`,
  },
  {
    slug: 'og-conference-talk', title: 'OG: Conference talk', category: 'og', width: 1200, height: 630, format: 'png',
    description: 'Speaker card for a talk: initials avatar, talk title, speaker name and role, plus date and room.',
    css: `.og{box-sizing:border-box;position:relative;width:100%;height:100%;overflow:hidden;background:linear-gradient(135deg,#052e2b,#064e3b 55%,#0f766e);padding:70px 80px;display:flex;flex-direction:column;justify-content:space-between}
.ev{font-size:28px;font-weight:700;letter-spacing:4px;color:#5eead4}
.g{position:absolute;right:-140px;top:-160px;width:560px;height:560px;border-radius:280px;background:radial-gradient(circle,rgba(94,234,212,.5),rgba(0,0,0,0) 68%)}
h1{position:relative;margin:0;font-size:82px;line-height:1.05;letter-spacing:-2.5px;color:#fff;max-width:1000px}
.sp{position:relative;display:flex;flex-direction:row;align-items:center;gap:26px}
.av{width:104px;height:104px;border-radius:52px;background:#ccfbf1;color:#064e3b;font-size:42px;font-weight:800;display:flex;align-items:center;justify-content:center}
.nm{font-size:36px;font-weight:700;color:#fff}
.rl{font-size:26px;color:#99f6e4;margin-top:4px}
.when{margin-left:auto;text-align:right;font-size:28px;color:#ccfbf1;line-height:1.4}`,
    html: `<div class="og"><div class="g"></div><div class="ev">{{event|DEVSUMMIT 2027  ·  KEYNOTE STAGE}}</div><h1>{{title|Small teams, big systems: lessons from the trenches}}</h1><div class="sp"><div class="av">{{initials|AK}}</div><div><div class="nm">{{speaker|Amara Keller}}</div><div class="rl">{{role|Staff engineer, Harbor Labs}}</div></div><div class="when"><div>{{date|March 14, 2027}}</div><div>{{room|Room B  ·  10:30}}</div></div></div></div>`,
  },
  {
    slug: 'og-open-source-repo', title: 'OG: Open source repo', category: 'og', width: 1200, height: 630, format: 'png',
    description: 'Repository social preview: owner and repo name, a short description, language dot and star and fork counters.',
    css: `.og{box-sizing:border-box;width:100%;height:100%;background:#0d1117;padding:76px 90px;display:flex;flex-direction:column;justify-content:space-between;border-top:14px solid {{accent|#a371f7}}}
.path{font-size:40px;color:#8b949e}
.repo{font-size:112px;font-weight:800;letter-spacing:-4px;color:#f0f6fc;line-height:1.05;margin-top:12px}
.ds{margin-top:26px;font-size:40px;line-height:1.3;color:#c9d1d9;max-width:960px}
.row{display:flex;flex-direction:row;align-items:center;gap:20px}
.ch{display:flex;flex-direction:row;align-items:center;gap:12px;background:#161b22;border:2px solid #30363d;border-radius:30px;padding:12px 26px;font-size:30px;color:#e6edf3;font-weight:700}
.ld{width:20px;height:20px;border-radius:10px;background:{{accent|#a371f7}}}
.lic{margin-left:auto;font-size:28px;color:#8b949e}`,
    html: `<div class="og"><div><div class="path">{{owner|quillworks}} /</div><div class="repo">{{repo|tidepool}}</div><div class="ds">{{desc|A tiny, fast job queue for Node with zero dependencies.}}</div></div><div class="row"><div class="ch"><div class="ld"></div><div>{{lang|TypeScript}}</div></div><div class="ch">Stars  {{stars|12.4k}}</div><div class="ch">Forks  {{forks|640}}</div><div class="lic">{{license|MIT license}}</div></div></div>`,
  },
];
