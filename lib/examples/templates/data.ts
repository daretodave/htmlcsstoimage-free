import type { ExampleTemplate } from '../types.js';

export const DATA_TEMPLATES: ExampleTemplate[] = [
  {
    slug: 'kpi-dashboard', title: 'Data: KPI dashboard', category: 'data', width: 1200, height: 630, format: 'png',
    description: 'Four KPI tiles in a 2x2 grid on a light dashboard: label, big value and a coloured change chip. Every text and the accent colour is editable.',
    css: `.d{box-sizing:border-box;width:100%;height:100%;overflow:hidden;background:#eef0f7;padding:44px 52px;display:flex;flex-direction:column;gap:22px}
.hd{display:flex;flex-direction:row;justify-content:space-between;align-items:center}
.ti{font-size:40px;font-weight:700;color:#14172b;letter-spacing:-1px}
.pr{font-size:24px;color:#6a7090;font-weight:700}
.row{display:flex;flex-direction:row;gap:22px;flex:1}
.tile{flex:1;display:flex;flex-direction:column;justify-content:center;background:#ffffff;border-radius:22px;padding:0 36px;box-shadow:0 8px 24px rgba(40,50,100,.10)}
.bar{width:48px;height:8px;border-radius:4px;background:{{accent|#4f46e5}};margin-bottom:16px}
.lb{font-size:24px;color:#6a7090;font-weight:700;letter-spacing:1px}
.vl{font-size:86px;font-weight:700;color:#14172b;letter-spacing:-3px;line-height:1.05;margin:6px 0 10px}
.ch{display:flex;flex-direction:row}
.chip{font-size:22px;font-weight:700;color:#0f7a4f;background:#d9f5e8;padding:5px 16px;border-radius:20px}`,
    html: `<div class="d"><div class="hd"><div class="ti">{{title|Product pulse}}</div><div class="pr">{{period|Last 30 days}}</div></div>
<div class="row"><div class="tile"><div class="bar"></div><div class="lb">{{l1|ACTIVE USERS}}</div><div class="vl">{{v1|48.2k}}</div><div class="ch"><div class="chip">{{c1|+12.4%}}</div></div></div>
<div class="tile"><div class="bar"></div><div class="lb">{{l2|SIGN-UPS}}</div><div class="vl">{{v2|3,904}}</div><div class="ch"><div class="chip">{{c2|+8.1%}}</div></div></div></div>
<div class="row"><div class="tile"><div class="bar"></div><div class="lb">{{l3|AVG SESSION}}</div><div class="vl">{{v3|6m 12s}}</div><div class="ch"><div class="chip">{{c3|+0.9%}}</div></div></div>
<div class="tile"><div class="bar"></div><div class="lb">{{l4|SUPPORT TICKETS}}</div><div class="vl">{{v4|212}}</div><div class="ch"><div class="chip">{{c4|-14.0%}}</div></div></div></div></div>`,
  },
  {
    slug: 'bar-chart-card', title: 'Data: Bar chart card', category: 'data', width: 1200, height: 630, format: 'png',
    description: 'A dark card with a six-bar column chart. Set each bar height in percent (h1..h6), its value label and its month. The tallest bar can take a second colour.',
    css: `.c{box-sizing:border-box;width:100%;height:100%;overflow:hidden;background:linear-gradient(160deg,#0f1424,#0a0d18);padding:48px 64px;display:flex;flex-direction:column}
.top{display:flex;flex-direction:row;justify-content:space-between;align-items:flex-end}
.ti{font-size:42px;font-weight:700;color:#fff;letter-spacing:-1px}
.su{font-size:24px;color:#7e88ad;margin-top:6px}
.tot{font-size:64px;font-weight:700;color:{{accent|#38bdf8}};letter-spacing:-2px}
.plot{display:flex;flex-direction:row;align-items:flex-end;gap:28px;height:340px;margin-top:34px;padding-bottom:0;border-bottom:3px solid #263052}
.col{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center}
.val{font-size:24px;font-weight:700;color:#dfe5ff;margin-bottom:10px}
.b{width:100%;border-radius:12px 12px 0 0;background:linear-gradient(180deg,{{accent|#38bdf8}},{{accent2|#6366f1}})}
.labs{display:flex;flex-direction:row;gap:28px;margin-top:14px}
.l{flex:1;text-align:center;font-size:24px;color:#7e88ad;font-weight:700}`,
    html: `<div class="c"><div class="top"><div><div class="ti">{{title|Monthly orders}}</div><div class="su">{{subtitle|January to June, thousands}}</div></div><div class="tot">{{total|8.4k}}</div></div>
<div class="plot">
<div class="col"><div class="val">{{v1|1.1}}</div><div class="b" style="height:{{h1|38}}%"></div></div>
<div class="col"><div class="val">{{v2|1.3}}</div><div class="b" style="height:{{h2|46}}%"></div></div>
<div class="col"><div class="val">{{v3|1.2}}</div><div class="b" style="height:{{h3|42}}%"></div></div>
<div class="col"><div class="val">{{v4|1.6}}</div><div class="b" style="height:{{h4|58}}%"></div></div>
<div class="col"><div class="val">{{v5|1.8}}</div><div class="b" style="height:{{h5|68}}%"></div></div>
<div class="col"><div class="val">{{v6|2.4}}</div><div class="b" style="height:{{h6|90}}%"></div></div></div>
<div class="labs"><div class="l">{{l1|Jan}}</div><div class="l">{{l2|Feb}}</div><div class="l">{{l3|Mar}}</div><div class="l">{{l4|Apr}}</div><div class="l">{{l5|May}}</div><div class="l">{{l6|Jun}}</div></div></div>`,
  },
  {
    slug: 'progress-report', title: 'Data: Progress report', category: 'data', width: 1200, height: 630, format: 'png',
    description: 'Four labelled progress bars on a clean white report card. Set the percentage (p1..p4) and label of each track, plus a headline and an overall chip.',
    css: `.r{box-sizing:border-box;width:100%;height:100%;overflow:hidden;background:#ffffff;padding:52px 72px;display:flex;flex-direction:column;justify-content:space-between;border-top:14px solid {{accent|#10b981}}}
.hd{display:flex;flex-direction:row;justify-content:space-between;align-items:center}
.ti{font-size:48px;font-weight:700;color:#10231c;letter-spacing:-1px}
.ov{font-size:26px;font-weight:700;color:#fff;background:{{accent|#10b981}};padding:8px 24px;border-radius:24px}
.it{display:flex;flex-direction:column;gap:10px}
.rw{display:flex;flex-direction:row;justify-content:space-between;font-size:28px;font-weight:700;color:#24382f}
.pc{color:#5d7268}
.tr{height:22px;border-radius:11px;background:#e6efe9;overflow:hidden}
.fl{height:22px;border-radius:11px;background:linear-gradient(90deg,{{accent|#10b981}},{{accent2|#34d399}})}`,
    html: `<div class="r"><div class="hd"><div class="ti">{{title|Quarter goals}}</div><div class="ov">{{overall|On track}}</div></div>
<div class="it"><div class="rw"><div>{{n1|Design system}}</div><div class="pc">{{p1|92}}%</div></div><div class="tr"><div class="fl" style="width:{{p1|92}}%"></div></div></div>
<div class="it"><div class="rw"><div>{{n2|Mobile app beta}}</div><div class="pc">{{p2|74}}%</div></div><div class="tr"><div class="fl" style="width:{{p2|74}}%"></div></div></div>
<div class="it"><div class="rw"><div>{{n3|Docs rewrite}}</div><div class="pc">{{p3|51}}%</div></div><div class="tr"><div class="fl" style="width:{{p3|51}}%"></div></div></div>
<div class="it"><div class="rw"><div>{{n4|Accessibility audit}}</div><div class="pc">{{p4|23}}%</div></div><div class="tr"><div class="fl" style="width:{{p4|23}}%"></div></div></div></div>`,
  },
  {
    slug: 'comparison-table', title: 'Data: Plan comparison', category: 'data', width: 1200, height: 630, format: 'png',
    description: 'Two plans side by side with feature rows and green markers, the second one highlighted. Edit plan names, prices and the five features.',
    css: `.w{box-sizing:border-box;width:100%;height:100%;overflow:hidden;background:#f5f1ff;padding:40px 70px;display:flex;flex-direction:row;gap:36px;align-items:stretch}
.p{flex:1;display:flex;flex-direction:column;background:#fff;border-radius:26px;padding:30px 40px;border:3px solid #e3dcf8}
.p2{background:linear-gradient(160deg,{{accent|#6d28d9}},{{accent2|#9333ea}});border:3px solid {{accent|#6d28d9}}}
.nm{font-size:30px;font-weight:700;color:#6d28d9;letter-spacing:2px}
.pr{font-size:84px;font-weight:700;color:#1c1536;letter-spacing:-3px;line-height:1.1;margin-bottom:6px}
.pm{font-size:26px;color:#7a7396;font-weight:400;letter-spacing:0}
.f{display:flex;flex-direction:row;align-items:center;gap:16px;font-size:30px;color:#2c2548;margin-top:24px}
.k{font-size:22px;font-weight:700;color:#16a34a}
.p2 .nm{color:#e9d5ff}.p2 .pr{color:#fff}.p2 .pm{color:#ddd0ff}.p2 .f{color:#fff}.p2 .k{color:#bbf7d0}`,
    html: `<div class="w"><div class="p"><div class="nm">{{plan1|STARTER}}</div><div class="pr">{{price1|$0}}<span class="pm"> {{per1|/ month}}</span></div>
<div class="f"><span class="k">●</span>{{f1|3 projects}}</div><div class="f"><span class="k">●</span>{{f2|1 GB storage}}</div><div class="f"><span class="k">●</span>{{f3|Community support}}</div><div class="f"><span class="k">●</span>{{f4|Basic analytics}}</div><div class="f"><span class="k">●</span>{{f5|Public sharing}}</div></div>
<div class="p p2"><div class="nm">{{plan2|TEAM}}</div><div class="pr">{{price2|$12}}<span class="pm"> {{per2|/ seat / month}}</span></div>
<div class="f"><span class="k">●</span>{{g1|Unlimited projects}}</div><div class="f"><span class="k">●</span>{{g2|100 GB storage}}</div><div class="f"><span class="k">●</span>{{g3|Priority support}}</div><div class="f"><span class="k">●</span>{{g4|Advanced analytics}}</div><div class="f"><span class="k">●</span>{{g5|Private sharing}}</div></div></div>`,
  },
  {
    slug: 'leaderboard-card', title: 'Data: Leaderboard card', category: 'data', width: 1080, height: 1080, format: 'png',
    description: 'A square top-five leaderboard with gold, silver and bronze ranks, names, a point bar and scores. Edit the title, names and scores.',
    css: `.b{box-sizing:border-box;width:100%;height:100%;overflow:hidden;background:linear-gradient(170deg,#1b1340,#0e0a26);padding:64px 70px;display:flex;flex-direction:column}
.ti{font-size:62px;font-weight:700;color:#fff;letter-spacing:-2px}
.su{font-size:28px;color:#a99ce0;margin:6px 0 34px;letter-spacing:3px}
.rw{display:flex;flex-direction:row;align-items:center;gap:26px;height:132px;margin-bottom:16px;background:rgba(255,255,255,.07);border-radius:24px;padding:0 30px}
.rk{width:68px;height:68px;border-radius:34px;display:flex;flex-direction:row;align-items:center;justify-content:center;font-size:34px;font-weight:700;color:#1b1340}
.g{background:#fbbf24}.s{background:#d1d5db}.z{background:#d9895b}.o{background:#4b3f86;color:#e5deff}
.mid{flex:1;display:flex;flex-direction:column;gap:10px}
.nm{font-size:34px;font-weight:700;color:#fff}
.tr{height:12px;border-radius:6px;background:rgba(255,255,255,.12)}
.fl{height:12px;border-radius:6px;background:linear-gradient(90deg,{{accent|#a78bfa}},{{accent2|#f0abfc}})}
.sc{font-size:40px;font-weight:700;color:#fff;width:150px;text-align:right}`,
    html: `<div class="b"><div class="ti">{{title|Weekly top five}}</div><div class="su">{{subtitle|SPRINT 24 POINTS}}</div>
<div class="rw"><div class="rk g">1</div><div class="mid"><div class="nm">{{n1|Aria Lindqvist}}</div><div class="tr"><div class="fl" style="width:{{w1|100}}%"></div></div></div><div class="sc">{{s1|2,480}}</div></div>
<div class="rw"><div class="rk s">2</div><div class="mid"><div class="nm">{{n2|Tomas Brandt}}</div><div class="tr"><div class="fl" style="width:{{w2|86}}%"></div></div></div><div class="sc">{{s2|2,130}}</div></div>
<div class="rw"><div class="rk z">3</div><div class="mid"><div class="nm">{{n3|Priya Nair}}</div><div class="tr"><div class="fl" style="width:{{w3|71}}%"></div></div></div><div class="sc">{{s3|1,760}}</div></div>
<div class="rw"><div class="rk o">4</div><div class="mid"><div class="nm">{{n4|Kofi Mensah}}</div><div class="tr"><div class="fl" style="width:{{w4|58}}%"></div></div></div><div class="sc">{{s4|1,440}}</div></div>
<div class="rw"><div class="rk o">5</div><div class="mid"><div class="nm">{{n5|Lena Voss}}</div><div class="tr"><div class="fl" style="width:{{w5|44}}%"></div></div></div><div class="sc">{{s5|1,090}}</div></div></div>`,
  },
  {
    slug: 'roadmap-timeline', title: 'Data: Roadmap timeline', category: 'data', width: 1200, height: 630, format: 'png',
    description: 'A four-quarter product roadmap: a timeline rail with dots and a milestone card per quarter. Edit the quarters, milestone titles and notes.',
    css: `.m{box-sizing:border-box;width:100%;height:100%;overflow:hidden;background:#0c1a1f;padding:48px 56px;display:flex;flex-direction:column}
.ti{font-size:48px;font-weight:700;color:#fff;letter-spacing:-1px}
.su{font-size:24px;color:#6fb3c2;margin-top:4px}
.rail{display:flex;flex-direction:row;align-items:center;margin-top:44px;height:30px}
.ln{flex:1;height:6px;background:#1d3a43;border-radius:3px}
.dots{position:absolute}
.cols{display:flex;flex-direction:row;gap:22px;margin-top:0}
.col{flex:1;display:flex;flex-direction:column}
.dr{display:flex;flex-direction:row;align-items:center;height:30px;margin-top:40px}
.dot{width:28px;height:28px;border-radius:14px;background:{{accent|#2dd4bf}};border:5px solid #0c1a1f;box-shadow:0 0 0 3px {{accent|#2dd4bf}}}
.dl{flex:1;height:5px;background:#1d3a43}
.q{font-size:26px;font-weight:700;color:{{accent|#2dd4bf}};letter-spacing:3px;margin:16px 0 14px}
.card{flex:1;background:#12282f;border-radius:20px;padding:24px 26px;display:flex;flex-direction:column;border:2px solid #1d3a43}
.ct{font-size:30px;font-weight:700;color:#fff;line-height:1.15}
.cn{font-size:22px;color:#8bb7c2;margin-top:12px;line-height:1.35}`,
    html: `<div class="m"><div class="ti">{{title|Roadmap 2027}}</div><div class="su">{{subtitle|What ships, quarter by quarter}}</div>
<div class="cols" style="margin-top:0;flex:1">
<div class="col"><div class="dr"><div class="dot"></div><div class="dl"></div></div><div class="q">{{q1|Q1}}</div><div class="card"><div class="ct">{{t1|Faster search}}</div><div class="cn">{{d1|Instant results across every workspace.}}</div></div></div>
<div class="col"><div class="dr"><div class="dot"></div><div class="dl"></div></div><div class="q">{{q2|Q2}}</div><div class="card"><div class="ct">{{t2|Team spaces}}</div><div class="cn">{{d2|Shared folders with roles and invites.}}</div></div></div>
<div class="col"><div class="dr"><div class="dot"></div><div class="dl"></div></div><div class="q">{{q3|Q3}}</div><div class="card"><div class="ct">{{t3|Mobile apps}}</div><div class="cn">{{d3|Native apps with offline mode.}}</div></div></div>
<div class="col"><div class="dr"><div class="dot"></div><div class="dl"></div></div><div class="q">{{q4|Q4}}</div><div class="card"><div class="ct">{{t4|Open API}}</div><div class="cn">{{d4|Public endpoints and webhooks.}}</div></div></div></div></div>`,
  },
];
