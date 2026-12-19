process.loadEnvFile('.env');
const { gate, issueKey, manageKey, originAllowed } = await import('../lib/limits.js');
const ip = 'pk-' + Date.now();
const R = (h: any = {}, q = '') => ({ url: '/api/render' + q, headers: { 'x-forwarded-for': ip, ...h } });
console.log('match', originAllowed('https://app.acme.com', ['https://*.acme.com']), originAllowed('https://evil.com', ['https://*.acme.com']), originAllowed('https://acme.com.evil.com', ['https://acme.com']), originAllowed('http://localhost:5173', ['http://localhost:*']));
try { await issueKey(R(), 'a@b.co', { type: 'public', origins: ['*'] }); } catch (e: any) { console.log('bare * rejected:', e.message.slice(0, 40)); }
const { key, token } = await issueKey({ ...R(), headers: { 'x-forwarded-for': ip + 'i' } }, 'pk@test.dev', { type: 'public', origins: ['https://app.acme.com'] });
const t = (h: any) => gate(R(h, '?key=' + key));
console.log('right origin   ', (await t({ origin: 'https://app.acme.com' })).ok);
console.log('referer (<img>)', (await t({ referer: 'https://app.acme.com/page?x=1' })).ok);
const bad = await t({ origin: 'https://evil.com' }); console.log('wrong origin   ', bad.status);
console.log('no origin      ', (await t({})).status);
console.log('write endpoint ', (await gate(R({ origin: 'https://app.acme.com' }, '?key=' + key), { secretOnly: true })).status);
console.log('revoke bad tok ', await manageKey('nope', 'revoke').catch((e: any) => e.message));
console.log('update origins ', JSON.stringify(await manageKey(token!, 'origins', ['https://other.dev'])));
console.log('old origin now ', (await t({ origin: 'https://app.acme.com' })).status);
console.log('revoke         ', JSON.stringify(await manageKey(token!, 'revoke')));
console.log('after revoke   ', (await t({ origin: 'https://other.dev' })).status);
process.exit(0);
