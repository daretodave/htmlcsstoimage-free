
// Cheap, fast model for instant hero ideas. (~1.5k input + ~1.5k output tokens per call: well under a cent.)
export const AI_MODEL = 'claude-haiku-5-5';
export const aiEnabled = () => !!process.env.ANTHROPIC_API_KEY;

export type Idea = { title: string; vibe: string; palette: string[]; motion: string; html: string; css: string };

const HERO_CONTEXT = `The current home-page hero of htmlcsstoimage.app (a free HTML/CSS to image, GIF and video API):
- dark near-black background (#08090d) with soft drifting glow orbs: coral #ff7a59, violet #7c3aed and a faint mint #34d399, over a faint 76px grid
- giant tight-tracked headline "Images. GIFs. Video. $0.00" where "$0.00" has a coral-to-violet gradient
- a rotated white "Free" sticker (violet text, coral shadow), a gradient primary button, pill chips
- its background video is a 6 second seamless loop rendered by the API itself: three orbs on sine/cosine paths, a floating glass browser card that cross-fades "HTML to PNG", "CSS to GIF", "HTML to MP4", and a progress bar
- mood: confident, playful, technical, "free"`;

const SYSTEM = `You design hero visuals that are rendered by a small HTML/CSS renderer (NOT a browser). You write HTML+CSS that must follow these rules exactly.

${HERO_CONTEXT}

RENDERER RULES
- Supported: flexbox (display:flex, flex-direction, align-items, justify-content, gap), position:absolute/relative, width/height, padding/margin, linear-gradient and radial-gradient (with rgba stops), box-shadow, border, border-radius, opacity, transform (translate/rotate/scale), overflow:hidden, letter-spacing, text-align, font-size/weight/line-height.
- NOT supported: CSS grid, float, calc(), pseudo-elements/classes, @media, filter/backdrop-filter, animations/@keyframes, CSS variables, JavaScript, images or any URL, emoji, arrows or symbols (the only font is a Latin-only Inter: use plain ASCII words).
- Every element with more than one child needs display:flex. Use position:absolute with explicit px for free placement. The root element must be <div class='s'> and its css must set .s{width:100%;height:100%;position:relative;overflow:hidden;background:...}.
- Canvas is exactly 640px wide by 360px tall in video mode, and 1200px by 630px in image mode. Design to that size with absolute px values.
- Use single quotes for HTML attributes. Keep html under 1500 characters and css under 2600 characters.

ANIMATION (video mode only)
Numbers in CSS or HTML may be written as {{ expression }} and are computed per frame. Variables: t (0 to 1 progress over the clip), s (seconds), i (frame), n (frame count), pi. Functions: sin cos abs round floor ceil sqrt min max. Operators + - * / % and parentheses. Example: left:{{ 320+120*sin(t*2*pi)-40 }}px; opacity:{{ max(0,min(1,1.6-abs(t*3-0.5)*3.2)) }}; transform:rotate({{ t*360 }}deg).
The clip must LOOP seamlessly: drive motion with sin/cos of t*2*pi (or whole multiples such as t*4*pi), never with a bare t that jumps at the end. Keep exactly one idea per clip and make the motion obvious.
In image mode do not use {{ }} at all; the design is a single still frame.

OUTPUT FORMAT (strict)
Output exactly 3 lines and nothing else: no prose, no markdown, no code fences. Each line is ONE JSON object on a single line (no line breaks inside strings; use \\n never; keep html and css minified on one line):
{"title":"2-4 words","vibe":"one short sentence, max 110 chars, plain ASCII","palette":["#rrggbb","#rrggbb","#rrggbb"],"motion":"max 6 words describing the movement (or 'still' for image mode)","html":"<div class='s'>...</div>","css":".s{...}..."}
The 3 ideas must be clearly different from each other in layout, color mood and motion, while still feeling like the same brand (free, playful, technical). Reuse the brand words from the hero (Free, $0.00, HTML to PNG/GIF/MP4) in the visible text where it makes sense. Palette must list the 2-4 main hex colors you actually use.`;

const HINTS = ['aurora ribbons and soft light', 'terminal and code-editor energy', 'retro synthwave sunset grid', 'paper cut-out collage with bold shapes', 'neon pulse and equalizer bars', 'minimal swiss typography with one moving accent', 'liquid blobs and glass', 'brutalist blocks with hard shadows'];

const BAD = /<script|<iframe|<link|<object|<embed|@import|javascript:|expression\(|url\(\s*['"]?\s*(https?:|\/\/|data:)|(src|href)\s*=\s*['"]?\s*(https?:|\/\/)/i;
const HEX = /^#[0-9a-f]{6}$/i;
const clean = (s: unknown, max: number) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);

/** Validates one model line. Returns null for anything that isn't a safe, well-formed idea. */
export function parseIdea(line: string, mode: 'video' | 'image'): Idea | null {
  line = line.trim();
  if (!line.startsWith('{')) return null;
  let o: any; try { o = JSON.parse(line); } catch { return null; }
  const html = String(o.html ?? '').slice(0, 1800), css = String(o.css ?? '').slice(0, 3000);
  if (!html.includes("class='s'") && !html.includes('class="s"')) return null;
  if (BAD.test(html) || BAD.test(css)) return null;
  if (mode === 'image' && /\{\{/.test(html + css)) return null;
  const palette = (Array.isArray(o.palette) ? o.palette : []).map(String).filter((c: string) => HEX.test(c)).slice(0, 4);
  if (palette.length < 2) return null;
  const title = clean(o.title, 40);
  if (!title) return null;
  return { title, vibe: clean(o.vibe, 120), palette, motion: clean(o.motion, 50), html, css };
}

let client: any = null;
const getClient = async () => (client ??= new (await import('@anthropic-ai/sdk')).default({ maxRetries: 1, timeout: 40_000 }));

/** Streams validated ideas as the model writes them (NDJSON lines are parsed as soon as each line completes). */
export async function* streamIdeas(mode: 'video' | 'image', seed: number): AsyncGenerator<Idea> {
  const hint = HINTS[seed % HINTS.length], hint2 = HINTS[(seed * 3 + 1) % HINTS.length];
  const user = `Mode: ${mode}. Canvas: ${mode === 'video' ? '640x360, looping clip' : '1200x630, still image'}.\nVariation inspiration (use as a starting point, you may blend): ${hint}; ${hint2}.\nWrite the 3 ideas now, one JSON object per line.`;
  const stream = (await getClient()).messages.stream({
    model: AI_MODEL,
    max_tokens: 2600,
    thinking: { type: 'disabled' },
    output_config: { effort: 'low' },
    system: SYSTEM,
    messages: [{ role: 'user', content: user }],
  } as any);
  let buf = '', yielded = 0;
  for await (const ev of stream as any) {
    if (ev.type === 'content_block_delta' && ev.delta?.type === 'text_delta') {
      buf += ev.delta.text;
      const lines = buf.split('\n'); buf = lines.pop() ?? '';
      for (const l of lines) { const idea = parseIdea(l, mode); if (idea && yielded < 3) { yielded++; yield idea; } }
    }
  }
  if (buf) { const idea = parseIdea(buf, mode); if (idea && yielded < 3) { yielded++; yield idea; } }
  const final: any = await stream.finalMessage();
  if (final.stop_reason === 'refusal') throw new Error('The model declined this request.');
  streamIdeas.lastUsage = final.usage;
}
streamIdeas.lastUsage = undefined as any;
