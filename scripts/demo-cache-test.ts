// The anonymous demo's Claude answers are cached by input: same input = one real call, then free for everyone.
import { FakeRedis } from './fake-redis.js';
(globalThis as any).__HCF_REDIS__ = new FakeRedis();
process.env.SESSION_SECRET = 'unit-test-session-secret-0123456789';
process.env.WORKERS_DEMO_CLAUDE_DAILY = '3';
const { callClaudeDemo, setClaudeClient } = await import('../lib/workers/claude.js');
let calls = 0, pass = 0, failed = 0;
const ok = (n: string, c: any, d?: any) => { if (c) pass++; else { failed++; console.log('  FAIL', n, d ?? ''); } };
setClaudeClient(async () => { calls++; return { text: 'poster #' + calls, usage: { input_tokens: 10, output_tokens: 5 } } as any; });
const a = await callClaudeDemo({ ipHash: 'ipA', prompt: 'a poster about otters' });
const b = await callClaudeDemo({ ipHash: 'ipB', prompt: 'a poster about otters' });   // different visitor, same input
const c = await callClaudeDemo({ ipHash: 'ipA', prompt: 'a poster about otters' });   // same visitor again
ok('first call reaches Claude', calls === 1 && a.text === 'poster #1' && !a.cached);
ok('same input from another visitor is served from cache (no new call)', b.cached === true && b.text === 'poster #1' && calls === 1, { calls, b });
ok('same visitor repeating the input is also free', c.cached === true && calls === 1);
const d = await callClaudeDemo({ ipHash: 'ipA', prompt: 'a poster about owls' });       // new input
ok('a different prompt calls Claude again', calls === 2 && d.text === 'poster #2');
ok('different system text is a different input', (await callClaudeDemo({ ipHash: 'ipA', prompt: 'a poster about otters', system: 'make it blue' })).text === 'poster #3' && calls === 3);
// allowance: cache hits must not consume the visitor's 3/day
let hit4 = 0; for (let i = 0; i < 10; i++) { const r = await callClaudeDemo({ ipHash: 'ipC', prompt: 'a poster about otters' }); if (r.cached) hit4++; }
ok('ten cache hits do not use up the daily allowance', hit4 === 10 && calls === 3, { hit4, calls });
let quotaErr = ''; for (let i = 0; i < 5; i++) { try { await callClaudeDemo({ ipHash: 'ipD', prompt: 'unique prompt ' + i }); } catch (e: any) { quotaErr = e.code; } }
ok('fresh inputs still stop at 3 per visitor per day', quotaErr === 'demo_claude_quota', quotaErr);
console.log(`ok: ${pass} passed, ${failed} failed`); process.exit(failed ? 1 : 0);
