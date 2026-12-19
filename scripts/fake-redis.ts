// A tiny in-memory stand-in for the parts of @upstash/redis that Workers use. Test-only.
type Entry = { v: any; x?: number };
export class FakeRedis {
  m = new Map<string, Entry>();
  private live(k: string) { const e = this.m.get(k); if (e && e.x && e.x < Date.now()) { this.m.delete(k); return undefined; } return e; }
  private enc(v: any) { return typeof v === 'string' ? v : JSON.stringify(v); }
  private dec(v: any) { if (typeof v !== 'string') return v; try { return JSON.parse(v); } catch { return v; } }
  async get(k: string) { const e = this.live(k); return e ? this.dec(e.v) : null; }
  async set(k: string, v: any, o?: { nx?: boolean; ex?: number }) { if (o?.nx && this.live(k)) return null; this.m.set(k, { v: this.enc(v), x: o?.ex ? Date.now() + o.ex * 1000 : undefined }); return 'OK'; }
  async del(...ks: string[]) { let n = 0; for (const k of ks) if (this.m.delete(k)) n++; return n; }
  async exists(k: string) { return this.live(k) ? 1 : 0; }
  async incr(k: string) { const e = this.live(k); const n = Number(e?.v ?? 0) + 1; this.m.set(k, { v: String(n), x: e?.x }); return n; }
  async decr(k: string) { const e = this.live(k); const n = Number(e?.v ?? 0) - 1; this.m.set(k, { v: String(n), x: e?.x }); return n; }
  async expire(k: string, s: number) { const e = this.live(k); if (e) e.x = Date.now() + s * 1000; return e ? 1 : 0; }
  private h(k: string, make = false): Map<string, string> | undefined { let e = this.live(k); if (!e && make) { e = { v: new Map() }; this.m.set(k, e); } return e?.v instanceof Map ? e.v : undefined; }
  async hset(k: string, o: Record<string, any>) { const h = this.h(k, true)!; let n = 0; for (const [f, v] of Object.entries(o)) { if (!h.has(f)) n++; h.set(f, this.enc(v)); } return n; }
  async hsetnx(k: string, f: string, v: any) { const h = this.h(k, true)!; if (h.has(f)) return 0; h.set(f, this.enc(v)); return 1; }
  async hget(k: string, f: string) { const v = this.h(k)?.get(f); return v === undefined ? null : this.dec(v); }
  async hgetall(k: string) { const h = this.h(k); if (!h || !h.size) return null; return Object.fromEntries([...h].map(([f, v]) => [f, this.dec(v)])); }
  async hdel(k: string, ...fs: string[]) { const h = this.h(k); let n = 0; for (const f of fs) if (h?.delete(f)) n++; return n; }
  async hlen(k: string) { return this.h(k)?.size ?? 0; }
  async hexists(k: string, f: string) { return this.h(k)?.has(f) ? 1 : 0; }
  async hincrby(k: string, f: string, n: number) { const h = this.h(k, true)!; const v = Number(h.get(f) ?? 0) + n; h.set(f, String(v)); return v; }
  private s(k: string, make = false): Set<string> | undefined { let e = this.live(k); if (!e && make) { e = { v: new Set() }; this.m.set(k, e); } return e?.v instanceof Set ? e.v : undefined; }
  async sadd(k: string, ...ms: string[]) { const s = this.s(k, true)!; let n = 0; for (const m of ms) if (!s.has(m)) { s.add(m); n++; } return n; }
  async scard(k: string) { return this.s(k)?.size ?? 0; }
  async smembers(k: string) { return [...(this.s(k) ?? [])]; }
  async sismember(k: string, m: string) { return this.s(k)?.has(m) ? 1 : 0; }
  async srem(k: string, ...ms: string[]) { const s = this.s(k); let n = 0; for (const m of ms) if (s?.delete(m)) n++; return n; }
  private l(k: string, make = false): string[] | undefined { let e = this.live(k); if (!e && make) { e = { v: [] }; this.m.set(k, e); } return Array.isArray(e?.v) ? e!.v : undefined; }
  async lpush(k: string, ...vs: any[]) { const l = this.l(k, true)!; for (const v of vs) l.unshift(this.enc(v)); return l.length; }
  async ltrim(k: string, a: number, b: number) { const l = this.l(k); if (l) l.splice(b + 1); void a; return 'OK'; }
  async lrange(k: string, a: number, b: number) { return (this.l(k) ?? []).slice(a, b + 1).map((v) => this.dec(v)); }
  async hmget() { return []; }
  async incrby(k: string, n: number) { const e = this.live(k); const v = Number(e?.v ?? 0) + n; this.m.set(k, { v: String(v), x: e?.x }); return v; }
  private z(k: string, make = false): Map<string, number> | undefined { let e = this.live(k); if (!e && make) { e = { v: new Map<string, number>() }; this.m.set(k, e); } return e?.v instanceof Map ? e.v : undefined; }
  async zadd(k: string, ...items: { score: number; member: string }[]) { const z = this.z(k, true)!; let n = 0; for (const i of items) { if (!z.has(i.member)) n++; z.set(i.member, i.score); } return n; }
  async zrem(k: string, ...ms: string[]) { const z = this.z(k); let n = 0; for (const m of ms) if (z?.delete(m)) n++; return n; }
  async zscore(k: string, m: string) { const v = this.z(k)?.get(m); return v === undefined ? null : v; }
  async zrange(k: string, a: number, b: number, o?: { rev?: boolean }) { const l = [...(this.z(k) ?? [])].sort((x, y) => (o?.rev ? y[1] - x[1] : x[1] - y[1])).map(([m]) => m); return l.slice(a, b < 0 ? undefined : b + 1); }
  pipeline() {
    const ops: (() => Promise<any>)[] = []; const self = this;
    const p: any = new Proxy({}, { get: (_, name: string) => name === 'exec' ? async () => { const out = []; for (const o of ops) out.push(await o()); return out; } : (...a: any[]) => { ops.push(() => (self as any)[name](...a)); return p; } });
    return p;
  }
}
