// Corpus for the fidelity check against the previous JS SVG pipeline.
// test/baseline/*.png were produced by scripts/baseline-capture.mjs on the last commit of that pipeline (see test/baseline/README.txt).
import { cases as base } from './browser-corpus.mjs';

const PX = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

export const TEXT_HEAVY = {
  name: 'text-heavy', width: 720,
  css: '.a{padding:32px;background:#fff;color:#1f2937}.a h2{font-size:30px;margin:0 0 12px;color:#111827}.a p{font-size:17px;line-height:1.55;margin:0 0 12px}.a .meta{font-size:13px;color:#6b7280;font-weight:700}',
  html: '<div class="a"><div class="meta">ENGINEERING / 6 MIN READ</div><h2>Why we stopped shipping a headless browser</h2><p>Rendering an image from HTML sounds simple until you count the moving parts: a browser binary, a font stack, a sandbox, a process pool and a queue that backs up the moment a launch day brings traffic. Every one of them can fail in a different way, at a different time of night.</p><p>The alternative is a renderer that understands only the subset of CSS that cards, banners and charts need, and does it in a few milliseconds, in-process, with deterministic output. That trade is what this project is about: <b>less web platform, far more predictable images</b>, and an <em>honest</em> list of what is unsupported.</p><p>Numbers, symbols and punctuation matter too: 1,234,567.89 &mdash; (a, b, c) &amp; [x] / y &copy; 2026 &ndash; &quot;quoted&quot; text with a long-hyphenated-compound-word to see where the wrap lands.</p></div>',
};

// A tiny deterministic PNG used as the link card hero (rendered with the data-URI path, no network).
export const LINK_INFO = {
  url: 'https://example.com/post', host: 'example.com',
  title: 'How we cut build times by 80% with a smarter cache',
  description: 'A practical guide to content-addressed caching, remote execution and the three mistakes that cost us a week.',
  site: 'Example Engineering', image: PX, icon: PX, color: '#0ea5e9',
};

export const GIF_CASE = {
  name: 'gif-spin', format: 'gif', width: 300, height: 170, frameCount: 8, fps: 10, background: '#ffffff',
  html: '<div class="s"><div class="orb"></div><div class="l">{{ round(t*100) }}%</div></div>',
  css: '.s{height:100%;align-items:center;justify-content:center;background:#0e0f13;color:#fff}.orb{width:{{ 40+t*60 }}px;height:{{ 40+t*60 }}px;border-radius:{{ 6+t*30 }}px;background:linear-gradient(135deg,#ff7a59,#7c3aed)}.l{margin-top:14px;font-size:24px;font-weight:700}',
};

export const pngCases = [...base, TEXT_HEAVY];
