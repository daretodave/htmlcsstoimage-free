import { AI_MODEL } from './ai.js';
import { isSafeText, visibleText } from './safety.js';

const BAD = /<script|<iframe|<link|<object|<embed|@import|javascript:|expression\(|url\(\s*['"]?\s*(https?:|\/\/|data:)|(src|href)\s*=\s*['"]?\s*(https?:|\/\/)/i;

const SYSTEM = `You are the one-shot designer inside htmlcsstoimage.app. The user describes an image or a short looping video; you answer with HTML and CSS that a small renderer (NOT a browser) draws.

CONTENT RULES (mandatory): everything must be safe for work and friendly for all ages: no sexual or suggestive content, hate, violence, harassment, drugs, profanity or politics; no real people; no real brands other than htmlcsstoimage.app. If the request is not safe, still answer with a friendly generic design about "free images" instead.

RENDERER RULES
- Supported: flexbox (display:flex, flex-direction, align-items, justify-content, gap), position:absolute/relative, width/height, padding/margin, linear-gradient and radial-gradient (rgba stops ok), box-shadow, border, border-radius, opacity, transform (translate/rotate/scale), overflow:hidden, letter-spacing, text-align, font-size/weight/line-height.
- NOT supported: CSS grid, float, calc(), pseudo-elements, @media, filter, backdrop-filter, @keyframes/animations, CSS variables, JavaScript, any image or URL, emoji, arrows or symbols (only a Latin Inter font exists: use plain ASCII words).
- Every element with more than one child needs display:flex. The root must be <div class='s'> and the CSS must start with .s{width:100%;height:100%;position:relative;overflow:hidden;background:...}. Use single quotes for HTML attributes.
- Canvas: 1200px by 630px for image, 640px by 360px for video. Use absolute px values for that size.
- SMOOTHNESS: the clip plays at 24 fps over about 2 seconds, so keep motion gentle: at most 2 full cycles (t*2*pi or t*4*pi, never faster), moderate distances, ease with sin/cos. Fast or high-frequency motion looks choppy.
VIDEO only: numbers may be written as {{ expression }} computed per frame. Variables: t (0 to 1 progress), s (seconds), i, n, pi. Functions: sin cos abs round floor ceil sqrt min max. Example: left:{{ 320+120*sin(t*2*pi)-40 }}px; transform:rotate({{ t*360 }}deg); opacity:{{ max(0,min(1,1.6-abs(t*3-0.5)*3.2)) }}. The loop must be seamless: drive motion with sin/cos of t*2*pi, never a bare t. In image mode never use {{ }}.

OUTPUT FORMAT (strict, nothing else, no markdown fences, no prose):
===HTML===
<the html, may span several lines>
===CSS===
<the css, may span several lines>
Keep html under 1500 characters and css under 3000 characters.`;

let client: any = null;
const getClient = async () => (client ??= new (await import('@anthropic-ai/sdk')).default({ maxRetries: 1, timeout: 45_000 }));

export function checkPrompt(p: string): string | null {
  const s = String(p ?? '').trim();
  if (s.length < 3) return 'Describe what you want in a few words.';
  if (s.length > 200) return 'Keep it under 200 characters.';
  if (!isSafeText(s)) return 'Please keep it safe for work.';
  return null;
}

/** Parses the model's two-section answer. Returns null if it is unusable or unsafe. */
export function parseOneShot(text: string, mode: 'image' | 'video'): { html: string; css: string } | null {
  const m = text.match(/===HTML===\s*([\s\S]*?)\s*===CSS===\s*([\s\S]*)$/);
  if (!m) return null;
  const html = m[1].trim().slice(0, 2400), css = m[2].replace(/```/g, '').trim().slice(0, 4200);
  if (!html || !css || !/class=['"]s['"]/.test(html)) return null;
  if (BAD.test(html) || BAD.test(css)) return null;
  if (mode === 'image' && /\{\{/.test(html + css)) return null;
  if (!isSafeText(visibleText(html))) return null;
  return { html, css };
}

export async function* streamOneShot(prompt: string, mode: 'image' | 'video'): AsyncGenerator<{ d?: string; final?: string; usage?: any }> {
  const stream = (await getClient()).messages.stream({
    model: AI_MODEL,
    max_tokens: 2600,
    thinking: { type: 'disabled' },
    output_config: { effort: 'low' },
    system: SYSTEM,
    messages: [{ role: 'user', content: `Mode: ${mode} (${mode === 'video' ? '640x360 looping clip, use {{ }} motion' : '1200x630 still image'}).\nRequest: ${prompt}` }],
  } as any);
  let all = '';
  for await (const ev of stream as any) if (ev.type === 'content_block_delta' && ev.delta?.type === 'text_delta') { all += ev.delta.text; yield { d: ev.delta.text }; }
  const fin: any = await stream.finalMessage();
  if (fin.stop_reason === 'refusal') throw new Error('The model declined this request.');
  yield { final: all, usage: fin.usage };
}
