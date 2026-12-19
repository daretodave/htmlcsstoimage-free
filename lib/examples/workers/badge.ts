import type { ExampleWorker } from '../types.js';

// All sources are String.raw with no backticks and no dollar-brace, so they embed safely (same rule as lib/workers/samples.ts).

const STATUS_PILL = String.raw`// Status pills: a service list where each row ends in a coloured pill (operational / degraded / down / maintenance).
//   GET /w/hcf/status-pill.png?title=System+status&svc1=API:operational&svc2=Website:degraded&svc3=Database:down&svc4=Search:maintenance
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const title = (p.title ?? 'System status').slice(0, 30);
  // state -> [label, text colour, pill background, dot colour]
  const STATES: Record<string, string[]> = {
    operational: ['Operational', '#047857', '#d1fae5', '#10b981'],
    degraded: ['Degraded', '#b45309', '#fef3c7', '#f59e0b'],
    down: ['Down', '#b91c1c', '#fee2e2', '#ef4444'],
    maintenance: ['Maintenance', '#1d4ed8', '#dbeafe', '#3b82f6'],
  };
  const parse = (v: string | undefined, d: string) => {
    const [name, st] = (v ?? d).split(':');
    return { name: name.trim().slice(0, 22), st: STATES[(st ?? '').trim().toLowerCase()] ?? STATES.operational };
  };
  const rows = [parse(p.svc1, 'API:operational'), parse(p.svc2, 'Website:degraded'), parse(p.svc3, 'Database:down'), parse(p.svc4, 'Search:maintenance')];
  const html = '<div class="c"><div class="t">' + esc(title) + '</div>' + rows.map((r) =>
    '<div class="row"><div class="n">' + esc(r.name) + '</div><div class="pill" style="color:' + r.st[1] + ';background:' + r.st[2] + '"><div class="dot" style="background:' + r.st[3] + '"></div>' + r.st[0] + '</div></div>').join('') + '</div>';
  const css =
    '.c{box-sizing:border-box;width:100%;height:100%;padding:44px 56px;background:#eef1f6;display:flex;flex-direction:column;gap:16px}' +
    '.t{font-size:44px;font-weight:800;color:#172033;letter-spacing:-1px;margin-bottom:6px}' +
    '.row{display:flex;flex-direction:row;align-items:center;justify-content:space-between;background:#ffffff;border-radius:20px;padding:0 32px;height:98px;box-shadow:0 6px 18px rgba(23,32,51,.08)}' +
    '.n{font-size:36px;font-weight:700;color:#172033}' +
    '.pill{display:flex;flex-direction:row;align-items:center;gap:12px;font-size:28px;font-weight:700;padding:10px 26px;border-radius:40px}' +
    '.dot{width:16px;height:16px;border-radius:8px}';
  return ctx.render({ html, css, width: 1000, height: 640 });
}
`;

const VERSION_BADGE = String.raw`// Version badges: shields-style two-part labels (grey label, coloured value), drawn large. Each badge is "label:value:hexcolor".
//   GET /w/hcf/version-badge.png?b1=release:v2.4.1:2563eb&b2=build:passing:16a34a&b3=coverage:94%25:0891b2&b4=node:>=20:7c3aed
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const title = (p.title ?? 'Project badges').slice(0, 30);
  const parse = (v: string | undefined, d: string) => {
    const [label, value, color] = (v ?? d).split(':');
    return { label: label.trim().slice(0, 14), value: (value ?? '').trim().slice(0, 14), color: /^[0-9a-f]{6}$/i.test((color ?? '').trim()) ? '#' + color.trim() : '#2563eb' };
  };
  const list = [parse(p.b1, 'release:v2.4.1:2563eb'), parse(p.b2, 'build:passing:16a34a'), parse(p.b3, 'coverage:94%:0891b2'), parse(p.b4, 'node:>=20:7c3aed')];
  const badges = list.map((b) =>
    '<div class="b"><div class="l">' + esc(b.label) + '</div><div class="v" style="background:' + b.color + '">' + esc(b.value) + '</div></div>').join('');
  const html = '<div class="c"><div class="t">' + esc(title.toUpperCase()) + '</div>' + badges + '</div>';
  const css =
    '.c{box-sizing:border-box;width:100%;height:100%;padding:48px 64px;background:#ffffff;display:flex;flex-direction:column;justify-content:space-between;align-items:flex-start}' +
    '.t{font-size:24px;font-weight:700;letter-spacing:8px;color:#8a92a6}' +
    '.b{display:flex;flex-direction:row;height:88px;border-radius:16px;overflow:hidden;box-shadow:0 8px 20px rgba(20,30,60,.14)}' +
    '.l{display:flex;align-items:center;padding:0 32px;background:#3d4250;color:#ffffff;font-size:40px;font-weight:700}' +
    '.v{display:flex;align-items:center;padding:0 32px;color:#ffffff;font-size:40px;font-weight:800}';
  return ctx.render({ html, css, width: 620, height: 560 });
}
`;

const BUILD_STATUS = String.raw`// Build status: a CI-style card. status=pass | fail | running changes the colours and the job list.
//   GET /w/hcf/build-status.png?status=pass&branch=main&commit=a3f9c21&message=Fix+flaky+cache+test&time=2m+14s
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const status = ['pass', 'fail', 'running'].includes(p.status ?? '') ? (p.status as string) : 'pass';
  const branch = (p.branch ?? 'main').slice(0, 20), commit = (p.commit ?? 'a3f9c21').slice(0, 8);
  const message = (p.message ?? 'Fix flaky cache test').slice(0, 44), time = (p.time ?? '2m 14s').slice(0, 10);
  const look = ({ pass: ['#3fb950', 'Build passing', '&#10003;'], fail: ['#f85149', 'Build failing', '&#10007;'], running: ['#d29922', 'Build running', '&#8230;'] } as Record<string, string[]>)[status];
  // job -> state for each overall status
  const jobs = ({
    pass: [['lint', 'pass', '6s'], ['test', 'pass', '1m 42s'], ['deploy', 'pass', '26s']],
    fail: [['lint', 'pass', '6s'], ['test', 'fail', '1m 03s'], ['deploy', 'skip', '-']],
    running: [['lint', 'pass', '6s'], ['test', 'run', '48s'], ['deploy', 'skip', '-']],
  } as Record<string, string[][]>)[status];
  const col: Record<string, string> = { pass: '#3fb950', fail: '#f85149', run: '#d29922', skip: '#6e7681' };
  const sym: Record<string, string> = { pass: '&#10003;', fail: '&#10007;', run: '&#8230;', skip: '&#8211;' };
  const jobHtml = jobs.map((j) => '<div class="j"><div class="ji" style="background:' + col[j[1]] + '">' + sym[j[1]] + '</div><div class="jn">' + j[0] + '</div><div class="jt">' + j[2] + '</div></div>').join('');
  const html =
    '<div class="c"><div class="left"><div class="ring" style="border-color:' + look[0] + ';color:' + look[0] + '">' + look[2] + '</div>' +
    '<div class="tx"><div class="h">' + look[1] + '</div><div class="m">' + esc(branch) + '  /  ' + esc(commit) + '  /  ' + esc(time) + '</div><div class="msg">' + esc(message) + '</div></div></div>' +
    '<div class="jobs">' + jobHtml + '</div></div>';
  const css =
    '.c{box-sizing:border-box;width:100%;height:100%;padding:0 64px;background:#0d1117;display:flex;flex-direction:row;align-items:center;justify-content:space-between}' +
    '.left{display:flex;flex-direction:row;align-items:center;gap:36px}' +
    '.ring{width:150px;height:150px;box-sizing:border-box;border-radius:75px;border:12px solid;display:flex;align-items:center;justify-content:center;font-size:80px;font-weight:800}' +
    '.tx{display:flex;flex-direction:column;gap:6px}.h{font-size:64px;font-weight:800;color:#f0f6fc;letter-spacing:-1px}' +
    '.m{font-size:26px;color:#8b949e}.msg{font-size:30px;color:#c9d1d9;margin-top:6px}' +
    '.jobs{display:flex;flex-direction:column;gap:12px;width:300px;background:#161b22;border:2px solid #30363d;border-radius:18px;padding:18px 22px}' +
    '.j{display:flex;flex-direction:row;align-items:center;gap:14px}.ji{width:34px;height:34px;border-radius:17px;color:#0d1117;font-size:22px;font-weight:800;display:flex;align-items:center;justify-content:center}' +
    '.jn{flex:1;font-size:28px;font-weight:700;color:#e6edf3}.jt{font-size:22px;color:#8b949e}';
  return ctx.render({ html, css, width: 1200, height: 420 });
}
`;

const LICENSE_LABEL = String.raw`// License label: the project's licence as a big card, with a set of other common licences as outlined chips.
//   GET /w/hcf/license-label.png?license=MIT&tagline=Free+to+use,+copy+and+modify&others=Apache-2.0,BSD-3-Clause,ISC,MPL-2.0
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const license = (p.license ?? 'MIT').slice(0, 14);
  const tagline = (p.tagline ?? 'Free to use, copy and modify').slice(0, 48);
  const others = (p.others ?? 'Apache-2.0,BSD-3-Clause,ISC,MPL-2.0').split(',').map((s) => s.trim().slice(0, 14)).filter(Boolean).slice(0, 6);
  const chips = others.map((o) => '<div class="chip">' + esc(o) + '</div>').join('');
  const html =
    '<div class="c"><div class="main"><div class="k">LICENSE</div><div class="big">' + esc(license) + '</div><div class="tag">' + esc(tagline) + '</div><div class="ok">&#10003; Open source</div></div>' +
    '<div class="side"><div class="sk">ALSO COMMON</div><div class="chips">' + chips + '</div></div></div>';
  const css =
    '.c{box-sizing:border-box;width:100%;height:100%;padding:48px;background:#eef3ec;display:flex;flex-direction:row;gap:40px}' +
    '.main{width:470px;background:#14301f;border-radius:30px;padding:0 44px;display:flex;flex-direction:column;justify-content:center;box-shadow:0 18px 40px rgba(20,48,31,.3)}' +
    '.k{font-size:24px;font-weight:700;letter-spacing:8px;color:#86d4a0}' +
    '.big{font-size:150px;font-weight:800;color:#ffffff;letter-spacing:-5px;line-height:1.1}' +
    '.tag{font-size:30px;color:#cfe9d7;line-height:1.25}' +
    '.ok{margin-top:26px;align-self:flex-start;font-size:24px;font-weight:700;color:#14301f;background:#86d4a0;padding:6px 20px;border-radius:30px}' +
    '.side{flex:1;display:flex;flex-direction:column;justify-content:center}' +
    '.sk{font-size:22px;font-weight:700;letter-spacing:6px;color:#6b8a74;margin-bottom:22px}' +
    '.chips{display:flex;flex-direction:row;flex-wrap:wrap;gap:16px}' +
    '.chip{font-size:30px;font-weight:700;color:#14301f;border:4px solid #14301f;border-radius:16px;padding:12px 24px}';
  return ctx.render({ html, css, width: 1000, height: 500 });
}
`;

const STICKER_NEW = String.raw`// Sticker "NEW": a round starburst sticker, tilted a little, with a dashed inner ring. Colour and words are params.
//   GET /w/hcf/sticker-new.png?text=NEW&sub=Just+dropped&color=ff3d81
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const color = /^[0-9a-f]{6}$/i.test(p.color ?? '') ? '#' + p.color : '#ff3d81';
  const text = (p.text ?? 'NEW').slice(0, 6).toUpperCase();
  const sub = (p.sub ?? 'Just dropped').slice(0, 16).toUpperCase();
  const size = text.length <= 3 ? 150 : text.length === 4 ? 118 : 90;
  // The starburst is six rounded squares turned 15 degrees apart: together they have 24 points.
  const S = 470, OFF = (800 - S) / 2;
  let star = '';
  for (let k = 0; k < 6; k++) star += '<div class="sq" style="transform:rotate(' + k * 15 + 'deg)"></div>';
  const html =
    '<div class="c"><div class="tilt"><div class="sh"></div>' + star + '<div class="ring"></div>' +
    '<div class="txt"><div class="t" style="font-size:' + size + 'px">' + esc(text) + '</div><div class="s">' + esc(sub) + '</div></div></div></div>';
  const css =
    '.c{box-sizing:border-box;width:100%;height:100%;background:#fff1cf;display:flex;align-items:center;justify-content:center}' +
    '.tilt{position:relative;width:800px;height:800px;transform:rotate(-9deg)}' +
    '.sh{position:absolute;left:' + (OFF + 30) + 'px;top:' + (OFF + 50) + 'px;width:' + (S - 60) + 'px;height:' + (S - 60) + 'px;border-radius:' + (S / 2) + 'px;background:#d9a441;opacity:.45}' +
    '.sq{position:absolute;left:' + OFF + 'px;top:' + OFF + 'px;width:' + S + 'px;height:' + S + 'px;border-radius:34px;background:' + color + '}' +
    '.ring{position:absolute;left:' + (OFF + 40) + 'px;top:' + (OFF + 40) + 'px;width:' + (S - 80) + 'px;height:' + (S - 80) + 'px;box-sizing:border-box;border:6px dashed rgba(255,255,255,.85);border-radius:' + (S / 2) + 'px}' +
    '.txt{position:absolute;left:' + OFF + 'px;top:' + OFF + 'px;width:' + S + 'px;height:' + S + 'px;display:flex;flex-direction:column;align-items:center;justify-content:center}' +
    '.t{font-weight:800;color:#ffffff;letter-spacing:-5px;line-height:1.05;text-shadow:0 6px 0 rgba(0,0,0,.18)}' +
    '.s{font-size:26px;font-weight:700;letter-spacing:5px;color:#ffffff;margin-top:0}';
  return ctx.render({ html, css, width: 800, height: 800 });
}
`;

const SEAL_BADGE = String.raw`// Seal badge: a gold, 32-point verified seal with a check mark and two ribbon tails, on navy. Wording is a param.
//   GET /w/hcf/seal-badge.png?title=VERIFIED&sub=Quality+checked&color=f5c542
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const gold = /^[0-9a-f]{6}$/i.test(p.color ?? '') ? '#' + p.color : '#f5c542';
  const title = (p.title ?? 'VERIFIED').slice(0, 12).toUpperCase();
  const sub = (p.sub ?? 'Quality checked').slice(0, 24);
  // Eight squares turned 11.25 degrees apart make a 32-point rosette; the ribbons are two tilted bars drawn underneath.
  const S = 480, OFF = (800 - S) / 2 - 30;
  let rosette = '';
  for (let k = 0; k < 8; k++) rosette += '<div class="sq" style="transform:rotate(' + (k * 11.25).toFixed(2) + 'deg)"></div>';
  const html =
    '<div class="c"><div class="rib" style="left:300px;transform:rotate(16deg)"></div><div class="rib" style="left:420px;transform:rotate(-16deg)"></div>' +
    rosette + '<div class="o"><div class="i"><div class="ck">&#10003;</div><div class="t">' + esc(title) + '</div><div class="s">' + esc(sub) + '</div></div></div></div>';
  const css =
    '.c{position:relative;box-sizing:border-box;width:100%;height:100%;background:radial-gradient(circle at 50% 35%,#1e2c4f,#0b1223 75%);overflow:hidden}' +
    '.rib{position:absolute;top:470px;width:84px;height:300px;background:linear-gradient(180deg,#3b6cf0,#2447b5)}' +
    '.sq{position:absolute;left:' + OFF + 'px;top:' + OFF + 'px;width:' + S + 'px;height:' + S + 'px;border-radius:26px;background:' + gold + '}' +
    '.o{position:absolute;left:' + (OFF + 50) + 'px;top:' + (OFF + 50) + 'px;width:' + (S - 100) + 'px;height:' + (S - 100) + 'px;box-sizing:border-box;border-radius:' + (S / 2) + 'px;background:#fff4cf;display:flex;align-items:center;justify-content:center}' +
    '.i{width:' + (S - 140) + 'px;height:' + (S - 140) + 'px;box-sizing:border-box;border-radius:' + (S / 2) + 'px;background:#14213f;border:6px solid ' + gold + ';display:flex;flex-direction:column;align-items:center;justify-content:center}' +
    '.ck{font-size:150px;font-weight:800;color:' + gold + ';line-height:1.05}' +
    '.t{font-size:44px;font-weight:800;letter-spacing:8px;color:#ffffff;margin-top:2px}' +
    '.s{font-size:22px;letter-spacing:3px;color:#aab6d6;margin-top:6px}';
  return ctx.render({ html, css, width: 800, height: 800 });
}
`;

export const BADGE_WORKERS: ExampleWorker[] = [
  {
    name: 'status-pill', title: 'Status pills', category: 'badge', tags: ['status', 'pill', 'badge'],
    description: 'A service list with coloured status pills: operational, degraded, down and maintenance. Four rows, each Name:state.',
    source: STATUS_PILL, params: { title: 'System status', svc1: 'API:operational', svc2: 'Website:degraded', svc3: 'Database:down', svc4: 'Search:maintenance' },
  },
  {
    name: 'version-badge', title: 'Version badges', category: 'badge', tags: ['badge', 'version', 'readme'],
    description: 'Shields-style two-part badges (grey label, coloured value) drawn big and crisp. Four badges, each label:value:hexcolor.',
    source: VERSION_BADGE, params: { b1: 'release:v2.4.1:2563eb', b2: 'build:passing:16a34a', b3: 'coverage:94%:0891b2', b4: 'node:>=20:7c3aed' },
  },
  {
    name: 'build-status', title: 'Build status card', category: 'badge', tags: ['ci', 'build', 'status'],
    description: 'A CI-style build card with a big status ring, branch, commit and job list. Set status to pass, fail or running.',
    source: BUILD_STATUS, params: { status: 'pass', branch: 'main', commit: 'a3f9c21', message: 'Fix flaky cache test', time: '2m 14s' },
  },
  {
    name: 'license-label', title: 'License label', category: 'badge', tags: ['license', 'label', 'opensource'],
    description: 'Your licence as a big green card with a tagline, plus outlined chips for other common open-source licences.',
    source: LICENSE_LABEL, params: { license: 'MIT', tagline: 'Free to use, copy and modify', others: 'Apache-2.0,BSD-3-Clause,ISC,MPL-2.0' },
  },
  {
    name: 'sticker-new', title: 'NEW sticker', category: 'badge', tags: ['sticker', 'label', 'square'],
    description: 'A tilted starburst sticker with a dashed inner ring and bold white text. Change the word, the sub-line and the colour.',
    source: STICKER_NEW, params: { text: 'NEW', sub: 'Just dropped', color: 'ff3d81' },
  },
  {
    name: 'seal-badge', title: 'Verified seal', category: 'badge', tags: ['seal', 'badge', 'verified'],
    description: 'A gold 32-point rosette seal with a check mark and ribbon tails on navy. Set the title, the sub-line and the gold.',
    source: SEAL_BADGE, params: { title: 'VERIFIED', sub: 'Quality checked', color: 'f5c542' },
  },
];
