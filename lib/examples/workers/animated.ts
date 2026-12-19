import type { ExampleWorker } from '../types.js';

const PULSE_RINGS = String.raw`// Pulse rings: three rings that expand and fade, looping forever. GET /w/hcf/pulse-rings.gif (or .mp4) ?color=38bdf8&label=Listening
export default async function (ctx: Ctx): Promise<Result> {
  const p = ctx.params;
  const color = /^[0-9a-f]{6}$/i.test(p.color ?? '') ? '#' + p.color : '#38bdf8';
  const label = (p.label ?? 'Listening').slice(0, 20);
  const esc = (s: string) => s.replace(/[&<>"'{}]/g, (c) => '&#' + c.charCodeAt(0) + ';');

  // {{ ... }} is filled per frame by the renderer: t runs 0..1 over the loop. (t+k)%1 staggers the rings, so frame 1 follows the last frame.
  const S = 400, R0 = 60, R1 = 340;
  let rings = '';
  for (let k = 0; k < 3; k++) {
    const ph = '((t+' + (k / 3).toFixed(3) + ')%1)';
    const size = '(' + R0 + '+' + ph + '*' + (R1 - R0) + ')';
    rings += '<div class="r" style="width:{{ ' + size + ' }}px;height:{{ ' + size + ' }}px;left:{{ ' + S / 2 + '-' + size + '/2 }}px;top:{{ ' + S / 2 + '-' + size + '/2 }}px;opacity:{{ 0.9-' + ph + '*0.9 }}"></div>';
  }
  const html = '<div class="s">' + rings + '<div class="dot"></div><div class="lab">' + esc(label) + '</div></div>';
  const css =
    '.s{position:relative;width:100%;height:100%;overflow:hidden;background:linear-gradient(160deg,#0b1020,#111a35)}' +
    '.r{position:absolute;border-radius:999px;border:6px solid ' + color + '}' +
    '.dot{position:absolute;left:' + (S / 2 - 30) + 'px;top:' + (S / 2 - 30) + 'px;width:60px;height:60px;border-radius:30px;background:' + color + ';box-shadow:0 0 40px ' + color + '}' +
    '.lab{position:absolute;left:0;top:' + (S - 54) + 'px;width:' + S + 'px;text-align:center;font-size:22px;letter-spacing:6px;color:#9fb3d9;text-transform:uppercase}';
  const fps = 15, secs = 2;
  return ctx.render({ html, css, width: S, height: S, format: ctx.format === 'mp4' ? 'mp4' : 'gif', fps, duration: secs, frameCount: fps * secs });
}
`;

export const ANIMATED_WORKERS: ExampleWorker[] = [
  {
    name: 'pulse-rings', title: 'Pulse rings', category: 'animated', tags: ['animation', 'gif', 'loader'],
    description: 'Three rings expand and fade around a glowing dot: a seamless 2-second loop as GIF or MP4. Pick the colour and label.',
    source: PULSE_RINGS, params: { color: '38bdf8', label: 'Listening' },
  },
];
