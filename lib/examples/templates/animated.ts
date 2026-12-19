import type { ExampleTemplate } from '../types.js';

export const ANIMATED_TEMPLATES: ExampleTemplate[] = [
  {
    slug: 'anim-sweep-title', title: 'Animated: Gradient sweep title', category: 'animated', width: 480, height: 270, format: 'gif', duration: 2, fps: 12,
    description: 'A bold title with a light band sweeping across it, looping forever. Edit the words and the two colours.',
    css: `.a{box-sizing:border-box;position:relative;width:100%;height:100%;overflow:hidden;background:linear-gradient(135deg,{{c1|#1e1b4b}},{{c2|#4c1d95}});display:flex;flex-direction:column;align-items:center;justify-content:center}
.t{font-size:64px;font-weight:800;color:#fff;letter-spacing:-2px}
.s{margin-top:8px;font-size:22px;color:#c4b5fd;letter-spacing:6px}
.band{position:absolute;top:-40px;width:90px;height:360px;background:rgba(255,255,255,.22);transform:rotate(18deg);left:{{ -200+t*880 }}px}`,
    html: `<div class="a"><div class="t">{{title|Big Launch}}</div><div class="s">{{sub|COMING SOON}}</div><div class="band"></div></div>`,
  },
];
