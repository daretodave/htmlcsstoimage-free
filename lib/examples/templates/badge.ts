import type { ExampleTemplate } from '../types.js';

export const BADGE_TEMPLATES: ExampleTemplate[] = [
  {
    slug: 'sticker-round', title: 'Badge: Round sticker', category: 'badge', width: 600, height: 600, format: 'png',
    description: 'Round die-cut style sticker with a thick ring border, a dashed inner ring, a big word and a small slogan. Swap the colors for any theme.',
    css: `.w{box-sizing:border-box;width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:#f1f5f9}
.o{box-sizing:border-box;width:520px;height:520px;border-radius:260px;background:#ffffff;padding:14px;box-shadow:0 14px 30px rgba(15,23,42,.25)}
.a{box-sizing:border-box;width:100%;height:100%;border-radius:246px;background:{{bg|#fb7185}};border:10px solid {{ink|#4c0519}};padding:20px}
.b{box-sizing:border-box;width:100%;height:100%;border-radius:216px;border:4px dashed {{ink|#4c0519}};display:flex;flex-direction:column;align-items:center;justify-content:center}
.t{font-size:34px;font-weight:700;letter-spacing:8px;color:{{ink|#4c0519}};text-transform:uppercase}
.m{font-size:104px;font-weight:700;letter-spacing:-5px;line-height:1;color:#ffffff;margin:10px 0;text-shadow:0 5px 0 {{ink|#4c0519}}}
.s{font-size:26px;font-weight:700;color:{{ink|#4c0519}};letter-spacing:1px}`,
    html: `<div class="w"><div class="o"><div class="a"><div class="b"><div class="t">{{top|Team}}</div><div class="m">{{word|Ship it}}</div><div class="s">{{slogan|small steps, every day}}</div></div></div></div></div>`,
  },
  {
    slug: 'ribbon-label', title: 'Badge: Ribbon label', category: 'badge', width: 800, height: 300, format: 'png',
    description: 'Horizontal ribbon label with swallow-tail ends made from rotated squares, a main title and a small subtitle strip. Good for headings and product tags.',
    css: `.w{box-sizing:border-box;position:relative;width:100%;height:100%;background:#fff7ed;overflow:hidden}
.back{position:absolute;top:150px;width:150px;height:90px;background:{{dark|#9a3412}}}
.bl{left:44px}.br{right:44px}
.nl{position:absolute;left:19px;top:166px;width:62px;height:62px;background:#fff7ed;transform:rotate(45deg)}
.nr{position:absolute;right:19px;top:166px;width:62px;height:62px;background:#fff7ed;transform:rotate(45deg)}
.main{position:absolute;left:100px;top:70px;width:600px;height:130px;background:{{main|#ea580c}};display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 6px 0 rgba(0,0,0,.12)}
.t{font-size:64px;font-weight:700;color:#ffffff;letter-spacing:-1px;line-height:1}
.s{position:absolute;left:230px;top:200px;width:340px;height:44px;background:{{dark|#9a3412}};display:flex;align-items:center;justify-content:center;color:#ffedd5;font-size:20px;font-weight:700;letter-spacing:4px;text-transform:uppercase}`,
    html: `<div class="w"><div class="back bl"></div><div class="back br"></div><div class="nl"></div><div class="nr"></div><div class="main"><div class="t">{{title|Best Seller}}</div></div><div class="s">{{sub|Since 2019}}</div></div>`,
  },
  {
    slug: 'stamp-approved', title: 'Badge: Rubber stamp', category: 'badge', width: 600, height: 400, format: 'png',
    description: 'Rubber-stamp look: red double-bordered text tilted at minus eight degrees with a small date line. Change the word and the ink color.',
    css: `.w{box-sizing:border-box;width:100%;height:100%;background:#ffffff;display:flex;align-items:center;justify-content:center}
.s{box-sizing:border-box;display:flex;flex-direction:column;align-items:center;padding:12px 26px 14px;border:8px solid {{ink|#dc2626}};border-radius:16px;opacity:.85;transform:rotate(-8deg)}
.in{box-sizing:border-box;display:flex;flex-direction:column;align-items:center;padding:6px 24px 8px;border:3px solid {{ink|#dc2626}};border-radius:8px}
.t{font-size:62px;font-weight:700;letter-spacing:4px;color:{{ink|#dc2626}};line-height:1.05;text-transform:uppercase}
.d{font-size:20px;font-weight:700;letter-spacing:4px;color:{{ink|#dc2626}};text-transform:uppercase}`,
    html: `<div class="w"><div class="s"><div class="in"><div class="t">{{word|APPROVED}}</div></div><div class="d" style="margin-top:8px">Reviewed {{when|19 DEC 2026}}</div></div></div>`,
  },
  {
    slug: 'pill-labels', title: 'Badge: Status pill set', category: 'badge', width: 1000, height: 300, format: 'png',
    description: 'A row of five colorful rounded pills with dots for status or skill labels: soft tinted backgrounds, dark readable text. Edit every label.',
    css: `.w{box-sizing:border-box;width:100%;height:100%;background:#ffffff;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:26px}
.row{display:flex;flex-direction:row;gap:20px}
.p{display:flex;flex-direction:row;align-items:center;gap:14px;padding:16px 34px 16px 26px;border-radius:44px;font-size:38px;font-weight:700}
.d{width:20px;height:20px;border-radius:10px}
.g{background:#dcfce7;color:#14532d}.g .d{background:#16a34a}
.b{background:#dbeafe;color:#1e3a8a}.b .d{background:#2563eb}
.y{background:#fef9c3;color:#713f12}.y .d{background:#eab308}
.r{background:#fee2e2;color:#7f1d1d}.r .d{background:#dc2626}
.v{background:#ede9fe;color:#4c1d95}.v .d{background:#7c3aed}`,
    html: `<div class="w"><div class="row"><div class="p g"><div class="d"></div>{{l1|Active}}</div><div class="p b"><div class="d"></div>{{l2|In review}}</div><div class="p y"><div class="d"></div>{{l3|Paused}}</div></div><div class="row"><div class="p r"><div class="d"></div>{{l4|Blocked}}</div><div class="p v"><div class="d"></div>{{l5|Beta}}</div></div></div>`,
  },
];
