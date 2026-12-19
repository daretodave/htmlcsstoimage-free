/** The home page's social preview card (1200x630). `total` = renders served so far; null hides the counter. */
export function ogHtml(total: number | null): string {
  const n = total == null ? '' : total >= 1_000_000 ? (total / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M' : total.toLocaleString('en-US');
  const counter = total == null ? '' : `<div class="pill"><div class="dot"></div><div class="live">LIVE</div><div class="n">${n}</div><div class="l">renders served to everyone</div></div>`;
  return `<style>
.root{display:flex;flex-direction:column;height:100%;padding:64px;background:linear-gradient(135deg,#0e0f13 0%,#1d1033 55%,#3b1a5e 100%);color:#fff;position:relative}
.top{display:flex;align-items:center}.logo{display:flex;font-size:30px;font-weight:700;background:linear-gradient(135deg,#ff7a59,#7c3aed);padding:10px 20px;border-radius:14px}
.brand{display:flex;font-size:30px;font-weight:700;margin-left:18px;opacity:.9}
.mid{display:flex;flex-direction:column;margin-top:auto}.eyebrow{display:flex;font-size:30px;color:#ff7a59;font-weight:700;letter-spacing:6px}
.h{display:flex;font-size:104px;font-weight:700;line-height:1;letter-spacing:-4px;margin-top:14px}.h2{display:flex;font-size:104px;font-weight:700;line-height:1.05;letter-spacing:-4px}
.free{display:flex;position:absolute;top:56px;right:64px;font-size:84px;font-weight:700;background:#fff;color:#7c3aed;padding:2px 26px 12px;border-radius:18px;transform:rotate(-5deg)}
.row{display:flex;align-items:center;margin-top:30px}.tag{display:flex;font-size:28px;opacity:.78}
.pill{display:flex;align-items:center;margin-left:auto;padding:14px 26px 14px 22px;border-radius:999px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18)}
.dot{display:flex;width:14px;height:14px;border-radius:999px;background:#34d399}.live{display:flex;margin-left:10px;font-size:20px;font-weight:700;letter-spacing:4px;color:#34d399}
.n{display:flex;margin-left:18px;font-size:54px;font-weight:800;letter-spacing:-2px}.l{display:flex;margin-left:14px;font-size:22px;opacity:.7;max-width:150px;line-height:1.15}
</style>
<div class="root">
  <div class="top"><div class="logo">&lt;/&gt;</div><div class="brand">htmlcsstoimage.app</div></div>
  <div class="mid">
    <div class="eyebrow">FREE IN. FREE OUT.</div>
    <div class="h">Images. GIFs. Video.</div>
    <div class="h2">at <span style="color:#ff7a59;margin-left:26px">$0.00</span></div>
    <div class="row"><div class="tag">HTML &amp; CSS in. PNG, GIF, MP4 out.</div>${counter}</div>
  </div>
  <div class="free">Free</div>
</div>`;
}
