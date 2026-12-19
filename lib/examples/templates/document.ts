import type { ExampleTemplate } from '../types.js';

// A fake barcode: thin dark bars of varying width separated by gaps (no real code is encoded).
const WIDTHS = [3, 6, 2, 4, 2, 6, 3, 2, 5, 3, 2, 4, 6, 2, 3, 5, 2, 2, 6, 3, 4, 2, 5, 3, 2, 6, 2, 4, 3, 2, 5, 2, 3, 6, 2, 4, 2, 3, 5, 2];
const BARCODE = WIDTHS.map((w, i) => `<div style="width:${w}px;height:100%;background:#111827;margin-right:${i % 3 === 0 ? 5 : 3}px"></div>`).join('');

export const DOCUMENT_TEMPLATES: ExampleTemplate[] = [
  {
    slug: 'invoice', title: 'Document: Invoice', category: 'document', width: 900, height: 1200, format: 'png',
    description: 'Clean portrait invoice with company header, bill-to block, four line items and a totals box. Change every name, row and amount in the variables.',
    css: `.pg{box-sizing:border-box;width:100%;height:100%;background:#ffffff;display:flex;flex-direction:column;padding:70px 72px;color:#1f2937}
.bar{height:10px;background:{{accent|#0ea5e9}};margin-bottom:44px;border-radius:5px}
.hd{display:flex;flex-direction:row;justify-content:space-between;align-items:flex-start}
.co{font-size:34px;font-weight:700;letter-spacing:-1px;color:#0f172a}
.coa{font-size:18px;color:#6b7280;margin-top:8px;line-height:1.5}
.inv{font-size:52px;font-weight:700;letter-spacing:4px;color:{{accent|#0ea5e9}};text-align:right}
.meta{display:flex;flex-direction:row;margin-top:50px;gap:40px}
.mb{display:flex;flex-direction:column;width:250px}
.lb{font-size:14px;font-weight:700;letter-spacing:3px;color:#9ca3af;text-transform:uppercase;margin-bottom:8px}
.vl{font-size:20px;color:#111827;line-height:1.45}
.th{display:flex;flex-direction:row;margin-top:56px;padding:14px 18px;background:#f1f5f9;border-radius:8px;font-size:14px;font-weight:700;letter-spacing:2px;color:#475569;text-transform:uppercase}
.r{display:flex;flex-direction:row;padding:22px 18px;border-bottom:2px solid #eef0f3;font-size:20px;color:#1f2937;align-items:center}
.c1{width:360px}.c2{width:90px;text-align:right}.c3{width:150px;text-align:right}.c4{width:150px;text-align:right}
.sub{font-size:15px;color:#9ca3af;margin-top:4px}
.tot{display:flex;flex-direction:column;align-self:flex-end;width:340px;margin-top:36px;gap:12px}
.tr{display:flex;flex-direction:row;justify-content:space-between;font-size:20px;color:#4b5563}
.gt{display:flex;flex-direction:row;justify-content:space-between;align-items:center;margin-top:8px;padding:18px 22px;background:{{accent|#0ea5e9}};border-radius:10px;color:#ffffff;font-size:24px;font-weight:700}
.ft{margin-top:auto;display:flex;flex-direction:row;justify-content:space-between;font-size:17px;color:#6b7280;border-top:2px solid #eef0f3;padding-top:24px}`,
    html: `<div class="pg"><div class="bar"></div>
<div class="hd"><div><div class="co">{{company|Harbor Lane Studio}}</div><div class="coa">{{company_addr|48 Mill Street, Suite 3}}<br>{{company_city|Portland, ME 04101}}</div></div><div class="inv">INVOICE</div></div>
<div class="meta"><div class="mb"><div class="lb">Billed to</div><div class="vl">{{client|Juniper & Finch Co.}}<br>{{client_addr|220 Orchard Way}}<br>{{client_city|Burlington, VT 05401}}</div></div>
<div class="mb"><div class="lb">Invoice no.</div><div class="vl">{{number|INV-2026-0142}}</div><div class="lb" style="margin-top:18px">Issued</div><div class="vl">{{date|Dec 19, 2026}}</div></div>
<div class="mb"><div class="lb">Due</div><div class="vl">{{due|Jan 18, 2027}}</div><div class="lb" style="margin-top:18px">Terms</div><div class="vl">{{terms|Net 30}}</div></div></div>
<div class="th"><div class="c1">Description</div><div class="c2">Qty</div><div class="c3">Rate</div><div class="c4">Amount</div></div>
<div class="r"><div class="c1">{{i1|Brand identity workshop}}<div class="sub">{{i1s|Two half-day sessions}}</div></div><div class="c2">{{q1|2}}</div><div class="c3">{{r1|600.00}}</div><div class="c4">{{a1|1,200.00}}</div></div>
<div class="r"><div class="c1">{{i2|Logo and wordmark}}<div class="sub">{{i2s|Three concepts, two rounds}}</div></div><div class="c2">{{q2|1}}</div><div class="c3">{{r2|1,800.00}}</div><div class="c4">{{a2|1,800.00}}</div></div>
<div class="r"><div class="c1">{{i3|Packaging illustrations}}<div class="sub">{{i3s|Set of six, print-ready}}</div></div><div class="c2">{{q3|6}}</div><div class="c3">{{r3|150.00}}</div><div class="c4">{{a3|900.00}}</div></div>
<div class="r"><div class="c1">{{i4|Style guide (PDF)}}<div class="sub">{{i4s|24 pages}}</div></div><div class="c2">{{q4|1}}</div><div class="c3">{{r4|450.00}}</div><div class="c4">{{a4|450.00}}</div></div>
<div class="tot"><div class="tr"><div>Subtotal</div><div>{{subtotal|4,350.00}}</div></div><div class="tr"><div>Tax ({{taxrate|6}}%)</div><div>{{tax|261.00}}</div></div><div class="gt"><div>Total due</div><div>{{total|4,611.00}}</div></div></div>
<div class="ft"><div>{{note|Thank you for your business. Please pay by bank transfer.}}</div><div>{{contact|hello@harborlane.example}}</div></div></div>`,
  },
  {
    slug: 'receipt', title: 'Document: Till receipt', category: 'document', width: 600, height: 1000, format: 'png',
    description: 'Narrow till-receipt look on a soft grey backdrop: store name, dashed separators, five items, totals and a thank-you line with a fake barcode.',
    css: `.bg{box-sizing:border-box;width:100%;height:100%;background:#e5e7eb;display:flex;flex-direction:column;align-items:center;padding:40px 0}
.p{box-sizing:border-box;width:480px;height:100%;background:#fffef9;padding:44px 40px;display:flex;flex-direction:column;color:#222222;box-shadow:0 10px 30px rgba(0,0,0,.18)}
.st{font-size:32px;font-weight:700;text-align:center;letter-spacing:3px;text-transform:uppercase}
.sa{font-size:16px;text-align:center;color:#555555;margin-top:8px;line-height:1.5}
.d{border-top:3px dashed #999999;margin:24px 0}
.m{display:flex;flex-direction:row;justify-content:space-between;font-size:16px;color:#444444;margin-bottom:6px}
.it{display:flex;flex-direction:row;justify-content:space-between;font-size:19px;margin-bottom:12px}
.tt{display:flex;flex-direction:row;justify-content:space-between;font-size:20px;margin-bottom:8px}
.gt{display:flex;flex-direction:row;justify-content:space-between;font-size:30px;font-weight:700;margin-top:6px}
.ty{font-size:20px;font-weight:700;text-align:center;margin-top:6px}
.sm{font-size:15px;text-align:center;color:#666666;margin-top:6px}
.bc{display:flex;flex-direction:row;height:70px;justify-content:center;margin-top:28px}`,
    html: `<div class="bg"><div class="p"><div class="st">{{store|Daily Grind Cafe}}</div><div class="sa">{{addr|12 Willow Court}}<br>{{hours|Open daily 7am - 6pm}}</div>
<div class="d"></div><div class="m"><div>{{date|2026-12-19 08:42}}</div><div>Order #{{order|0457}}</div></div><div class="m"><div>Cashier: {{cashier|Sam}}</div><div>Table {{table|6}}</div></div><div class="d"></div>
<div class="it"><div>{{i1|1 x Flat white}}</div><div>{{p1|3.80}}</div></div><div class="it"><div>{{i2|1 x Oat latte}}</div><div>{{p2|4.20}}</div></div><div class="it"><div>{{i3|2 x Almond croissant}}</div><div>{{p3|7.00}}</div></div><div class="it"><div>{{i4|1 x Blueberry muffin}}</div><div>{{p4|3.25}}</div></div><div class="it"><div>{{i5|1 x Sparkling water}}</div><div>{{p5|2.10}}</div></div>
<div class="d"></div><div class="tt"><div>Subtotal</div><div>{{sub|20.35}}</div></div><div class="tt"><div>Tax</div><div>{{tax|1.63}}</div></div><div class="gt"><div>TOTAL</div><div>{{total|21.98}}</div></div>
<div class="d"></div><div class="tt"><div>Paid by card</div><div>{{paid|21.98}}</div></div><div class="d"></div>
<div class="ty">{{thanks|THANK YOU! SEE YOU TOMORROW}}</div><div class="sm">{{foot|Keep this receipt for returns within 14 days}}</div>
<div class="bc">${BARCODE}</div></div></div>`,
  },
  {
    slug: 'event-ticket', title: 'Document: Event ticket', category: 'document', width: 1200, height: 450, format: 'png',
    description: 'Landscape concert-style ticket with a bold event name, date and seat details, a dashed tear-off line and a stub with a fake barcode.',
    css: `.bg{box-sizing:border-box;width:100%;height:100%;background:#0f172a;display:flex;flex-direction:row;padding:36px}
.main{box-sizing:border-box;width:800px;height:100%;background:linear-gradient(135deg,{{c1|#7c3aed}},{{c2|#db2777}});border-radius:24px 0 0 24px;padding:36px 44px;display:flex;flex-direction:column;justify-content:space-between;color:#ffffff}
.tag{font-size:20px;font-weight:700;letter-spacing:6px;opacity:.85;text-transform:uppercase}
.ev{font-size:76px;font-weight:700;line-height:.98;letter-spacing:-3px}
.ven{font-size:26px;opacity:.9;margin-top:10px}
.row{display:flex;flex-direction:row;gap:44px;margin-top:6px}
.k{font-size:14px;font-weight:700;letter-spacing:3px;opacity:.7;text-transform:uppercase}
.v{font-size:30px;font-weight:700;margin-top:4px}
.cut{width:4px;height:100%;background:repeating-linear-gradient(180deg,#94a3b8 0,#94a3b8 12px,#0f172a 12px,#0f172a 22px)}
.stub{box-sizing:border-box;width:324px;height:100%;background:#f8fafc;border-radius:0 24px 24px 0;padding:30px 30px;display:flex;flex-direction:column;justify-content:space-between;color:#0f172a}
.sk{font-size:13px;font-weight:700;letter-spacing:3px;color:#64748b;text-transform:uppercase}
.sv{font-size:30px;font-weight:700;margin-top:2px}
.bc{display:flex;flex-direction:row;height:90px}
.no{font-size:16px;color:#475569;letter-spacing:4px;text-align:center}`,
    html: `<div class="bg"><div class="main"><div><div class="tag">{{kind|Live in concert}}</div></div><div><div class="ev">{{event|Midnight Orchard Tour}}</div><div class="ven">{{venue|Riverside Hall, Brookford}}</div></div>
<div class="row"><div><div class="k">Date</div><div class="v">{{date|Sat 14 Mar 2027}}</div></div><div><div class="k">Doors</div><div class="v">{{doors|18:30}}</div></div><div><div class="k">Show</div><div class="v">{{show|20:00}}</div></div></div></div>
<div class="cut"></div>
<div class="stub"><div><div class="sk">Admit one</div><div class="sv">{{tier|General entry}}</div></div><div class="row" style="gap:30px"><div><div class="sk">Section</div><div class="sv">{{section|B}}</div></div><div><div class="sk">Row</div><div class="sv">{{seat_row|12}}</div></div><div><div class="sk">Seat</div><div class="sv">{{seat|24}}</div></div></div>
<div><div class="bc">${BARCODE}</div><div class="no">{{code|0042 7781 1903}}</div></div></div></div>`,
  },
  {
    slug: 'certificate', title: 'Document: Certificate of achievement', category: 'document', width: 1400, height: 1000, format: 'png',
    description: 'Formal landscape certificate with a double gold border, large recipient name, course line, signature lines and a round seal built from divs.',
    css: `.bg{box-sizing:border-box;width:100%;height:100%;background:#fbf7ec;padding:34px}
.o{box-sizing:border-box;width:100%;height:100%;border:8px solid {{gold|#b8892b}};padding:14px}
.i{box-sizing:border-box;width:100%;height:100%;border:3px solid {{gold|#b8892b}};display:flex;flex-direction:column;align-items:center;padding:56px 90px 44px;color:#2b2415}
.org{font-size:24px;font-weight:700;letter-spacing:8px;color:{{gold|#b8892b}};text-transform:uppercase}
.ttl{font-size:88px;font-weight:700;letter-spacing:-2px;margin-top:22px;color:#2b2415}
.sub{font-size:26px;letter-spacing:10px;color:#6b5d3a;margin-top:6px;text-transform:uppercase}
.pre{font-size:24px;color:#6b5d3a;margin-top:50px}
.nm{font-size:84px;font-weight:700;margin-top:14px;letter-spacing:-2px;color:{{ink|#1e3a5f}}}
.ln{width:640px;height:3px;background:{{gold|#b8892b}};margin-top:14px}
.dsc{font-size:26px;color:#4a3f27;text-align:center;line-height:1.5;margin-top:28px;max-width:900px}
.ft{display:flex;flex-direction:row;justify-content:space-between;align-items:flex-end;width:100%;margin-top:auto}
.sg{display:flex;flex-direction:column;align-items:center;width:300px}
.sl{width:300px;height:2px;background:#2b2415;margin-bottom:10px}
.sn{font-size:20px;font-weight:700}.sr{font-size:16px;color:#6b5d3a;margin-top:2px}
.seal{position:relative;width:150px;height:150px}
.s1{position:absolute;left:0;top:0;width:150px;height:150px;border-radius:75px;background:{{gold|#b8892b}}}
.s2{position:absolute;left:12px;top:12px;width:126px;height:126px;border-radius:63px;border:4px dashed #fbf7ec}
.s3{position:absolute;left:0;top:0;width:150px;height:150px;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fbf7ec}
.st{font-size:44px;font-weight:700;line-height:1}.sx{font-size:13px;font-weight:700;letter-spacing:3px;margin-top:4px}`,
    html: `<div class="bg"><div class="o"><div class="i"><div class="org">{{org|Northfield Learning Academy}}</div><div class="ttl">Certificate</div><div class="sub">of achievement</div>
<div class="pre">This certificate is proudly presented to</div><div class="nm">{{name|Amelia Hartwell}}</div><div class="ln"></div>
<div class="dsc">{{reason|for successfully completing the Practical Data Storytelling course with distinction, demonstrating curiosity, care and craft.}}</div>
<div class="ft"><div class="sg"><div class="sl"></div><div class="sn">{{signer1|Dr. Priya Raman}}</div><div class="sr">{{role1|Program Director}}</div></div>
<div class="seal"><div class="s1"></div><div class="s2"></div><div class="s3"><div class="st">◆</div><div class="sx">{{seal|AWARDED}}</div></div></div>
<div class="sg"><div class="sl"></div><div class="sn">{{date|December 19, 2026}}</div><div class="sr">Date of completion</div></div></div></div></div></div>`,
  },
  {
    slug: 'name-badge', title: 'Document: Conference name badge', category: 'document', width: 800, height: 1100, format: 'png',
    description: 'Portrait conference badge: event header, a huge first name, full name, organisation and role, plus a colored attendee-type band at the bottom.',
    css: `.bg{box-sizing:border-box;width:100%;height:100%;background:#ffffff;display:flex;flex-direction:column}
.hd{box-sizing:border-box;height:250px;background:{{dark|#0f172a}};color:#ffffff;display:flex;flex-direction:column;justify-content:center;padding:0 64px;position:relative}
.slot{position:absolute;left:300px;top:30px;width:200px;height:26px;border-radius:13px;background:#e2e8f0}
.ev{font-size:56px;font-weight:700;letter-spacing:-2px;margin-top:30px}
.yr{font-size:24px;letter-spacing:6px;color:{{accent|#f59e0b}};font-weight:700;margin-top:6px;text-transform:uppercase}
.mid{box-sizing:border-box;flex:1;display:flex;flex-direction:column;justify-content:center;padding:0 64px}
.hi{font-size:20px;font-weight:700;letter-spacing:6px;color:#94a3b8;text-transform:uppercase}
.fn{font-size:170px;font-weight:700;letter-spacing:-7px;line-height:1.02;color:#0f172a;margin-top:8px}
.ln{font-size:56px;font-weight:700;color:#334155;letter-spacing:-1px;margin-top:4px}
.rule{width:120px;height:8px;background:{{accent|#f59e0b}};margin:34px 0;border-radius:4px}
.org{font-size:38px;color:#0f172a;font-weight:700}
.rl{font-size:30px;color:#64748b;margin-top:6px}
.band{height:150px;background:{{accent|#f59e0b}};display:flex;flex-direction:row;align-items:center;justify-content:space-between;padding:0 64px;color:#0f172a}
.bt{font-size:62px;font-weight:700;letter-spacing:4px;text-transform:uppercase}
.bn{font-size:22px;font-weight:700;letter-spacing:2px;text-align:right}`,
    html: `<div class="bg"><div class="hd"><div class="slot"></div><div class="ev">{{event|Open Source Summit}}</div><div class="yr">{{year|Brookford  /  2027}}</div></div>
<div class="mid"><div class="hi">Hello, my name is</div><div class="fn">{{first|Jordan}}</div><div class="ln">{{last|Whitfield}}</div><div class="rule"></div><div class="org">{{org|Lantern Labs}}</div><div class="rl">{{role|Staff Engineer, Developer Tools}}</div></div>
<div class="band"><div class="bt">{{type|Speaker}}</div><div class="bn">{{extra|DAY 1 + 2 WORKSHOPS}}</div></div></div>`,
  },
  {
    slug: 'gift-card', title: 'Document: Gift card', category: 'document', width: 1200, height: 630, format: 'png',
    description: 'Generic gift voucher with a soft gradient, large amount, recipient and sender lines and a dashed code box (XXXX-XXXX style). No brand attached.',
    css: `.bg{box-sizing:border-box;position:relative;width:100%;height:100%;overflow:hidden;background:linear-gradient(135deg,{{c1|#0f766e}},{{c2|#134e4a}});color:#ffffff;padding:60px 72px;display:flex;flex-direction:column;justify-content:space-between}
.c1{position:absolute;right:-120px;top:-160px;width:560px;height:560px;border-radius:280px;background:rgba(255,255,255,.09)}
.c2{position:absolute;right:140px;bottom:-240px;width:480px;height:480px;border-radius:240px;background:rgba(255,255,255,.07)}
.top{position:relative;display:flex;flex-direction:row;justify-content:space-between;align-items:center}
.sh{font-size:30px;font-weight:700;letter-spacing:2px}
.gc{font-size:20px;font-weight:700;letter-spacing:8px;opacity:.8;text-transform:uppercase}
.mid{position:relative;display:flex;flex-direction:column}
.am{font-size:190px;font-weight:700;letter-spacing:-8px;line-height:1}
.ms{font-size:32px;opacity:.92;margin-top:6px}
.bot{position:relative;display:flex;flex-direction:row;justify-content:space-between;align-items:flex-end}
.w{font-size:18px;letter-spacing:3px;opacity:.7;text-transform:uppercase;font-weight:700}
.wv{font-size:28px;font-weight:700;margin-top:4px}
.code{padding:16px 30px;border:4px dashed rgba(255,255,255,.75);border-radius:16px;font-size:44px;font-weight:700;letter-spacing:8px}`,
    html: `<div class="bg"><div class="c1"></div><div class="c2"></div><div class="top"><div class="sh">{{shop|Sunny Side Market}}</div><div class="gc">Gift card</div></div>
<div class="mid"><div class="am">{{amount|$50}}</div><div class="ms">{{message|Happy birthday! Treat yourself to something nice.}}</div></div>
<div class="bot"><div><div class="w">To</div><div class="wv">{{to|Ruth}}</div><div class="w" style="margin-top:14px">From</div><div class="wv">{{from|Ben}}</div></div><div class="code">{{code|XXXX-XXXX}}</div></div></div>`,
  },
];
