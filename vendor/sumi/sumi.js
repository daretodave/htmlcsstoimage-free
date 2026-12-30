/*!
 * Sumi (browser build): HTML + CSS to PNG/GIF in WebAssembly. MIT.
 * https://github.com/daretodave/sumi
 *
 *   import Sumi from 'https://www.dave.blue/lib/sumi/sumi.js';
 *   img.src = await Sumi.toDataURL('<h1>Hi</h1>', { width: 600 });
 *
 * Or without any JS: <script type="module" src=".../sumi.js"></script> and
 *   <img data-sumi="?html=<h1>Hi</h1>&width=600&height=300">
 */

// ---- wasm-bindgen glue (generated; see wasm/tools/build.mjs) ------------------------------
function loadGlue() {
/**
 * Registers a TTF/OTF face under the CSS family `name`. The first family added becomes the default
 * (unless one is called "Inter"). Re-adding the same name/weight/italic replaces the face.
 * @param {string} name
 * @param {Uint8Array | number[]} data
 * @param {number | null} [weight]
 * @param {boolean | null} [italic]
 */
function addFont(name, data, weight, italic) {
    const val3 = +(isLikeNone(weight) ? Number.MAX_SAFE_INTEGER : (weight) >>> 0);
    let ptr0, len0, ptr1, len1;
    try {
        ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passArray8ToWasm0(data, wasm.__wbindgen_malloc);
        len1 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    wasm.addFont(ptr0, len0, ptr1, len1, val3, isLikeNone(italic) ? 0xFFFFFF : italic ? 1 : 0);
}

/**
 * Optional engine features compiled into this wasm (empty for the slim build).
 * @returns {string[]}
 */
function features() {
    const ret = wasm.features();
    var v1 = getArrayJsValueFromWasm0(ret[0], ret[1]);
    wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
    return v1;
}

/**
 * Number of registered fonts.
 * @returns {number}
 */
function fontCount() {
    const ret = wasm.fontCount();
    return ret >>> 0;
}

/**
 * Box tree as a JSON string (absolute CSS px).
 * @param {string} html
 * @param {any} opts
 * @returns {string}
 */
function layoutJson(html, opts) {
    let deferred2_0;
    let deferred2_1;
    try {
        const ptr0 = passStringToWasm0(html, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.layoutJson(ptr0, len0, opts);
        deferred2_0 = ret[0];
        deferred2_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
    }
}

/**
 * Renders HTML + CSS to a `data:image/png;base64,...` URL.
 * @param {string} html
 * @param {any} opts
 * @returns {string}
 */
function renderDataUrl(html, opts) {
    let deferred3_0;
    let deferred3_1;
    try {
        const ptr0 = passStringToWasm0(html, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.renderDataUrl(ptr0, len0, opts);
        var ptr2 = ret[0];
        var len2 = ret[1];
        if (ret[3]) {
            ptr2 = 0; len2 = 0;
            throw takeFromExternrefTable0(ret[2]);
        }
        deferred3_0 = ptr2;
        deferred3_1 = len2;
        return getStringFromWasm0(ptr2, len2);
    } finally {
        wasm.__wbindgen_free(deferred3_0, deferred3_1, 1);
    }
}

/**
 * Renders an animated GIF. `{{t}}` `{{i}}` `{{n}}` `{{s}}` placeholders are evaluated per frame.
 * @param {string} html
 * @param {any} opts
 * @returns {Uint8Array}
 */
function renderGif(html, opts) {
    const ptr0 = passStringToWasm0(html, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.renderGif(ptr0, len0, opts);
    if (ret[3]) {
        throw takeFromExternrefTable0(ret[2]);
    }
    var v2 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
    return v2;
}

/**
 * Renders HTML + CSS to PNG bytes.
 * @param {string} html
 * @param {any} opts
 * @returns {Uint8Array}
 */
function renderPng(html, opts) {
    const ptr0 = passStringToWasm0(html, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.renderPng(ptr0, len0, opts);
    if (ret[3]) {
        throw takeFromExternrefTable0(ret[2]);
    }
    var v2 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
    return v2;
}

/**
 * Engine tier of this wasm: "slim", "full" or "max".
 * @returns {string}
 */
function tier() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.tier();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}
function __wbg_get_imports() {
    const import0 = {
        __proto__: null,
        __wbg___wbindgen_boolean_get_4f1baf9a00be3c74: function(arg0) {
            const v = arg0;
            const ret = typeof(v) === 'boolean' ? v : undefined;
            return isLikeNone(ret) ? 0xFFFFFF : ret ? 1 : 0;
        },
        __wbg___wbindgen_is_falsy_d864b623500ae65d: function(arg0) {
            const ret = !arg0;
            return ret;
        },
        __wbg___wbindgen_is_null_c22311b1cc228e3a: function(arg0) {
            const ret = arg0 === null;
            return ret;
        },
        __wbg___wbindgen_is_object_8b968c3ab8e96595: function(arg0) {
            const val = arg0;
            const ret = typeof(val) === 'object' && val !== null;
            return ret;
        },
        __wbg___wbindgen_is_undefined_be5b34249ff1fc15: function(arg0) {
            const ret = arg0 === undefined;
            return ret;
        },
        __wbg___wbindgen_number_get_934b640d0889af78: function(arg0, arg1) {
            const obj = arg1;
            const ret = typeof(obj) === 'number' ? obj : undefined;
            getDataViewMemory0().setFloat64((arg0 >>> 0) + 8 * 1, isLikeNone(ret) ? 0 : ret, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, !isLikeNone(ret), true);
        },
        __wbg___wbindgen_string_get_7ce8eee7fd327545: function(arg0, arg1) {
            const obj = arg1;
            const ret = typeof(obj) === 'string' ? obj : undefined;
            var ptr1 = isLikeNone(ret) ? 0 : passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            var len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
        },
        __wbg___wbindgen_throw_4c88d8bf264fd984: function(arg0, arg1) {
            throw new Error(getStringFromWasm0(arg0, arg1));
        },
        __wbg_from_eac91875c8a5ffa4: function(arg0) {
            const ret = Array.from(arg0);
            return ret;
        },
        __wbg_get_2080c49015e35254: function() { return handleError(function (arg0, arg1) {
            const ret = Reflect.get(arg0, arg1);
            return ret;
        }, arguments); },
        __wbg_get_unchecked_e6325ad374eff861: function(arg0, arg1) {
            const ret = arg0[arg1 >>> 0];
            return ret;
        },
        __wbg_isArray_bcf1376d0d732d08: function(arg0) {
            const ret = Array.isArray(arg0);
            return ret;
        },
        __wbg_length_b03a0fabb109b1e9: function(arg0) {
            const ret = arg0.length;
            return ret;
        },
        __wbindgen_generic_0000000000000001: function(arg0, arg1) {
            // Cast intrinsic for `Ref(String) -> Externref`.
            const ret = getStringFromWasm0(arg0, arg1);
            return ret;
        },
        __wbindgen_init_externref_table: function() {
            const table = wasm.__wbindgen_externrefs;
            table.set(0, undefined);
            table.set(1024, undefined);
            table.set(1025, null);
            table.set(1026, true);
            table.set(1027, false);
        },
    };
    return {
        __proto__: null,
        "./sumi_bg.js": import0,
    };
}

function addToExternrefTable0(obj) {
    const idx = wasm.__externref_table_alloc();
    wasm.__wbindgen_externrefs.set(idx, obj);
    return idx;
}

function getArrayJsValueFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    const mem = getDataViewMemory0();
    const result = [];
    for (let i = ptr; i < ptr + 4 * len; i += 4) {
        result.push(wasm.__wbindgen_externrefs.get(mem.getUint32(i, true)));
    }
    wasm.__externref_drop_slice(ptr, len);
    return result;
}

function getArrayU8FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint8ArrayMemory0().subarray(ptr / 1, ptr / 1 + len);
}

let cachedDataViewMemory0 = null;
function getDataViewMemory0() {
    if (cachedDataViewMemory0 === null || cachedDataViewMemory0.buffer.detached === true || (cachedDataViewMemory0.buffer.detached === undefined && cachedDataViewMemory0.buffer !== wasm.memory.buffer)) {
        cachedDataViewMemory0 = new DataView(wasm.memory.buffer);
    }
    return cachedDataViewMemory0;
}

function getStringFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return decodeText(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}

let cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
    if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
        cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
    }
    return cachedUint8ArrayMemory0;
}

function handleError(f, args) {
    try {
        return f.apply(this, args);
    } catch (e) {
        const idx = addToExternrefTable0(e);
        wasm.__wbindgen_exn_store(idx);
    }
}

function isLikeNone(x) {
    return x === undefined || x === null;
}

function passArray8ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 1, 1) >>> 0;
    getUint8ArrayMemory0().set(arg, ptr / 1);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passStringToWasm0(arg, malloc, realloc) {
    if (realloc === undefined) {
        const buf = cachedTextEncoder.encode(arg);
        const ptr = malloc(buf.length, 1) >>> 0;
        getUint8ArrayMemory0().subarray(ptr, ptr + buf.length).set(buf);
        WASM_VECTOR_LEN = buf.length;
        return ptr;
    }

    let len = arg.length;
    let ptr = malloc(len, 1) >>> 0;

    const mem = getUint8ArrayMemory0();

    let offset = 0;

    for (; offset < len; offset++) {
        const code = arg.charCodeAt(offset);
        if (code > 0x7F) break;
        mem[ptr + offset] = code;
    }
    if (offset !== len) {
        if (offset !== 0) {
            arg = arg.slice(offset);
        }
        ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
        const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
        const ret = cachedTextEncoder.encodeInto(arg, view);

        offset += ret.written;
        ptr = realloc(ptr, len, offset, 1) >>> 0;
    }

    WASM_VECTOR_LEN = offset;
    return ptr;
}

function takeFromExternrefTable0(idx) {
    const value = wasm.__wbindgen_externrefs.get(idx);
    wasm.__externref_table_dealloc(idx);
    return value;
}

let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
cachedTextDecoder.decode();
const MAX_SAFARI_DECODE_BYTES = 2146435072;
let numBytesDecoded = 0;
function decodeText(bytes) {
    numBytesDecoded += bytes.length;
    if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
        cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
        cachedTextDecoder.decode();
        numBytesDecoded = bytes.length;
    }
    return cachedTextDecoder.decode(bytes);
}

const cachedTextEncoder = new TextEncoder();

if (!('encodeInto' in cachedTextEncoder)) {
    cachedTextEncoder.encodeInto = function (arg, view) {
        const buf = cachedTextEncoder.encode(arg);
        view.set(buf);
        return {
            read: arg.length,
            written: buf.length
        };
    };
}

let WASM_VECTOR_LEN = 0;

let wasmModule, wasmInstance, wasm;
function __wbg_finalize_init(instance, module) {
    wasmInstance = instance;
    wasm = instance.exports;
    wasmModule = module;
    cachedDataViewMemory0 = null;
    cachedUint8ArrayMemory0 = null;
    wasm.__wbindgen_start();
    return wasm;
}

async function __wbg_load(module, imports) {
    if (typeof Response === 'function' && module instanceof Response) {
        if (!module.ok) {
            throw new Error(`failed to fetch Wasm: ${module.status} ${module.statusText} fetching '${module.url}'`);
        }

        if (typeof WebAssembly.instantiateStreaming === 'function') {
            try {
                return await WebAssembly.instantiateStreaming(module, imports);
            } catch (e) {
                const validResponse = expectedResponseType(module.type);

                if (validResponse && module.headers.get('Content-Type') !== 'application/wasm') {
                    console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", e);

                } else { throw e; }
            }
        }

        const bytes = await module.arrayBuffer();
        return await WebAssembly.instantiate(bytes, imports);
    } else {
        const instance = await WebAssembly.instantiate(module, imports);

        if (instance instanceof WebAssembly.Instance) {
            return { instance, module };
        } else {
            return instance;
        }
    }

    function expectedResponseType(type) {
        switch (type) {
            case 'basic': case 'cors': case 'default': return true;
        }
        return false;
    }
}

function initSync(module) {
    if (wasm !== undefined) return wasm;


    if (module !== undefined) {
        if (Object.getPrototypeOf(module) === Object.prototype) {
            ({module} = module)
        } else {
            console.warn('using deprecated parameters for `initSync()`; pass a single object instead')
        }
    }

    const imports = __wbg_get_imports();
    if (!(module instanceof WebAssembly.Module)) {
        module = new WebAssembly.Module(module);
    }
    const instance = new WebAssembly.Instance(module, imports);
    return __wbg_finalize_init(instance, module);
}

let __wbg_init_promise;
async function __wbg_init(module_or_path) {
    if (wasm !== undefined) return wasm;
    if (__wbg_init_promise === undefined) {
        __wbg_init_promise = __wbg_init_once(module_or_path);
        __wbg_init_promise.catch(() => { __wbg_init_promise = undefined; });
    }
    return __wbg_init_promise;
}

async function __wbg_init_once(module_or_path) {

    if (module_or_path !== undefined) {
        if (Object.getPrototypeOf(module_or_path) === Object.prototype) {
            ({module_or_path} = module_or_path)
        } else {
            console.warn('using deprecated parameters for the initialization function; pass a single object instead')
        }
    }

    if (module_or_path === undefined) {
        module_or_path = new URL('sumi_bg.wasm', import.meta.url);
    }
    const imports = __wbg_get_imports();

    if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
        module_or_path = fetch(module_or_path);
    }

    const { instance, module } = await __wbg_load(await module_or_path, imports);

    return __wbg_finalize_init(instance, module);
}


  return { init: initSync, addFont, fontCount, renderPng, renderDataUrl, renderGif, layoutJson, tier, features };
}

// ---- wrapper ---------------------------------------------------------------------------------
const BASE = new URL('.', import.meta.url);
const DEFAULT_FONTS = [
  { name: 'Inter', url: new URL('fonts/Inter-400.ttf', BASE).href, weight: 400 },
  { name: 'Inter', url: new URL('fonts/Inter-700.ttf', BASE).href, weight: 700 },
];

const cfg = { wasmUrl: new URL('sumi_bg.wasm', import.meta.url).href, wasmBytes: null, fonts: DEFAULT_FONTS };
let wasmModule = null; // compiled WebAssembly.Module (kept so a trapped instance can be replaced)
let glue = null;
let fontData = []; // resolved fonts: { name, bytes, weight, italic }
let readyPromise = null;
let wasmSize = 0;

async function fetchBytes(url, what) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Sumi: failed to load ${what} (${res.status} ${url})`);
  return new Uint8Array(await res.arrayBuffer());
}

async function resolveFont(f) {
  if (f.bytes || f.data) return { name: f.name, bytes: new Uint8Array(f.bytes || f.data), weight: f.weight || 400, italic: !!f.italic };
  return { name: f.name, bytes: await fetchBytes(f.url, `font ${f.name}`), weight: f.weight || 400, italic: !!f.italic };
}

async function instantiate() {
  glue = loadGlue();
  glue.init({ module: wasmModule });
  for (const f of fontData) glue.addFont(f.name, f.bytes, f.weight, f.italic);
}

function ready() {
  if (!readyPromise) {
    readyPromise = (async () => {
      const src = cfg.wasmBytes;
      if (src instanceof WebAssembly.Module) wasmModule = src;
      else {
        const bytes = src ? new Uint8Array(src) : await fetchBytes(cfg.wasmUrl, 'sumi_bg.wasm');
        wasmSize = bytes.byteLength;
        wasmModule = await WebAssembly.compile(bytes);
      }
      if (cfg.fonts) fontData = await Promise.all(cfg.fonts.map(resolveFont));
      await instantiate();
    })().catch((e) => {
      readyPromise = null; // allow retry
      throw e;
    });
  }
  return readyPromise;
}

const isTrap = (e) => typeof WebAssembly !== 'undefined' && e instanceof WebAssembly.RuntimeError;

/** Runs a wasm call; a trap (panic=abort) poisons the instance, so replace it for the next call. */
async function call(fn) {
  await ready();
  try {
    return fn(glue);
  } catch (e) {
    if (isTrap(e)) {
      try { await instantiate(); } catch { readyPromise = null; }
      throw new Error('Sumi: internal renderer error (the input hit an unsupported case)');
    }
    throw e instanceof Error ? e : new Error(String(e));
  }
}

const clean = (o) => {
  const out = {};
  if (o) for (const k of Object.keys(o)) if (o[k] !== undefined && o[k] !== null) out[k] = o[k];
  if (out.bg !== undefined && out.background === undefined) out.background = out.bg;
  return out;
};

function bytesToBase64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

const Sumi = {
  version: '0.1.0',

  /**
   * Optional configuration. Safe to call before the first render (nothing is fetched until then).
   * @param {import('./sumi.js').InitOptions} [o]
   */
  async init(o = {}) {
    if (o.wasmUrl) cfg.wasmUrl = new URL(o.wasmUrl, globalThis.location?.href || import.meta.url).href;
    if (o.wasmBytes) cfg.wasmBytes = o.wasmBytes;
    if (o.fonts !== undefined) cfg.fonts = o.fonts || null;
    if (o.eager !== false && (o.eager || o.wasmUrl || o.wasmBytes)) await ready();
    return Sumi;
  },

  /** Registers an extra font (bytes or a URL). */
  async addFont(name, source, o = {}) {
    await ready();
    const f = await resolveFont({ name, ...(typeof source === 'string' ? { url: source } : { bytes: source }), weight: o.weight, italic: o.italic });
    fontData.push(f);
    glue.addFont(f.name, f.bytes, f.weight, f.italic);
  },

  /** Loaded wasm size in bytes (0 before the first render). */
  get wasmSize() { return wasmSize; },

  /** @returns {Promise<string>} engine tier of the loaded wasm: 'slim', 'full' or 'max' */
  tier: () => call((g) => g.tier()),

  /** @returns {Promise<string[]>} optional engine features in the loaded wasm, e.g. ['forms'] ([] for the slim build) */
  features: () => call((g) => g.features()),

  /** @returns {Promise<Uint8Array>} PNG bytes */
  render: (html, opts) => call((g) => g.renderPng(String(html), clean(opts))),

  /** @returns {Promise<string>} `data:image/png;base64,...` */
  toDataURL: (html, opts) => call((g) => g.renderDataUrl(String(html), clean(opts))),

  /** @returns {Promise<Blob>} */
  async toBlob(html, opts) {
    return new Blob([await Sumi.render(html, opts)], { type: 'image/png' });
  },

  /** Draws the render onto a canvas (element or id) and resizes it to the image size. */
  async toCanvas(canvas, html, opts) {
    const c = typeof canvas === 'string' ? document.getElementById(canvas) : canvas;
    if (!c) throw new Error('Sumi.toCanvas: canvas not found');
    const bmp = await createImageBitmap(await Sumi.toBlob(html, opts));
    c.width = bmp.width;
    c.height = bmp.height;
    c.getContext('2d').drawImage(bmp, 0, 0);
    bmp.close?.();
    return c;
  },

  /**
   * Animated GIF. Placeholders {{t}} {{i}} {{n}} {{s}} are evaluated per frame in html and css.
   * @returns {Promise<Uint8Array>}
   */
  renderGif: (html, opts) => call((g) => g.renderGif(String(html), clean(opts))),

  /** Box tree as an object. */
  async layout(html, opts) {
    return JSON.parse(await call((g) => g.layoutJson(String(html), clean(opts))));
  },

  /**
   * Parses `?html=...&css=...&width=...&height=...&scale=...&bg=...` (+ `time`, `fps`, `frameCount`, `loop`, `format=gif`).
   * Values are URL-decoded; the HTML is used as given.
   */
  parseQuery(query) {
    let q = String(query || '').trim();
    const qi = q.indexOf('?');
    if (qi >= 0) q = q.slice(qi + 1);
    const p = new URLSearchParams(q);
    const n = (k) => (p.has(k) && p.get(k) !== '' && Number.isFinite(+p.get(k)) ? +p.get(k) : undefined);
    const opts = {
      css: p.get('css') ?? undefined,
      width: n('width') ?? n('w'),
      height: n('height') ?? n('h'),
      scale: n('scale'),
      background: p.get('bg') || p.get('background') || undefined,
      time: n('time'),
      fps: n('fps'),
      frameCount: n('frameCount') ?? n('frames'),
      loop: p.has('loop') ? p.get('loop') !== '0' && p.get('loop') !== 'false' : undefined,
    };
    const gif = p.get('format') === 'gif' || p.get('gif') === '1' || opts.fps !== undefined || opts.frameCount !== undefined;
    return { html: p.get('html') ?? '', opts: clean(opts), gif };
  },

  /** Renders a query string to a data URL (PNG, or GIF when `format=gif`/`fps`/`frameCount` is present). */
  async fromQuery(query, extra) {
    const { html, opts, gif } = Sumi.parseQuery(query);
    if (!html) throw new Error('Sumi.fromQuery: missing `html` parameter');
    const o = { ...opts, ...clean(extra) };
    if (gif) return 'data:image/gif;base64,' + bytesToBase64(await Sumi.renderGif(html, o));
    return Sumi.toDataURL(html, o);
  },

  /** Hydrates every `<img data-sumi>` under `root`. */
  async hydrate(root = document) {
    const imgs = root.querySelectorAll ? [...root.querySelectorAll('img[data-sumi],img[data-sumi-src]')] : [];
    if (root.matches?.('img[data-sumi],img[data-sumi-src]')) imgs.unshift(root);
    for (const img of imgs) await hydrateImg(img);
  },
};

async function hydrateImg(img) {
  const q = img.getAttribute('data-sumi') ?? img.getAttribute('data-sumi-src');
  if (q === null || img.__sumiDone === q) return;
  img.__sumiDone = q;
  try {
    const url = await Sumi.fromQuery(q);
    img.removeAttribute('data-sumi-error');
    const { opts } = Sumi.parseQuery(q);
    if (opts.scale && opts.scale !== 1 && opts.width && !img.hasAttribute('width') && !img.style.width) img.setAttribute('width', String(opts.width));
    img.src = url;
  } catch (e) {
    img.setAttribute('data-sumi-error', e.message || String(e));
    console.warn('[sumi]', e.message || e, img);
  }
}

// ---- <sumi-img> -------------------------------------------------------------------------------
if (typeof HTMLElement !== 'undefined' && typeof customElements !== 'undefined' && !customElements.get('sumi-img')) {
  customElements.define(
    'sumi-img',
    class SumiImg extends HTMLElement {
      static observedAttributes = ['query', 'html', 'css', 'width', 'height', 'scale', 'bg', 'alt'];
      connectedCallback() {
        if (!this.__img) {
          this.__img = document.createElement('img');
          this.__img.style.cssText = 'display:block;max-width:100%;height:auto';
          this.attachShadow({ mode: 'open' }).append(this.__img);
        }
        this.refresh();
      }
      attributeChangedCallback() {
        if (this.isConnected) this.refresh();
      }
      async refresh() {
        const img = this.__img;
        const q = this.getAttribute('query');
        const alt = this.getAttribute('alt');
        if (alt !== null) img.alt = alt;
        const token = (this.__tok = (this.__tok || 0) + 1);
        try {
          let url;
          if (q !== null) url = await Sumi.fromQuery(q);
          else if (this.hasAttribute('html')) {
            const num = (k) => (this.hasAttribute(k) ? +this.getAttribute(k) : undefined);
            url = await Sumi.toDataURL(this.getAttribute('html'), { css: this.getAttribute('css') ?? undefined, width: num('width'), height: num('height'), scale: num('scale'), background: this.getAttribute('bg') ?? undefined });
          } else return;
          if (token !== this.__tok) return;
          this.removeAttribute('data-sumi-error');
          img.src = url;
        } catch (e) {
          this.setAttribute('data-sumi-error', e.message || String(e));
          console.warn('[sumi]', e.message || e, this);
        }
      }
    },
  );
}

// ---- auto-hydration ----------------------------------------------------------------------------
if (typeof document !== 'undefined' && !globalThis.SUMI_NO_AUTO) {
  const run = () => {
    Sumi.hydrate().catch((e) => console.warn('[sumi]', e));
    new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.type === 'attributes') hydrateImg(m.target);
        else for (const n of m.addedNodes) if (n.nodeType === 1) Sumi.hydrate(n).catch((e) => console.warn('[sumi]', e));
      }
    }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-sumi', 'data-sumi-src'] });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run, { once: true });
  else run();
}
if (typeof globalThis !== 'undefined' && !globalThis.Sumi) globalThis.Sumi = Sumi;

export default Sumi;
export const { render, toDataURL, toBlob, toCanvas, renderGif, fromQuery, init, hydrate, parseQuery, addFont, layout, tier, features } = Sumi;
