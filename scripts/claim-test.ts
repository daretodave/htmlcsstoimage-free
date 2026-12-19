process.loadEnvFile('.env');
const { signSession } = await import('../lib/session.js');
const keysApi = (await import('../api/keys.js')).default, dash = (await import('../api/dashboard.js')).default, render = (await import('../api/render.js')).default;
const call = (h: any, req: any) => new Promise<any>((r) => { const res: any = { h: {}, setHeader(k: string, v: any) { this.h[k] = v; }, status(c: number) { this.c = c; return this; }, json(o: any) { r([this.c, o]); }, send(b: any) { r([this.c, b]); }, end() { r([this.c, null]); } }; h(req, res); });
const uid = Date.now().toString(36);
const ses = (sub: string) => 'hcf_session=' + encodeURIComponent(signSession({ sub, email: sub + '@t.dev', provider: 'github' }));
const A = 'a' + uid, B = 'b' + uid;
const post = (cookie: string, body: any) => call(dash, { method: 'POST', url: '/api/dashboard', headers: { cookie, origin: 'http://localhost:3000' }, body });
const mk = (body: any, n: number) => call(keysApi, { method: 'POST', url: '/api/keys', headers: { 'x-forwarded-for': `claim-${uid}-${n}` }, body });

const k1 = (await mk({}, 1))[1];                          // no email, no account
console.log('anon create     ', k1.key.slice(0, 8), '| claimUrl:', k1.claimUrl.replace(/hcf_cl_.+/, 'hcf_cl_…'), '| email needed:', false);
console.log('key works       ', (await call(render, { method: 'GET', url: '/api/render?html=x&key=' + k1.key, headers: { 'x-forwarded-for': 'c1-' + uid } }))[0]);
console.log('claim (A) code  ', JSON.stringify((await post(ses(A), { action: 'claim', code: k1.claimCode, name: 'from api' }))[1]));
console.log('claim again (A) ', (await post(ses(A), { action: 'claim', code: k1.claimCode }))[1].error?.slice(0, 50));
console.log('claim by B      ', (await post(ses(B), { action: 'claim', code: k1.claimCode }))[1].error?.slice(0, 50));
console.log('B w/ secret key ', (await post(ses(B), { action: 'claim', code: k1.key }))[1].error?.slice(0, 60));
let d = (await call(dash, { method: 'GET', url: '/api/dashboard', headers: { cookie: ses(A) } }))[1]; console.log('A sees key      ', d.keys.map((x: any) => `${x.name}/${x.type}/${x.hint}`));

const k2 = (await mk({ email: 'legacy@x.dev' }, 2))[1];  // legacy-style key: claim by possessing the secret
console.log('claim via secret', JSON.stringify((await post(ses(B), { action: 'claim', code: k2.key, name: 'legacy' }))[1]));
console.log('A cant steal it ', (await post(ses(A), { action: 'claim', code: k2.claimCode }))[1].error?.slice(0, 50), '(claim code was retired)');

const pk = (await mk({ type: 'public', origins: ['https://app.dev'] }, 3))[1];
console.log('pk as proof     ', (await post(ses(A), { action: 'claim', code: pk.key }))[1].error?.slice(0, 60));
console.log('claim pk via mt ', JSON.stringify((await post(ses(A), { action: 'claim', code: pk.managementToken, name: 'site' }))[1]));
console.log('old mt retired  ', (await call(keysApi, { method: 'DELETE', url: '/api/keys', headers: {}, body: { token: pk.managementToken } }))[1].error);
d = (await call(dash, { method: 'GET', url: '/api/dashboard', headers: { cookie: ses(A) } }))[1];
console.log('A manages       ', d.keys.map((x: any) => `${x.name}/${x.type}`));
// history for a claimed key works, rotate works
await call(render, { method: 'GET', url: '/api/render?html=x&key=' + k1.key, headers: { 'x-forwarded-for': 'c2-' + uid } });
d = (await call(dash, { method: 'GET', url: '/api/dashboard', headers: { cookie: ses(A) } }))[1]; console.log('history recorded', d.events.length > 0);
for (const [cookie, ks] of [[ses(A), (await call(dash, { method: 'GET', url: '/api/dashboard', headers: { cookie: ses(A) } }))[1].keys], [ses(B), (await call(dash, { method: 'GET', url: '/api/dashboard', headers: { cookie: ses(B) } }))[1].keys]] as any) for (const k of ks) await post(cookie, { action: 'revoke', id: k.id });
console.log('cleaned up');
process.exit(0);
