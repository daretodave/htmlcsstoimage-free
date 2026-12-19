/** The dancing Sumi mascot as a self-contained animated SVG with live numbers (works inside <img>, so GitHub READMEs can show it). */
const nf = (n: number) => Math.round(n).toLocaleString('en-US');
export function humanDuration(ms: number): string {
  const s = ms / 1000;
  if (ms < 1000) return Math.round(ms) + ' ms';
  if (s < 60) return s.toFixed(1) + ' s';
  const m = Math.floor(s / 60);
  if (m < 60) return m + ' min ' + Math.floor(s % 60) + ' s';
  const h = Math.floor(m / 60);
  if (h < 24) return h + ' h ' + (m % 60) + ' min';
  const d = Math.floor(h / 24);
  if (d < 30) return d + ' d ' + (h % 24) + ' h';
  if (d < 365) return Math.floor(d / 30) + ' mo ' + (d % 30) + ' d';
  return Math.floor(d / 365) + ' y ' + Math.floor((d % 365) / 30) + ' mo';
}

export function avatarSvg(renders: number | null, ms: number | null): string {
  const r = renders == null ? '…' : nf(renders), t = ms == null ? '…' : nf(ms), h = ms == null ? '' : humanDuration(ms);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 220" width="560" height="220" role="img" aria-label="Sumi dancing. ${r} renders served, ${t} ms spent rendering.">
<title>Sumi: ${r} renders, ${t} ms of rendering time</title>
<defs>
<radialGradient id="ink" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#3a3d4a"/><stop offset=".5" stop-color="#14151a"/><stop offset="1" stop-color="#07080b"/></radialGradient>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#171822"/><stop offset="1" stop-color="#0d0e13"/></linearGradient>
<linearGradient id="hot" x1="0" x2="1"><stop offset="0" stop-color="#ff7a59"/><stop offset="1" stop-color="#a78bfa"/></linearGradient>
</defs>
<style>
.dance{transform-box:fill-box;transform-origin:50% 100%;animation:bop .8s ease-in-out infinite}
.sway{transform-box:fill-box;transform-origin:50% 100%;animation:sway 1.6s ease-in-out infinite}
.armL{transform-box:fill-box;transform-origin:100% 100%;animation:wl .8s ease-in-out infinite}
.armR{transform-box:fill-box;transform-origin:0% 100%;animation:wr .8s ease-in-out infinite}
.legL{transform-box:fill-box;transform-origin:50% 0%;animation:kl .8s ease-in-out infinite}
.legR{transform-box:fill-box;transform-origin:50% 0%;animation:kr .8s ease-in-out infinite}
.eye{transform-box:fill-box;transform-origin:50% 50%;animation:blink 4s infinite}
.shadow{transform-box:fill-box;transform-origin:50% 50%;animation:sh .8s ease-in-out infinite}
.n1,.n2,.n3{animation:note 2.4s ease-in infinite;opacity:0}.n2{animation-delay:.8s}.n3{animation-delay:1.6s}
.live{animation:pulse 1.6s ease-in-out infinite}
.bar{transform-box:fill-box;transform-origin:50% 100%;animation:eq .9s ease-in-out infinite}.bar:nth-child(2){animation-delay:.15s}.bar:nth-child(3){animation-delay:.3s}.bar:nth-child(4){animation-delay:.45s}.bar:nth-child(5){animation-delay:.6s}
@keyframes bop{0%,100%{transform:translateY(0) scale(1.04,.94)}50%{transform:translateY(-16px) scale(.96,1.05)}}
@keyframes sway{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(7deg)}}
@keyframes wl{0%,100%{transform:rotate(25deg)}50%{transform:rotate(-70deg)}}
@keyframes wr{0%,100%{transform:rotate(-70deg)}50%{transform:rotate(25deg)}}
@keyframes kl{0%,100%{transform:rotate(14deg)}50%{transform:rotate(-16deg)}}
@keyframes kr{0%,100%{transform:rotate(-16deg)}50%{transform:rotate(14deg)}}
@keyframes blink{0%,92%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}
@keyframes sh{0%,100%{transform:scale(1);opacity:.45}50%{transform:scale(.7);opacity:.22}}
@keyframes note{0%{transform:translate(0,0);opacity:0}15%{opacity:1}100%{transform:translate(26px,-70px);opacity:0}}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.25}}
@keyframes eq{0%,100%{transform:scaleY(.35)}50%{transform:scaleY(1)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="560" height="220" rx="22" fill="url(#bg)"/>
<rect x=".5" y=".5" width="559" height="219" rx="21.5" fill="none" stroke="#2a2d3a"/>
<ellipse class="shadow" cx="110" cy="196" rx="44" ry="7" fill="#000"/>
<g transform="translate(14,12) scale(.74)">
 <g class="sway"><g class="dance">
  <g class="legL"><path d="M104 205l-10 20" stroke="#5b6075" stroke-width="12" stroke-linecap="round" fill="none"/></g>
  <g class="legR"><path d="M138 205l10 20" stroke="#5b6075" stroke-width="12" stroke-linecap="round" fill="none"/></g>
  <g class="armL"><path d="M58 150l-38 -8" stroke="#5b6075" stroke-width="11" stroke-linecap="round" fill="none"/></g>
  <g class="armR"><path d="M184 150l38 -8" stroke="#5b6075" stroke-width="11" stroke-linecap="round" fill="none"/></g>
  <path d="M120 14C108 40 46 104 46 150a74 74 0 0 0 148 0c0-46-62-110-74-136z" fill="url(#ink)"/>
  <path d="M82 78c-14 22-24 40-26 60" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="9" stroke-linecap="round"/>
  <g class="eye"><ellipse cx="96" cy="150" rx="15" ry="19" fill="#fff"/><circle cx="100" cy="154" r="9" fill="#14151a"/><circle cx="103" cy="150" r="3.4" fill="#fff"/></g>
  <g class="eye"><ellipse cx="146" cy="150" rx="15" ry="19" fill="#fff"/><circle cx="142" cy="154" r="9" fill="#14151a"/><circle cx="145" cy="150" r="3.4" fill="#fff"/></g>
  <ellipse cx="74" cy="176" rx="9" ry="5.5" fill="#ff7a8a" opacity=".55"/><ellipse cx="168" cy="176" rx="9" ry="5.5" fill="#ff7a8a" opacity=".55"/>
  <path d="M104 178q17 22 34 0z" fill="#fff"/>
 </g></g>
</g>
<g fill="#ff7a59" font-family="Georgia,serif" font-weight="700"><text class="n1" x="170" y="86" font-size="26">♪</text><text class="n2" x="40" y="70" font-size="22" fill="#a78bfa">♫</text><text class="n3" x="176" y="110" font-size="20" fill="#34d399">♪</text></g>
<g font-family="Inter,Segoe UI,system-ui,-apple-system,sans-serif">
 <circle class="live" cx="248" cy="46" r="6" fill="#4ade80"/>
 <text x="262" y="52" font-size="15" font-weight="800" letter-spacing="2.2" fill="#4ade80">LIVE · SUMI</text>
 <text x="246" y="104" font-size="50" font-weight="800" fill="#fff" letter-spacing="-1">${r}</text>
 <text x="248" y="128" font-size="17" font-weight="600" fill="#e2e8f5">renders served to everyone</text>
 <text x="246" y="170" font-size="38" font-weight="800" fill="#ff9a7d" letter-spacing="-.5">${t} ms</text>
 <text x="248" y="194" font-size="17" font-weight="600" fill="#e2e8f5">spent rendering${h ? ' · ' + h : ''}</text>
</g>
<g fill="url(#hot)"><rect class="bar" x="500" y="34" width="6" height="22" rx="3"/><rect class="bar" x="510" y="34" width="6" height="22" rx="3"/><rect class="bar" x="520" y="34" width="6" height="22" rx="3"/><rect class="bar" x="530" y="34" width="6" height="22" rx="3"/><rect class="bar" x="540" y="34" width="6" height="22" rx="3"/></g>
</svg>`;
}
