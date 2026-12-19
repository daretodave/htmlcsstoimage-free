// The Workers sandbox: user JavaScript runs inside QuickJS compiled to WebAssembly (quickjs-emscripten), NOT in node:vm.
// A fresh WASM instance, runtime and context are created for every run and thrown away afterwards, so nothing is shared
// between runs or between accounts. The code can only call the host through ONE door (__call) that takes and returns strings.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { newVariant, newQuickJSWASMModuleFromVariant} from 'quickjs-emscripten-core';
import baseVariant from '@jitl/quickjs-wasmfile-release-sync';
import { PRELUDE } from './prelude.js';
import { LIMITS } from './types.js';

export type Limits = { cpuMs: number; wallMs: number; memoryBytes: number; stackBytes: number; hostCalls: number };
export const DEFAULT_LIMITS: Limits = { cpuMs: LIMITS.cpuMs, wallMs: LIMITS.wallMs, memoryBytes: LIMITS.memoryBytes, stackBytes: LIMITS.stackBytes, hostCalls: LIMITS.hostCalls };

/** Everything a worker may ask the outside world for. Each op gets validated JSON and returns JSON-able data. */
export type HostOps = Record<string, (args: any) => Promise<any>>;
export type Rendered = { body: Buffer; type: string; format: string; width?: number; height?: number };

export type SandboxError = { kind: 'timeout' | 'memory' | 'limit' | 'error' | 'syntax' | 'aborted'; name: string; message: string; line?: number; column?: number; code?: string };
export type SandboxResult = { ok: boolean; render?: Rendered; error?: SandboxError; logs: string[]; cpuMs: number; wallMs: number; hostCalls: number };

let compiled: Promise<WebAssembly.Module> | null = null;
const wasmModule = () => (compiled ??= WebAssembly.compile(readFileSync(createRequire(import.meta.url).resolve('@jitl/quickjs-wasmfile-release-sync/wasm'))));
let variant: any = null;
async function freshModule() {
  const mod = await wasmModule();
  return newQuickJSWASMModuleFromVariant((variant ??= newVariant(baseVariant as any, { wasmModule: mod })));
}

/** Replaces every known secret value (and its URL/base64 forms) with [secret]. */
export function redactor(values: () => Iterable<string>) {
  return (s: string): string => {
    let out = String(s);
    for (const v of values()) {
      if (!v || v.length < 3) continue;
      for (const form of new Set([v, encodeURIComponent(v), Buffer.from(v).toString('base64'), Buffer.from(v).toString('base64url')])) if (form && out.includes(form)) out = out.split(form).join('[secret]');
    }
    return out;
  };
}

export type RunOptions = {
  js: string;
  params: Record<string, string>;
  format: string;
  worker: { name: string; version: number; owner: string };
  ops: HostOps;                         // 'render' must return a Rendered (the sandbox keeps the bytes, VM only sees metadata)
  secret: (name: string) => string | undefined;
  redact: (s: string) => string;
  limits?: Partial<Limits>;
  /** Per-run caps on host calls by name; stricter callers (the anonymous demo) lower the LIMITS defaults. */
  caps?: Partial<Record<'render' | 'claude' | 'fetch', number>>;
  seed?: number;
};

const hashSeed = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

export async function runSandbox(o: RunOptions): Promise<SandboxResult> {
  const lim = { ...DEFAULT_LIMITS, ...o.limits };
  const t0 = performance.now();
  const logs: string[] = []; let logBytes = 0;
  const renders = new Map<number, Rendered>(); let renderBytes = 0;
  const counts: Record<string, number> = {}; let hostCalls = 0, overflow = 0;
  let aborted: SandboxError['kind'] | null = null, cpuUsed = 0, deadline = Infinity;
  let finished: { ok: boolean; payload: any } | null = null;
  const pending = new Set<Promise<void>>(); const deferreds: any[] = [];
  let wake: () => void = () => {}; const wallP = new Promise<void>((r) => (wake = r));
  let QJS: any, rt: any, vm: any, disposed = false, failedRun = true;
  const wall = setTimeout(() => { aborted ??= 'timeout'; wake(); }, lim.wallMs);

  const fail = (error: SandboxError): SandboxResult => ({ ok: false, error: { ...error, message: o.redact(error.message) }, logs, cpuMs: Math.round(cpuUsed), wallMs: Math.round(performance.now() - t0), hostCalls });
  const addLog = (lvl: string, msg: string) => {
    if (logs.length >= LIMITS.maxLogLines || logBytes >= LIMITS.maxLogBytes) { if (logs.length === LIMITS.maxLogLines || logBytes >= LIMITS.maxLogBytes) { if (logs[logs.length - 1] !== '… (log truncated)') logs.push('… (log truncated)'); } return; }
    const line = o.redact((lvl === 'log' || lvl === 'info' ? '' : lvl + ': ') + String(msg).slice(0, 1000)); logBytes += line.length; logs.push(line);
  };
  const enter = <T>(f: () => T): T => { const s = performance.now(); deadline = s + Math.max(1, lim.cpuMs - cpuUsed); try { return f(); } finally { cpuUsed += performance.now() - s; deadline = Infinity; } };

  try {
    QJS = await freshModule();
    rt = QJS.newRuntime();
    rt.setMemoryLimit(lim.memoryBytes);
    rt.setMaxStackSize(lim.stackBytes);
    rt.setInterruptHandler(() => { if (aborted) return true; if (performance.now() > deadline) { aborted ??= 'timeout'; return true; } return false; });
    vm = rt.newContext();

    const respond = (v: unknown) => JSON.stringify({ ok: 1, v });
    const refuse = (message: string, code?: string) => JSON.stringify({ ok: 0, e: { message, code } });
    const fnLog = vm.newFunction('__log', (l: any, m: any) => { addLog(vm.getString(l), vm.getString(m)); });
    const fnSecret = vm.newFunction('__secret', (n: any) => { const v = o.secret(vm.getString(n)); return v === undefined ? vm.undefined : vm.newString(v); });
    const fnDone = vm.newFunction('__done', (ok: any, p: any) => { if (finished) return; try { finished = { ok: vm.getNumber(ok) === 1, payload: JSON.parse(vm.getString(p)) }; } catch { finished = { ok: false, payload: { message: 'worker returned an unreadable result' } }; } });
    const fnCall = vm.newFunction('__call', (opH: any, argsH: any) => {
      const op = vm.getString(opH), raw = vm.getString(argsH);
      const d = vm.newPromise(); deferreds.push(d);
      const settle = (json: string) => { if (disposed || !d.alive) return; const h = vm.newString(json); d.resolve(h); h.dispose(); };
      hostCalls++;
      if (hostCalls > lim.hostCalls) { if (++overflow > 200) aborted = 'limit'; settle(refuse(`host call limit exceeded (${lim.hostCalls} per run)`, 'limit')); return d.handle; }
      const cap = ({ render: LIMITS.renders, claude: LIMITS.claudeCalls, fetch: LIMITS.fetches, ...o.caps } as Record<string, number>)[op];
      counts[op] = (counts[op] ?? 0) + 1;
      if (cap && counts[op] > cap) { settle(refuse(`ctx.${op} limit exceeded (${cap} per run)`, 'limit')); return d.handle; }
      if (!Object.prototype.hasOwnProperty.call(o.ops, op) || raw.length > 600_000) { settle(refuse(`unknown or oversized host call "${String(op).slice(0, 20)}"`, 'bad_call')); return d.handle; }
      const p: Promise<void> = (async () => {
        try {
          const args = JSON.parse(raw);
          if (!args || typeof args !== 'object') throw new Error('bad arguments');
          let v = await o.ops[op](args);
          if (op === 'render') {
            const r = v as Rendered; renderBytes += r.body.length;
            if (renderBytes > 24_000_000) throw new Error('too much rendered output in one run');
            const id = renders.size + 1; renders.set(id, r);
            v = { id, type: r.type, format: r.format, width: r.width, height: r.height, bytes: r.body.length };
          }
          settle(respond(v));
        } catch (e: any) { settle(refuse(o.redact(String(e?.message ?? e)).slice(0, 2000), e?.code)); }
      })().finally(() => pending.delete(p));
      pending.add(p);
      return d.handle;
    });
    for (const [name, fn] of [['__log', fnLog], ['__secret', fnSecret], ['__done', fnDone], ['__call', fnCall]] as const) { vm.setProp(vm.global, name, fn); fn.dispose(); }

    const pre = enter(() => vm.evalCode(PRELUDE, 'prelude.js'));
    vm.unwrapResult(pre).dispose();
    const boot = vm.getProp(vm.global, '__boot');
    // wrapper keeps the worker on the same line numbers as the TypeScript source it came from
    const factoryRes = enter(() => vm.evalCode('(function (exports, module) { "use strict"; ' + o.js + '\n})', 'worker.js'));
    if (factoryRes.error) { const e = vm.dump(factoryRes.error); factoryRes.error.dispose(); boot.dispose(); return fail(toError(e, aborted, 'syntax')); }
    const cfg = vm.newString(JSON.stringify({ params: o.params, format: o.format, worker: o.worker, seed: o.seed ?? hashSeed(JSON.stringify(Object.entries(o.params).sort())) }));
    const start = enter(() => vm.callFunction(boot, vm.undefined, factoryRes.value, cfg));
    cfg.dispose(); factoryRes.value.dispose(); boot.dispose();
    if (start.error) { const e = vm.dump(start.error); start.error.dispose(); return fail(toError(e, aborted)); }
    start.value.dispose();

    // pump: run the VM's job queue; when it is idle, wait for host calls (render, claude, fetch) to resolve
    let idle = 0;
    while (!finished && !aborted) {
      // small batches: a tight promise loop (try { await ctx.x() } catch {}) must not be able to starve the CPU check or the wall timer
      const r = enter(() => rt.executePendingJobs(64));
      if (r.error) { const e = vm.dump(r.error); r.error.dispose(); if (!finished) return fail(toError(e, aborted)); break; }
      if (cpuUsed >= lim.cpuMs) aborted ??= 'timeout';
      if (finished || aborted) break;
      if (r.value >= 64) { await new Promise<void>((ok) => setImmediate(ok)); continue; }
      if (pending.size) { idle = 0; await Promise.race([Promise.race(pending), wallP]); continue; }
      if (r.value === 0 && ++idle > 2) { return fail({ kind: 'error', name: 'Error', message: 'The worker never finished: it is waiting on a promise that will never resolve.' }); }
    }
    if (aborted && !finished) return fail(aborted === 'timeout' ? { kind: 'timeout', name: 'Timeout', message: cpuUsed >= lim.cpuMs - 5 ? `The worker used too much CPU (limit ${lim.cpuMs} ms of JavaScript time).` : `The worker did not finish within ${Math.round(lim.wallMs / 1000)} s.` } : { kind: aborted, name: 'Aborted', message: aborted === 'limit' ? 'The worker flooded the host with calls and was stopped.' : 'The worker was stopped.' });
    const f = finished as { ok: boolean; payload: any } | null;
    if (!f) return fail({ kind: 'error', name: 'Error', message: 'The worker did not return anything.' });
    if (!f.ok) return fail(toError(f.payload, aborted));
    const r = renders.get(Number(f.payload?.id));
    if (!r) return fail({ kind: 'error', name: 'Error', message: 'The worker did not return a render result.' });
    failedRun = false;
    return { ok: true, render: r, logs, cpuMs: Math.round(cpuUsed), wallMs: Math.round(performance.now() - t0), hostCalls };
  } catch (e: any) {
    return fail({ kind: /memory/i.test(String(e?.message)) ? 'memory' : 'error', name: 'SandboxError', message: String(e?.message ?? e) });
  } finally {
    clearTimeout(wall);
    disposed = true;
    for (const d of deferreds) { try { if (d.alive) d.dispose(); } catch {} }
    // The WASM instance is thrown away after every run, so after a failure (OOM can leave QuickJS's heap half-freed) we just drop it.
    if (!failedRun) { try { vm?.dispose(); } catch {} try { rt?.dispose(); } catch {} }
  }
}

function toError(e: any, aborted: string | null, fallbackKind: SandboxError['kind'] = 'error'): SandboxError {
  const name = String(e?.name ?? 'Error'), message = String(e?.message ?? (typeof e === 'string' ? e : 'worker failed'));
  const m = String(e?.stack ?? '').match(/worker\.js:(\d+)(?::(\d+))?/);
  const kind: SandboxError['kind'] = aborted === 'timeout' || /interrupted/i.test(message) ? 'timeout' : /out of memory|string too long|too many/i.test(message) ? 'memory' : e?.code === 'limit' ? 'limit' : fallbackKind;
  const msg = kind === 'timeout' ? 'The worker used too much CPU time and was stopped.' : kind === 'memory' ? `The worker ran out of memory (limit ${LIMITS.memoryBytes / 1048576} MB).` : message;
  return { kind, name, message: msg, line: m ? Number(m[1]) : undefined, column: m?.[2] ? Number(m[2]) : undefined, code: e?.code ? String(e.code) : undefined };
}
