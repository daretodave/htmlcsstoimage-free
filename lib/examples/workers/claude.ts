import type { ExampleWorker } from '../types.js';

// Five workers that make ONE ctx.claude call, ask for a rigid KEY: value format, parse it defensively and still draw a good card when Claude fails
// or answers with junk. All are meant to be deployed with cache = input (the same input gives the same image and spends no more Claude calls).

const FORTUNE_COOKIE = String.raw`// Fortune cookie: Claude writes a short, kind fortune about a theme; the card shows it with lucky numbers and a cookie.
// Settings: cache = input (same input, same image: no extra Claude calls)
//   GET /w/hcf/fortune-cookie.png?theme=learning+something+new
export default async function (ctx: Ctx): Promise<Result> {
  const theme = (ctx.params.theme ?? 'learning something new').trim().slice(0, 60) || 'learning something new';
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  // keep plain Latin text only (the bundled font has no emoji) and drop markdown marks
  const clean = (s: string) => s.replace(/[*_\u0060#>]/g, '').replace(/[^\x20-\x7E\u00A0-\u024F\u2018-\u201D\u2013\u2014\u2026]/g, '').replace(/\s+/g, ' ').trim();

  let answer = '';
  try {
    answer = await ctx.claude(
      'Write a fortune-cookie fortune about: ' + theme + '\n' +
      'Reply with exactly these 3 lines and nothing else:\n' +
      'FORTUNE: one gentle, witty sentence, under 90 characters\n' +
      'NUMBERS: six different lucky numbers from 1 to 60, separated by spaces\n' +
      'WORD: one lucky word',
      { maxTokens: 120, system: 'Be warm, playful and kind. Plain ASCII text only, no markdown, no quotation marks.' });
  } catch (e) { ctx.log('claude unavailable, using the built-in fortune'); }

  const pick = (k: string) => clean(((answer.match(new RegExp('^\\s*' + k + '\\s*:\\s*(.+)$', 'mi')) ?? [])[1] ?? ''));
  let fortune = pick('FORTUNE').replace(/^"|"$/g, '').slice(0, 100);
  if (fortune.length < 8) fortune = 'A small step taken today will feel like a leap next week.';
  let nums = (pick('NUMBERS').match(/\b([1-9]|[1-5]\d|60)\b/g) ?? []).filter((n, i, a) => a.indexOf(n) === i).slice(0, 6);
  if (nums.length < 6) nums = ['7', '14', '21', '28', '35', '42'];
  const word = (pick('WORD').split(' ')[0] ?? '').replace(/[^A-Za-z-]/g, '').slice(0, 14) || 'Courage';
  ctx.log('fortune:', fortune, nums.join(','), word);

  // the cookie is two tilted ovals; the paper strip slides out of it
  const html =
    '<div class="c"><div class="cookie"><div class="ov a"></div><div class="ov b"></div></div>' +
    '<div class="paper"><div class="lbl">YOUR FORTUNE</div><div class="ft">' + esc(fortune) + '</div>' +
    '<div class="row"><div class="lk">Lucky numbers</div>' + nums.map((n) => '<div class="n">' + n + '</div>').join('') + '</div>' +
    '<div class="wd">Lucky word: <b>' + esc(word) + '</b></div></div></div>';
  const css =
    '.c{position:relative;width:100%;height:100%;overflow:hidden;background:linear-gradient(150deg,#fff0cf,#f7c46a)}' +
    '.cookie{position:absolute;left:800px;top:300px;width:420px;height:240px}' +
    '.ov{position:absolute;width:300px;height:190px;border-radius:95px;background:linear-gradient(160deg,#f2b85a,#d9902f);box-shadow:0 14px 30px rgba(120,70,10,.35)}' +
    '.a{left:0;top:20px;transform:rotate(-18deg)}.b{left:110px;top:40px;transform:rotate(22deg);background:linear-gradient(160deg,#e9a84a,#c98128)}' +
    '.paper{position:absolute;left:70px;top:90px;width:760px;box-sizing:border-box;padding:44px 56px;border-radius:12px;background:#fffdf7;box-shadow:0 18px 40px rgba(120,70,10,.25);transform:rotate(-2deg);display:flex;flex-direction:column;border-top:10px solid #d6453d}' +
    '.lbl{font-size:22px;font-weight:700;letter-spacing:7px;color:#b88a3e}' +
    '.ft{font-size:50px;font-weight:800;line-height:1.14;letter-spacing:-1px;color:#3b2a14;margin:18px 0 28px}' +
    '.row{display:flex;flex-direction:row;align-items:center;gap:12px}.lk{font-size:24px;color:#7a6a52;margin-right:8px}' +
    '.n{font-size:30px;font-weight:800;color:#8a4b10;background:#fdebc4;padding:6px 14px;border-radius:12px}' +
    '.wd{font-size:26px;color:#7a6a52;margin-top:20px}.wd b{color:#d6453d}';
  return ctx.render({ html, css, width: 1200, height: 630 });
}
`;

const HAIKU_POSTER = String.raw`// Haiku poster: Claude writes a 5-7-5 haiku about a topic; a calm, minimal poster with a soft sun in a colour that fits the mood.
// Settings: cache = input (same input, same image: no extra Claude calls)
//   GET /w/hcf/haiku-poster.png?topic=morning+fog
export default async function (ctx: Ctx): Promise<Result> {
  const topic = (ctx.params.topic ?? 'morning fog').trim().slice(0, 50) || 'morning fog';
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const clean = (s: string) => s.replace(/[*_\u0060#>]/g, '').replace(/[^\x20-\x7E\u00A0-\u024F\u2018-\u201D\u2013\u2014\u2026]/g, '').replace(/\s+/g, ' ').trim();

  let answer = '';
  try {
    answer = await ctx.claude(
      'Write a gentle haiku (5-7-5 syllables) about: ' + topic + '\n' +
      'Reply with exactly these 4 lines and nothing else:\nLINE1: first line\nLINE2: second line\nLINE3: third line\nACCENT: #rrggbb a soft pastel colour that matches the mood',
      { maxTokens: 120, system: 'You are a quiet, kind poet. Plain ASCII text only, no markdown, no quotation marks, no titles.' });
  } catch (e) { ctx.log('claude unavailable, using the built-in haiku'); }

  const pick = (k: string) => clean(((answer.match(new RegExp('^\\s*' + k + '\\s*:\\s*(.+)$', 'mi')) ?? [])[1] ?? ''));
  let lines = ['LINE1', 'LINE2', 'LINE3'].map((k) => pick(k).slice(0, 40));
  if (lines.some((l) => l.length < 3)) lines = ['Soft fog on the hills', 'a heron stands very still', 'the whole valley breathes'];
  const accent = /^#[0-9a-f]{6}$/i.test(pick('ACCENT')) ? pick('ACCENT') : '#f4b6a0';
  ctx.log('haiku:', lines.join(' / '), accent);

  const html =
    '<div class="p"><div class="sun"></div><div class="mid">' +
    lines.map((l, i) => '<div class="l" style="margin-left:' + i * 24 + 'px">' + esc(l) + '</div>').join('') +
    '</div><div class="ft"><div class="rule"></div><div class="tp">' + esc(topic) + '</div></div></div>';
  const css =
    '.p{position:relative;box-sizing:border-box;width:100%;height:100%;overflow:hidden;padding:110px 90px 100px;background:#f6f1e7;display:flex;flex-direction:column;justify-content:flex-end}' +
    '.sun{position:absolute;left:300px;top:70px;width:480px;height:480px;border-radius:240px;background:' + accent + ';opacity:.9}' +
    '.mid{position:relative;display:flex;flex-direction:column;gap:22px;margin-bottom:70px}' +
    '.l{font-size:54px;font-weight:700;color:#2b2a33;letter-spacing:-1px;line-height:1.1}' +
    '.ft{position:relative;display:flex;flex-direction:row;align-items:center;gap:24px}.rule{width:70px;height:4px;background:#2b2a33}' +
    '.tp{font-size:26px;letter-spacing:8px;color:#6d6a73;text-transform:uppercase}';
  return ctx.render({ html, css, width: 900, height: 1200 });
}
`;

const TAGLINE_CARD = String.raw`// Tagline card: Claude invents a punchy one-line tagline and a two-colour palette for a product name; drawn as a bold brand-style card.
// Settings: cache = input (same input, same image: no extra Claude calls)
//   GET /w/hcf/tagline-card.png?product=Cloudberry+Notes
export default async function (ctx: Ctx): Promise<Result> {
  const product = (ctx.params.product ?? 'Cloudberry Notes').trim().slice(0, 30) || 'Cloudberry Notes';
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const clean = (s: string) => s.replace(/[*_\u0060#>]/g, '').replace(/[^\x20-\x7E\u00A0-\u024F\u2018-\u201D\u2013\u2014\u2026]/g, '').replace(/\s+/g, ' ').trim();
  const luma = (h: string) => (0.299 * parseInt(h.slice(1, 3), 16) + 0.587 * parseInt(h.slice(3, 5), 16) + 0.114 * parseInt(h.slice(5, 7), 16)) / 255;

  let answer = '';
  try {
    answer = await ctx.claude(
      'Product (an imaginary one): ' + product + '\n' +
      'Reply with exactly these 3 lines and nothing else:\n' +
      'TAGLINE: a punchy, friendly slogan of 3 to 7 words, under 48 characters\n' +
      'COLOR1: #rrggbb a deep dark background colour\n' +
      'COLOR2: #rrggbb a bright accent colour',
      { maxTokens: 100, system: 'You are a witty copywriter. Plain ASCII text only, no markdown, no quotation marks, no real brand names.' });
  } catch (e) { ctx.log('claude unavailable, using the built-in tagline'); }

  const pick = (k: string) => clean(((answer.match(new RegExp('^\\s*' + k + '\\s*:\\s*(.+)$', 'mi')) ?? [])[1] ?? ''));
  let tagline = pick('TAGLINE').replace(/^"|"$/g, '').slice(0, 56);
  if (tagline.length < 6) tagline = 'Small ideas, nicely kept.';
  let c1 = pick('COLOR1'), c2 = pick('COLOR2');
  if (!/^#[0-9a-f]{6}$/i.test(c1) || luma(c1) > 0.4) c1 = '#14213d';   // the headline is white: the background must be dark
  if (!/^#[0-9a-f]{6}$/i.test(c2) || luma(c2) < 0.35) c2 = '#fca311';   // the accent must stand out on it
  ctx.log('tagline:', tagline, c1, c2);

  const size = tagline.length > 34 ? 80 : tagline.length > 22 ? 96 : 116;
  const html =
    '<div class="c"><div class="b1"></div><div class="b2"></div><div class="chip">' + esc(product) + '</div>' +
    '<div class="tg">' + esc(tagline) + '</div><div class="bar"></div></div>';
  const css =
    '.c{position:relative;box-sizing:border-box;width:100%;height:100%;overflow:hidden;padding:0 90px;background:' + c1 + ';display:flex;flex-direction:column;justify-content:center}' +
    '.b1{position:absolute;right:-210px;top:-230px;width:540px;height:540px;border-radius:270px;background:' + c2 + ';opacity:.9}' +
    '.b2{position:absolute;right:230px;bottom:-110px;width:260px;height:260px;border-radius:40px;background:' + c2 + ';opacity:.35;transform:rotate(24deg)}' +
    '.chip{position:absolute;left:90px;top:64px;font-size:30px;font-weight:700;letter-spacing:3px;color:' + c1 + ';background:' + c2 + ';padding:8px 26px;border-radius:30px}' +
    '.tg{position:relative;font-size:' + size + 'px;font-weight:800;line-height:1.02;letter-spacing:-4px;color:#ffffff;max-width:780px}' +
    '.bar{margin-top:44px;width:180px;height:14px;border-radius:7px;background:' + c2 + '}';
  return ctx.render({ html, css, width: 1200, height: 630 });
}
`;

const PEP_TALK = String.raw`// Pep talk: Claude writes a short, upbeat pep talk for whatever you are about to do; a bold sunrise-coloured square card.
// Settings: cache = input (same input, same image: no extra Claude calls)
//   GET /w/hcf/pep-talk.png?task=a+big+presentation
export default async function (ctx: Ctx): Promise<Result> {
  const task = (ctx.params.task ?? 'a big presentation').trim().slice(0, 60) || 'a big presentation';
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const clean = (s: string) => s.replace(/[*_\u0060#>]/g, '').replace(/[^\x20-\x7E\u00A0-\u024F\u2018-\u201D\u2013\u2014\u2026]/g, '').replace(/\s+/g, ' ').trim();

  let answer = '';
  try {
    answer = await ctx.claude(
      'Write a short, upbeat pep talk for someone about to do: ' + task + '\n' +
      'Reply with exactly these 3 lines and nothing else:\n' +
      'HEADLINE: 2 to 4 words, ALL CAPS\n' +
      'TALK: two short encouraging sentences, under 170 characters in total\n' +
      'SIGNOFF: 2 to 4 words',
      { maxTokens: 160, system: 'You are a cheerful, kind coach. Plain ASCII text only, no markdown, no emoji, no quotation marks.' });
  } catch (e) { ctx.log('claude unavailable, using the built-in pep talk'); }

  const pick = (k: string) => clean(((answer.match(new RegExp('^\\s*' + k + '\\s*:\\s*(.+)$', 'mi')) ?? [])[1] ?? ''));
  const headline = (pick('HEADLINE').toUpperCase().slice(0, 26)) || 'YOU GOT THIS';
  let talk = pick('TALK').slice(0, 190);
  if (talk.length < 20) talk = 'You have practised, you have prepared, and you are ready. Take a deep breath and begin.';
  const signoff = pick('SIGNOFF').slice(0, 30) || 'Go be great';
  ctx.log('pep talk:', headline, '|', signoff);

  const hs = headline.length > 18 ? 96 : headline.length > 12 ? 118 : 140;
  const html =
    '<div class="c"><div class="sun"></div><div class="hill"></div><div class="in"><div class="lb">PEP TALK FOR ' + esc(task.toUpperCase().slice(0, 34)) + '</div>' +
    '<div class="h">' + esc(headline) + '</div><div class="t">' + esc(talk) + '</div><div class="so">' + esc(signoff) + '</div></div></div>';
  const css =
    '.c{position:relative;width:100%;height:100%;overflow:hidden;background:linear-gradient(180deg,#ff7e5f,#feb47b 70%,#ffd39b)}' +
    '.sun{position:absolute;left:300px;top:660px;width:520px;height:520px;border-radius:260px;background:#fff3c4;opacity:.75}' +
    '.hill{position:absolute;left:-200px;top:880px;width:1480px;height:600px;border-radius:740px;background:#7a2e4f}' +
    '.in{position:absolute;left:0;top:0;width:1080px;height:1080px;box-sizing:border-box;padding:90px 90px;display:flex;flex-direction:column}' +
    '.lb{font-size:24px;font-weight:700;letter-spacing:5px;color:#7a2e4f}' +
    '.h{font-size:' + hs + 'px;font-weight:800;line-height:.98;letter-spacing:-5px;color:#ffffff;margin-top:34px;text-shadow:0 6px 0 rgba(122,46,79,.35)}' +
    '.t{font-size:44px;font-weight:700;line-height:1.28;color:#4a1d36;margin-top:40px;max-width:860px}' +
    '.so{position:absolute;left:90px;top:920px;font-size:50px;font-weight:800;color:#fff3c4}';
  return ctx.render({ html, css, width: 1080, height: 1080 });
}
`;

const EXPLAIN_LIKE_FIVE = String.raw`// Explain it like I'm five: Claude explains any topic in two or three very simple sentences on a friendly, crayon-coloured card.
// Settings: cache = input (same input, same image: no extra Claude calls)
//   GET /w/hcf/explain-like-five.png?topic=why+is+the+sky+blue
export default async function (ctx: Ctx): Promise<Result> {
  const topic = (ctx.params.topic ?? 'why the sky is blue').trim().slice(0, 70) || 'why the sky is blue';
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const clean = (s: string) => s.replace(/[*_\u0060#>]/g, '').replace(/[^\x20-\x7E\u00A0-\u024F\u2018-\u201D\u2013\u2014\u2026]/g, '').replace(/\s+/g, ' ').trim();

  let answer = '';
  try {
    answer = await ctx.claude(
      'Explain this to a five-year-old: ' + topic + '\n' +
      'Reply with exactly these 3 lines and nothing else:\n' +
      'QUESTION: the topic as a short, curious question, under 50 characters\n' +
      'ANSWER: two or three very simple, friendly sentences, under 260 characters in total\n' +
      'COLOR: #rrggbb a bright, cheerful colour',
      { maxTokens: 220, system: 'You explain things to young children: tiny words, one fun comparison, kind tone. Plain ASCII text only, no markdown, no emoji.' });
  } catch (e) { ctx.log('claude unavailable, using the built-in answer'); }

  const pick = (k: string) => clean(((answer.match(new RegExp('^\\s*' + k + '\\s*:\\s*(.+)$', 'mi')) ?? [])[1] ?? ''));
  let q = pick('QUESTION').slice(0, 56);
  let a = pick('ANSWER').slice(0, 290);
  if (q.length < 4 || a.length < 20) { q = 'Why is the sky blue?'; a = 'Sunlight looks white, but it is really made of every colour. The air bounces the blue light around the most, so blue comes at your eyes from everywhere.'; }
  const col = /^#[0-9a-f]{6}$/i.test(pick('COLOR')) ? pick('COLOR') : '#3b82f6';
  ctx.log('eli5:', q, col);

  const qs = q.length > 36 ? 62 : 76;
  const html =
    '<div class="c"><div class="dot d1"></div><div class="dot d2"></div><div class="dot d3"></div>' +
    '<div class="chip">EXPLAIN IT LIKE I AM FIVE</div><div class="q">' + esc(q) + '</div>' +
    '<div class="bub"><div class="a">' + esc(a) + '</div></div></div>';
  const css =
    '.c{position:relative;box-sizing:border-box;width:100%;height:100%;overflow:hidden;padding:60px 80px;background:#fff8e7;display:flex;flex-direction:column}' +
    '.dot{position:absolute;border-radius:100px;opacity:.9}.d1{right:-50px;top:-60px;width:220px;height:220px;background:#fde68a}.d2{right:140px;top:30px;width:70px;height:70px;background:#fda4af}.d3{left:-60px;bottom:-70px;width:200px;height:200px;background:#bae6fd}' +
    '.chip{position:relative;align-self:flex-start;font-size:22px;font-weight:700;letter-spacing:4px;color:#ffffff;background:' + col + ';padding:8px 24px;border-radius:30px}' +
    '.q{position:relative;font-size:' + qs + 'px;font-weight:800;line-height:1.05;letter-spacing:-2px;color:#2b2540;margin:26px 0 30px;max-width:900px}' +
    '.bub{position:relative;padding:30px 38px;border-radius:30px;background:#ffffff;border:5px solid ' + col + '}' +
    '.a{font-size:35px;line-height:1.38;color:#3d3556}';
  return ctx.render({ html, css, width: 1200, height: 630 });
}
`;

export const CLAUDE_WORKERS: ExampleWorker[] = [
  {
    name: 'fortune-cookie', title: 'Fortune cookie', category: 'claude', tags: ['claude', 'fortune', 'fun'], cache: 'input',
    description: 'Claude writes a short, kind fortune about any theme, plus six lucky numbers and a lucky word, on a paper strip beside a cookie. Falls back to a built-in fortune.',
    source: FORTUNE_COOKIE, params: { theme: 'learning something new' },
    fixtures: { claude: 'FORTUNE: The thing you are curious about today will teach you something tomorrow.\nNUMBERS: 4 12 19 27 38 51\nWORD: Curiosity' },
  },
  {
    name: 'haiku-poster', title: 'Haiku poster', category: 'claude', tags: ['claude', 'poetry', 'poster'], cache: 'input',
    description: 'Claude writes a gentle 5-7-5 haiku about your topic and picks a soft colour for the sun; set as a calm, minimal portrait poster. Built-in haiku as fallback.',
    source: HAIKU_POSTER, params: { topic: 'morning fog' },
    fixtures: { claude: 'LINE1: Fog folds the hillside\nLINE2: a lantern glows in the barn\nLINE3: the day wakes slowly\nACCENT: #f2b8a2' },
  },
  {
    name: 'tagline-card', title: 'Tagline card', category: 'claude', tags: ['claude', 'branding', 'card'], cache: 'input',
    description: 'Give Claude an imaginary product name and it invents a punchy one-line tagline and a two-colour palette, drawn as a bold brand-style card. Safe defaults if it fails.',
    source: TAGLINE_CARD, params: { product: 'Cloudberry Notes' },
    fixtures: { claude: 'TAGLINE: Notes that grow with you\nCOLOR1: #1b2a49\nCOLOR2: #ff9f68' },
  },
  {
    name: 'pep-talk', title: 'Pep talk card', category: 'claude', tags: ['claude', 'motivation', 'social'], cache: 'input',
    description: 'Tell it what you are about to do and Claude writes a short, upbeat pep talk, set big on a warm sunrise square card ready to share. Built-in pep talk as fallback.',
    source: PEP_TALK, params: { task: 'a big presentation' },
    fixtures: { claude: 'HEADLINE: SHOW THEM THE SPARK\nTALK: You know this story better than anyone in the room. Breathe, smile, and let your ideas do the shining.\nSIGNOFF: Go be brilliant' },
  },
  {
    name: 'explain-like-five', title: 'Explain it like I am five', category: 'claude', tags: ['claude', 'learning', 'explainer'], cache: 'input',
    description: 'Claude explains any topic in two or three very simple sentences with one fun comparison, on a friendly crayon-coloured card. Built-in answer if it fails.',
    source: EXPLAIN_LIKE_FIVE, params: { topic: 'why the moon changes shape' },
    fixtures: { claude: 'QUESTION: Why does the moon change shape?\nANSWER: The moon is always a round ball, like a big cookie in the sky. As it travels around Earth, the sun lights up a different part of it, so we see a slice, then a half, then the whole moon.\nCOLOR: #7c5cff' },
  },
];
