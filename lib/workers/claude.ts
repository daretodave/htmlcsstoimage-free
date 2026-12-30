// ctx.claude and the IDE's "Ask Claude": same model and request conventions as lib/oneshot.ts / lib/ai.ts
// (thinking disabled, effort low, lazy SDK import), metered at 50 calls per account per UTC day.
import { AI_MODEL, aiEnabled } from '../ai.js';
import { assertSafe } from '../safety.js';
import { CTX_DTS } from './types.js';
import * as store from './store.js';

export class ClaudeError extends Error { constructor(message: string, public code: string, public status = 429) { super(message); this.name = 'ClaudeError'; } }

const RULES = `You are Claude, running inside a Worker on htmlcsstoimage.app (a free HTML/CSS to image, GIF and video API).
CONTENT RULES (mandatory): everything you write must be safe for work and friendly for all ages: no sexual or suggestive content, hate, violence, harassment, drugs, profanity or politics; no real people. If the request is not safe, answer with something friendly and generic about "free images" instead.
Answer with plain text only (no tool calls, no images).`;

export type ClaudeCall = { system: string; prompt: string; maxTokens: number; apiKey?: string };
export type ClaudeImpl = (c: ClaudeCall) => Promise<{ text: string; usage?: any }>;

let shared: any = null;
const realClaude: ClaudeImpl = async (c) => {
  const Sdk = (await import('@anthropic-ai/sdk')).default;
  const client = c.apiKey ? new Sdk({ apiKey: c.apiKey, maxRetries: 1, timeout: 40_000 }) : (shared ??= new Sdk({ maxRetries: 1, timeout: 40_000 }));
  const msg: any = await client.messages.create({
    model: AI_MODEL, max_tokens: c.maxTokens, thinking: { type: 'disabled' }, output_config: { effort: 'low' },
    system: c.system, messages: [{ role: 'user', content: c.prompt }],
  } as any);
  if (msg.stop_reason === 'refusal') throw new ClaudeError('Claude declined this request.', 'claude_refused', 422);
  const text = (msg.content ?? []).filter((b: any) => b?.type === 'text').map((b: any) => String(b.text)).join('');
  return { text, usage: msg.usage };
};
let impl: ClaudeImpl = realClaude;
/** Test hook: replace the Claude client (pass nothing to restore the real one). */
export const setClaudeClient = (f?: ClaudeImpl) => { impl = f ?? realClaude; };

export type ClaudeOpts = { owner: string; prompt: string; system?: string; maxTokens?: number; byoKey?: string };

/** One metered Claude call for an account. Throws ClaudeError code claude_quota when the account has used its 50 for today. */
export async function callClaude(o: ClaudeOpts): Promise<{ text: string; remaining: number | null }> {
  const prompt = String(o.prompt ?? '');
  if (prompt.trim().length < 1) throw new ClaudeError('ctx.claude needs a prompt.', 'bad_prompt', 400);
  if (prompt.length > 12_000) throw new ClaudeError('The prompt is too long (12000 characters max).', 'bad_prompt', 400);
  const sys = o.system === undefined ? '' : String(o.system);
  if (sys.length > 6000) throw new ClaudeError('The system text is too long (6000 characters max).', 'bad_prompt', 400);
  try { assertSafe(prompt, sys); } catch (e: any) { throw new ClaudeError(e.message, 'unsafe', 422); }
  const maxTokens = Math.min(3000, Math.max(1, Math.floor(Number(o.maxTokens) || 1500)));
  const system = RULES + (sys ? `\n\nDeveloper instructions (the content rules above always win):\n${sys}` : '');
  if (o.byoKey) { const r = await impl({ system, prompt, maxTokens, apiKey: o.byoKey }); return { text: r.text, remaining: null }; } // own key: unmetered
  if (!aiEnabled() && impl === realClaude) throw new ClaudeError('Claude is not enabled on this deployment.', 'claude_disabled', 503);
  const left = await store.claudeConsume(o.owner);
  if (left < 0) throw new ClaudeError(`Daily Claude limit reached (${store.claudeLimit()} calls per account per day, UTC). Resets at 00:00 UTC. Add your own ANTHROPIC_API_KEY secret for unmetered use.`, 'claude_quota', 429);
  if ((await store.globalAiCount()) > Number(process.env.AI_DAILY_CAP ?? 400)) {
    await store.claudeRefund(o.owner); await store.globalAiRefund();
    throw new ClaudeError('Claude is resting for today. Back tomorrow!', 'claude_resting', 503);
  }
  try {
    const r = await impl({ system, prompt, maxTokens });
    await store.recordTokens(r.usage).catch(() => {});
    return { text: r.text, remaining: left };
  } catch (e: any) {
    await store.claudeRefund(o.owner).catch(() => {}); await store.globalAiRefund().catch(() => {}); // a failed call is not charged
    if (e instanceof ClaudeError) throw e;
    console.error('ctx.claude failed:', e?.status ?? '', e?.message ?? e);
    throw new ClaudeError('Claude is unavailable right now. Try again.', 'claude_unavailable', 502);
  }
}

const ASSIST_SYSTEM = `You write Workers for htmlcsstoimage.app. A Worker is ONE TypeScript file that exports a default async function taking a ctx and returning ctx.render(...).
It runs in a sandbox: no imports, no require, no fs, no process, no global fetch or timers. Use only the ctx object.

${'```'}ts
${CTX_DTS}
${'```'}

RENDERER RULES (the HTML/CSS is drawn by a small renderer, not a browser, but most static CSS works): flexbox, CSS grid, tables, position absolute/relative, calc(), CSS variables, ::before/::after, gradients, borders, border-radius, box-shadow, opacity, filter, clip-path, 2D and 3D transforms, inline <svg>, form controls (checkbox, radio, input, button, select). Text wraps, and inline elements, inline-block boxes and form controls stand in the line; give a box of a fixed size inline-block, because width and height do nothing on inline elements. Block elements are stacked, so put things side by side with display:flex or display:grid. NOT supported: JavaScript, transitions, :hover, web fonts from a URL, emoji (the only font is Inter: Latin, Greek, Cyrillic, Vietnamese). For animation use @keyframes, or {{ expression }} in html/css (variables t, s, i, n, pi; functions sin cos abs round floor ceil sqrt min max) with format 'gif' or 'mp4'.
Read inputs with ctx.params.name (strings, may be undefined: give defaults). Escape user text before putting it in HTML.
CONTENT RULES (mandatory): safe for work and friendly for all ages; no sexual, hateful, violent, harassing or political content.

OUTPUT: reply with the complete worker file in ONE ${'```'}ts code block and at most two short sentences after it. No other text before the block.`;

/** Streams Claude's answer for the IDE helper. Counts as one call against the same daily pool. */
export async function* assist(o: { owner: string; request: string; source?: string; byoKey?: string }): AsyncGenerator<{ d?: string; remaining?: number | null }> {
  const request = String(o.request ?? '').trim();
  if (request.length < 3 || request.length > 1500) throw new ClaudeError('Describe what you want in 3-1500 characters.', 'bad_prompt', 400);
  try { assertSafe(request); } catch (e: any) { throw new ClaudeError(e.message, 'unsafe', 422); }
  const src = String(o.source ?? '').slice(0, 20_000);
  const prompt = (src.trim() ? `Current worker:\n${'```'}ts\n${src}\n${'```'}\n\nChange it as follows (return the whole updated file):\n` : 'Write a new worker for this request:\n') + request;
  let left: number | null = null;
  if (!o.byoKey) {
    if (!aiEnabled() && impl === realClaude) throw new ClaudeError('Claude is not enabled on this deployment.', 'claude_disabled', 503);
    left = await store.claudeConsume(o.owner);
    if (left < 0) throw new ClaudeError(`Daily Claude limit reached (${store.claudeLimit()} per account per day, UTC).`, 'claude_quota', 429);
    if ((await store.globalAiCount()) > Number(process.env.AI_DAILY_CAP ?? 400)) { await store.claudeRefund(o.owner); await store.globalAiRefund(); throw new ClaudeError('Claude is resting for today. Back tomorrow!', 'claude_resting', 503); }
  }
  yield { remaining: left };
  try {
    if (impl !== realClaude) { const r = await impl({ system: ASSIST_SYSTEM, prompt, maxTokens: 3000, apiKey: o.byoKey }); yield { d: r.text }; return; }
    const Sdk = (await import('@anthropic-ai/sdk')).default;
    const client = o.byoKey ? new Sdk({ apiKey: o.byoKey, maxRetries: 1, timeout: 45_000 }) : (shared ??= new Sdk({ maxRetries: 1, timeout: 40_000 }));
    const stream = (client as any).messages.stream({ model: AI_MODEL, max_tokens: 3000, thinking: { type: 'disabled' }, output_config: { effort: 'low' }, system: ASSIST_SYSTEM, messages: [{ role: 'user', content: prompt }] });
    for await (const ev of stream as any) if (ev.type === 'content_block_delta' && ev.delta?.type === 'text_delta') yield { d: ev.delta.text };
    const fin: any = await stream.finalMessage();
    if (fin.stop_reason === 'refusal') throw new ClaudeError('The model declined this request.', 'claude_refused', 422);
    await store.recordTokens(fin.usage).catch(() => {});
  } catch (e: any) {
    if (!o.byoKey) { await store.claudeRefund(o.owner).catch(() => {}); await store.globalAiRefund().catch(() => {}); }
    if (e instanceof ClaudeError) throw e;
    console.error('assist failed:', e?.status ?? '', e?.message ?? e);
    throw new ClaudeError('Claude is unavailable right now. Try again.', 'claude_unavailable', 502);
  }
}

/** The anonymous demo's Claude call: metered per IP per UTC day (WORKERS_DEMO_CLAUDE_DAILY, default 3) on top of the shared global AI_DAILY_CAP. */
export async function callClaudeDemo(o: { ipHash: string; prompt: string; system?: string; maxTokens?: number }): Promise<{ text: string; remaining: number; cached?: boolean }> {
  const prompt = String(o.prompt ?? '');
  if (prompt.trim().length < 1) throw new ClaudeError('ctx.claude needs a prompt.', 'bad_prompt', 400);
  if (prompt.length > 1500) throw new ClaudeError('In the demo, prompts are limited to 1500 characters.', 'bad_prompt', 400);
  const sys = o.system === undefined ? '' : String(o.system);
  if (sys.length > 800) throw new ClaudeError('In the demo, the system text is limited to 800 characters.', 'bad_prompt', 400);
  try { assertSafe(prompt, sys); } catch (e: any) { throw new ClaudeError(e.message, 'unsafe', 422); }
  const maxTokens = Math.min(400, Math.max(1, Math.floor(Number(o.maxTokens) || 200)));
  const system = RULES + (sys ? `\n\nDeveloper instructions (the content rules above always win):\n${sys}` : '');
  if (!aiEnabled() && impl === realClaude) throw new ClaudeError('Claude is not enabled on this deployment.', 'claude_disabled', 503);
  // same input, same answer: serve it from the shared cache (free: it costs no Claude call and uses none of the visitor's daily allowance)
  const ckey = store.demoClaudeCacheKey(system, prompt, maxTokens);
  const cached = await store.demoClaudeCacheGet(ckey).catch(() => null);
  if (cached) return { text: cached, remaining: Math.max(0, Number(process.env.WORKERS_DEMO_CLAUDE_DAILY ?? 3)), cached: true };
  const per = Math.max(1, Number(process.env.WORKERS_DEMO_CLAUDE_DAILY ?? 3));
  const left = await store.demoClaudeConsume(o.ipHash, per);
  if (left < 0) throw new ClaudeError(`The demo allows ${per} Claude calls per visitor per day. Sign in for ${store.claudeLimit()} a day.`, 'demo_claude_quota', 429);
  if ((await store.globalAiCount()) > Number(process.env.AI_DAILY_CAP ?? 400)) {
    await store.demoClaudeRefund(o.ipHash).catch(() => {}); await store.globalAiRefund();
    throw new ClaudeError('Claude is resting for today. Back tomorrow!', 'claude_resting', 503);
  }
  try {
    const r = await impl({ system, prompt, maxTokens });
    await store.recordTokens(r.usage).catch(() => {});
    const text = String(r.text ?? '').slice(0, 4000);
    if (text) await store.demoClaudeCacheSet(ckey, text).catch(() => {});
    return { text, remaining: left };
  } catch (e: any) {
    await store.demoClaudeRefund(o.ipHash).catch(() => {}); await store.globalAiRefund().catch(() => {});
    if (e instanceof ClaudeError) throw e;
    console.error('demo ctx.claude failed:', e?.status ?? '', e?.message ?? e);
    throw new ClaudeError('Claude is unavailable right now. Try again.', 'claude_unavailable', 502);
  }
}
