import type { ExampleWorker } from '../types.js';

// All sources are String.raw with no backticks and no dollar-brace, so they embed safely (same rule as lib/workers/samples.ts).

const GAUGE_RING = String.raw`// Gauge ring: a score out of 100 drawn as a ring of tiny bars (the renderer has no conic-gradient or SVG).
//   GET /w/hcf/gauge-ring.png?label=Health+score&value=82&note=Up+6+this+week&color=2dd4bf
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const label = (p.label ?? 'Health score').slice(0, 28);
  const note = (p.note ?? 'Up 6 points this week').slice(0, 40);
  const value = Math.max(0, Math.min(100, Math.round(Number(p.value ?? 82)) || 0));
  const color = /^[0-9a-f]{6}$/i.test(p.color ?? '') ? '#' + p.color : '#2dd4bf';
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');

  // Each bar sits at the top of a square that is rotated around the ring's centre: 120 of them make a smooth circle.
  const SIZE = 400, THICK = 40, STEPS = 120;
  const barW = Math.ceil((Math.PI * SIZE) / STEPS * 1.5);
  const bars = (from: number, to: number, fill: string) => {
    let out = '';
    for (let i = 0; i <= STEPS; i++) {
      const deg = from + ((to - from) * i) / STEPS;
      out += '<div class="sq" style="transform:rotate(' + deg.toFixed(2) + 'deg)"><div class="bar" style="width:' + barW + 'px;background:' + fill + '"></div></div>';
    }
    return out;
  };
  const end = (value / 100) * 360;
  const track = bars(0, 360, '#262b3a');
  const arc = value > 0 ? bars(0, end, color) : '';

  const html =
    '<div class="page">' +
      '<div class="left"><div class="chip">' + esc(label) + '</div><div class="note">' + esc(note) + '</div></div>' +
      '<div class="ring">' + track + arc +
        '<div class="mid"><div class="num">' + value + '</div><div class="of">out of 100</div></div></div>' +
    '</div>';
  const css =
    '.page{box-sizing:border-box;width:100%;height:100%;display:flex;flex-direction:row;align-items:center;justify-content:space-between;padding:0 110px;background:linear-gradient(135deg,#12151f,#0a0c12)}' +
    '.left{display:flex;flex-direction:column;max-width:520px}' +
    '.chip{font-size:64px;font-weight:800;color:#ffffff;letter-spacing:-2px;line-height:1.05}' +
    '.note{margin-top:22px;font-size:34px;color:' + color + ';font-weight:700}' +
    '.ring{position:relative;width:' + SIZE + 'px;height:' + SIZE + 'px}' +
    '.sq{position:absolute;left:0;top:0;width:' + SIZE + 'px;height:' + SIZE + 'px;display:flex;flex-direction:row;justify-content:center}' +
    '.bar{height:' + THICK + 'px}' +
    '.mid{position:absolute;left:0;top:0;width:' + SIZE + 'px;height:' + SIZE + 'px;display:flex;flex-direction:column;align-items:center;justify-content:center}' +
    '.num{font-size:150px;font-weight:800;color:#ffffff;letter-spacing:-6px;line-height:1}' +
    '.of{font-size:26px;color:#6f7690;letter-spacing:3px;margin-top:6px}';
  return ctx.render({ html, css, width: 1200, height: 630 });
}
`;

export const STAT_WORKERS: ExampleWorker[] = [
  {
    name: 'gauge-ring', title: 'Gauge ring', category: 'stat', tags: ['gauge', 'score', 'dashboard'],
    description: 'A score out of 100 as a big glowing ring with a headline and a note. Pure divs: 120 tiny rotated bars make the circle.',
    source: GAUGE_RING, params: { label: 'Health score', value: '82', note: 'Up 6 points this week', color: '2dd4bf' },
  },
];
