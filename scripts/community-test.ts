process.env.REVIEW_EMAIL_DRY = '1'; // never email during tests
process.loadEnvFile('.env');
const { submit, decide, list, like, getSub, reviewSig, checkReviewSig } = await import('../lib/community.js');
const { redis } = await import('../lib/redis.js');
const me = { handle: 'anon-test01', kind: 'anon' as const, owner: 'key:test' };
const uniq = Math.random().toString(36).slice(2, 7);
const html = `<div class='s'><h1>Community test ${uniq}</h1></div>`, css = '.s{width:100%;height:100%;background:#123}h1{color:#fff}';
const sub = await submit(me, { title: 'Test card ' + uniq, description: 'automated test', html, css, width: 600, height: 300, format: 'png' });
console.log('submitted:', sub.status, sub.id);
console.log('again (dedupe):', (await submit(me, { title: 'Test card ' + uniq, html, css, width: 600, height: 300, format: 'png' })).duplicate);
console.log('unsafe title rejected:', await submit(me, { title: 'free p0rn here', html, css }).then(() => 'NO', (e) => e.message.slice(0, 40)));
console.log('pending visible publicly?', (await list({ sort: 'new', handle: me.handle })).some((s) => s.id === sub.id));
console.log('like before approval:', await like(sub.id, 'visitor-aaaaaaaa').then(() => 'allowed', (e) => 'blocked: ' + e.message.slice(0, 30)));
console.log('review sig ok/bad:', checkReviewSig(sub.id, reviewSig(sub.id)), checkReviewSig(sub.id, 'x'.repeat(32)));
console.log('approve:', (await decide(sub.id, 'approve')).status);
console.log('listed after approval:', (await list({ sort: 'new', handle: me.handle })).some((s) => s.id === sub.id));
console.log('like:', await like(sub.id, 'visitor-aaaaaaaa'), '| other visitor:', (await like(sub.id, 'visitor-bbbbbbbb')).likes, '| unlike:', (await like(sub.id, 'visitor-aaaaaaaa')).likes);
console.log('popular first:', (await list({ sort: 'popular' }))[0]?.id === sub.id);
console.log('reject removes:', (await decide(sub.id, 'reject')).status, '| still listed?', (await list({ sort: 'new', handle: me.handle })).some((s) => s.id === sub.id));
// cleanup test data
await redis!.del(`sub:${sub.id}`, `sublikes:${sub.id}`, `tpl:${sub.id}`, `subuser:${me.handle}`); await redis!.zrem('sub:pop', sub.id); await redis!.zrem('sub:approved', sub.id);
console.log('cleaned');
process.exit(0);
