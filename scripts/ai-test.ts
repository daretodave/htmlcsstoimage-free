process.loadEnvFile('.env');
const h = (await import('../api/suggest.js')).default;
for (const mode of ['video', 'image']) {
  const t0 = Date.now(); const lines: any[] = []; let first = 0;
  const res: any = { h: {}, setHeader(k: string, v: string) { this.h[k] = v; }, status(c: number) { this.c = c; return this; }, json(o: any) { lines.push(o); }, write(x: string) { if (!first) first = Date.now() - t0; lines.push(JSON.parse(x)); }, end() {} };
  await h({ method: 'GET', url: `/api/suggest?mode=${mode}&fresh=1`, headers: { 'x-forwarded-for': 'ai-test-' + Date.now() } }, res);
  const ideas = lines.filter((l) => l.idea).map((l) => l.idea);
  console.log(`${mode}: ${ideas.length} ideas | first idea after ${first} ms | total ${Date.now() - t0} ms | cache ${res.h['X-Cache']} | errors: ${lines.filter((l) => l.error).map((l) => l.error)}`);
  ideas.forEach((i: any, n: number) => console.log(`  ${n + 1}. ${i.title} | ${i.motion} | ${i.palette.join(' ')} | html ${i.html.length}c css ${i.css.length}c | ${i.vibe}`));
  (await import('node:fs')).writeFileSync(`out/ai-${mode}.json`, JSON.stringify(ideas, null, 1));
}
process.exit(0);
