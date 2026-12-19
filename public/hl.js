/* Tiny syntax highlighter: html, css, js, ts, sh, rust, http, url, tree, generic. No dependencies.
   - <pre|code data-lang="js|html|css|sh|rust|http|url|tree|generic|auto">  (auto splits on blank lines and detects each part)
   - <div class="ed"><textarea data-lang="html"></textarea></div>  becomes a live-highlighted editor
   - pre elements whose text is filled in later by script are re-highlighted automatically. */
(() => {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const sp = (c, s) => '<span class="tk-' + c + '">' + esc(s) + '</span>';
  const KW_JS = new Set('import export from default const let var function return if else for while of in new await async try catch throw class extends typeof instanceof void null undefined true false this switch case break continue yield'.split(' '));
  // TypeScript = JavaScript plus these (only used by data-lang="ts"), and the builtin type names get the type colour
  const KW_TS = new Set([...KW_JS, ...'interface type enum implements readonly as satisfies keyof declare abstract public private protected static is infer namespace'.split(' ')]);
  const TS_TYPES = new Set('string number boolean any unknown never object bigint symbol Promise Record Partial Array Map Set Ctx Result RenderOptions Format'.split(' '));
  const KW_RS = new Set('use let mut fn pub struct enum impl trait mod crate self Self match if else for while loop return as ref const static move async await dyn where type unsafe true false'.split(' '));

  const css = (src) => {
    let out = '', m, depth = 0;
    const re = /(\/\*[\s\S]*?\*\/)|("[^"]*"|'[^']*')|(#[0-9a-fA-F]{3,8}\b)|(-?\d*\.?\d+(?:px|em|rem|%|deg|s|ms|vw|vh|fr)?)|([A-Za-z-]+)(?=\()|([A-Za-z-]+)(?=\s*:)|([{}])|([.#]?[A-Za-z_][\w-]*)|([\s\S])/g;
    while ((m = re.exec(src))) {
      if (m[1]) out += sp('com', m[1]);
      else if (m[2]) out += sp('str', m[2]);
      else if (m[3]) out += sp('num', m[3]);
      else if (m[4] && depth > 0) out += sp('num', m[4]);
      else if (m[5]) out += sp('fn', m[5]);
      else if (m[6] && depth > 0) out += sp('prop', m[6]);
      else if (m[7]) { depth += m[7] === '{' ? 1 : -1; if (depth < 0) depth = 0; out += sp('pun', m[7]); }
      else if (m[8] && depth === 0) out += sp('sel', m[8]);
      else out += esc(m[0]);
    }
    return out;
  };

  const html = (src) => {
    let out = '', m;
    const re = /(<!--[\s\S]*?-->)|(<\/?)([A-Za-z][\w-]*)((?:\s+[^\s"'>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*)(\s*\/?>)|([^<]+|<)/g;
    while ((m = re.exec(src))) {
      if (m[1]) out += sp('com', m[1]);
      else if (m[3]) {
        out += sp('pun', m[2]) + sp('tag', m[3]);
        out += m[4].replace(/(\s+)([^\s"'>\/=]+)(?:(\s*=\s*)("[^"]*"|'[^']*'|[^\s"'>]+))?/g, (_, s, n, eq, v) => {
          let val = '';
          if (v) {
            const q = v[0] === '"' || v[0] === "'" ? v[0] : '';
            val = n.toLowerCase() === 'style' && q ? sp('pun', q) + css(v.slice(1, -1)) + sp('pun', q) : sp('str', v);
          }
          return esc(s) + sp('attr', n) + (eq ? sp('pun', eq) + val : '');
        });
        out += sp('pun', m[5]);
      } else out += esc(m[6]);
    }
    return out;
  };

  const js = (src, ts) => {
    const KW = ts ? KW_TS : KW_JS;
    let out = '', m;
    const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`(?:\\[\s\S]|[^`\\])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(\b\d[\d_]*\.?\d*\b)|([A-Za-z_$][\w$]*)(?=\s*\()|([A-Za-z_$][\w$]*)|([{}()\[\];,.=<>:+\-*/!&|?]+)|([\s\S])/g;
    let prev = '';
    while ((m = re.exec(src))) {
      if (m[1]) out += sp('com', m[1]);
      else if (m[2]) out += sp('str', m[2]);
      else if (m[3]) out += sp('num', m[3]);
      else if (m[4]) out += KW.has(m[4]) ? sp('kw', m[4]) : sp('fn', m[4]);
      else if (m[5]) out += KW.has(m[5]) ? sp('kw', m[5]) : (ts && TS_TYPES.has(m[5])) || /^[A-Z]/.test(m[5]) ? sp('type', m[5]) : prev === '.' ? sp('prop', m[5]) : esc(m[5]);
      else if (m[6]) out += sp('pun', m[6]);
      else out += esc(m[0]);
      if (m[0].trim()) prev = m[0].slice(-1);
    }
    return out;
  };

  const rust = (src) => {
    let out = '', m;
    const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*")|(\b\d[\d_]*\.?\d*\w*\b)|([A-Za-z_]\w*!)|([A-Za-z_]\w*)(?=\s*\()|([A-Za-z_]\w*)|([{}()\[\];,.=<>:+\-*/!&|?]+)|([\s\S])/g;
    while ((m = re.exec(src))) {
      if (m[1]) out += sp('com', m[1]);
      else if (m[2]) out += sp('str', m[2]);
      else if (m[3]) out += sp('num', m[3]);
      else if (m[4]) out += sp('fn', m[4]);
      else if (m[5]) out += KW_RS.has(m[5]) ? sp('kw', m[5]) : sp('fn', m[5]);
      else if (m[6]) out += KW_RS.has(m[6]) ? sp('kw', m[6]) : /^[A-Z]/.test(m[6]) ? sp('type', m[6]) : esc(m[6]);
      else if (m[7]) out += sp('pun', m[7]);
      else out += esc(m[0]);
    }
    return out;
  };

  // works on the RAW string and escapes each piece itself, so the visible text is never altered
  const url = (s) => {
    const m = s.match(/^(https?:\/\/)([^\/?#\s]+)([^?#\s]*)(\?[^#\s]*)?([\s\S]*)$/);
    if (!m) return esc(s);
    const q = m[4] || '';
    return sp('pun', m[1]) + sp('tag', m[2]) + sp('str', m[3]) +
      q.replace(/([?&])([^=&]*)(=)?([^&]*)/g, (_, a, k, eq, v) => sp('pun', a) + sp('attr', k) + (eq ? sp('pun', '=') + sp('str', v) : '')) + esc(m[5]);
  };

  const sh = (src) => src.split('\n').map((line) => {
    if (/^\s*#/.test(line)) return sp('com', line);
    let first = true;
    return line.replace(/(\s+)|("[^"]*"|'[^']*')|(https?:\/\/[^\s"']+)|(\$[A-Za-z_]\w*)|(--?[A-Za-z][\w-]*)|([^\s"']+)/g, (a, ws, str, u, v, flag, w) => {
      if (ws) return ws;
      if (str) { first = false; return sp('str', str); }
      if (u) { first = false; return url(u); }
      if (v) { first = false; return sp('num', v); }
      if (flag) { first = false; return sp('attr', flag); }
      const r = first ? sp('fn', w) : esc(w); first = false; return r;
    });
  }).join('\n');

  const tree = (src) => src.split('\n').map((line) => {
    const c = line.indexOf('  #'), body = c >= 0 ? line.slice(0, c) : line, com = c >= 0 ? line.slice(c) : '';
    const r = body.replace(/([A-Za-z0-9_.@\-<>\/]+\/)(?=\s|$)|([A-Za-z0-9_.@\-<>]+\.[A-Za-z0-9]+)(?=\s|$)/g, (a, d, f) => d ? sp('tag', d) : sp('str', f));
    return r.includes('<span') ? r.replace(/(^|\n)([^<]*?)(?=<span|$)/g, (m, a, b) => a + esc(b)).replace(/(<\/span>)([^<]+)/g, (m, a, b) => a + esc(b)) + (com ? sp('com', com) : '') : esc(body) + (com ? sp('com', com) : '');
  }).join('\n');

  const generic = (src) => {
    let out = '', m;
    const re = /(\/\/[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(\b\d[\d_]*\.?\d*\b)|([A-Za-z_$][\w$]*)(?=\s*\()|([A-Za-z_$][\w$]*)|([\s\S])/g;
    const KW = new Set('def class import from as return if elif else for while in not and or is None True False nil true false null func package var let const fn use pub require include echo print puts function new end do then begin using namespace public private static void int string foreach try catch except raise throw async await'.split(' '));
    while ((m = re.exec(src))) {
      if (m[1]) out += sp('com', m[1]);
      else if (m[2]) out += sp('str', m[2]);
      else if (m[3]) out += sp('num', m[3]);
      else if (m[4]) out += KW.has(m[4]) ? sp('kw', m[4]) : sp('fn', m[4]);
      else if (m[5]) out += KW.has(m[5]) ? sp('kw', m[5]) : /^[A-Z]/.test(m[5]) ? sp('type', m[5]) : esc(m[5]);
      else out += esc(m[0]);
    }
    return out;
  };
  const http = (src) => src.replace(/^(GET|POST|PUT|PATCH|DELETE|HEAD)(\s+)(\S+)([\s\S]*)$/, (_, v, ws, u, rest) => sp('kw', v) + ws + url(u) + esc(rest));

  const detect = (s) => {
    const t = s.trim();
    if (/^(GET|POST|PUT|PATCH|DELETE|HEAD)\s+https?:\/\//.test(t)) return 'http';
    if (/^[{\[]/.test(t)) return 'js';
    if (/^(claude|docker)\b/.test(t)) return 'sh';
    if (/^https?:\/\//.test(t) && !/\s/.test(t)) return 'url';
    if (/^</.test(t)) return 'html';
    if (/^(npm|npx|cargo|curl|git|pnpm|yarn|node|\$)\b/.test(t)) return 'sh';
    if (/^(let|use|fn|pub|mod)\b/.test(t) || /\bsumi::/.test(t)) return 'rust';
    if (/^(import|export|const|await|async|function|\/\/|\/\*)\b/.test(t) || /\b(await|=>)\b/.test(t)) return 'js';
    if (/[{;]\s*$/m.test(t) && /:\s*[^;]+;/.test(t)) return 'css';
    return 'generic';
  };
  const LANG = { html, css, js, ts: (src) => js(src, true), rust, sh, tree, url, http, generic };
  const render = (src, lang) => {
    if (lang === 'auto') return src.split(/(\n{2,})/).map((part, i) => (i % 2 ? esc(part) : render(part, detect(part)))).join('');
    const f = LANG[lang];
    return f ? f(src) : esc(src);
  };

  function paint(pre) {
    const src = pre.textContent;
    if (pre.__src === src) return;
    const lang = pre.dataset.lang || 'auto';
    pre.__src = src;
    const now = Date.now();
    pre.__n = (pre.__t && now - pre.__t < 1000 ? pre.__n : 0) + 1; pre.__t = now;
    pre.__busy = true;
    if (pre.__n > 8) { pre.textContent = src; }   // runaway guard: show plain text
    else {
      const html = render(src, lang);
      pre.innerHTML = html;
      if (pre.textContent !== src) { pre.textContent = src; pre.__plain = true; }  // a tokenizer altered the text: keep the original
    }
    pre.__busy = false;
  }

  const watch = (pre) => {
    paint(pre);
    new MutationObserver(() => { if (!pre.__busy) paint(pre); }).observe(pre, { childList: true, characterData: true, subtree: true });
  };

  function editor(ta) {
    if (ta.__ed) return; ta.__ed = true;
    const cs = getComputedStyle(ta);
    const wrap = document.createElement('div'); wrap.className = 'ed';
    const pre = document.createElement('pre'); pre.className = 'ed-hl'; pre.setAttribute('aria-hidden', 'true');
    // mirror the textarea's own box so the colours line up exactly
    const bw = cs.borderTopWidth;
    Object.assign(pre.style, { inset: bw, padding: cs.padding, fontFamily: cs.fontFamily, fontSize: cs.fontSize, fontWeight: cs.fontWeight, lineHeight: cs.lineHeight, letterSpacing: cs.letterSpacing, tabSize: cs.tabSize, background: cs.backgroundColor, borderRadius: cs.borderRadius });
    ta.parentNode.insertBefore(wrap, ta); wrap.append(pre, ta);
    ta.setAttribute('wrap', 'off');
    wrap.hidden = ta.hidden;
    new MutationObserver(() => { wrap.hidden = ta.hidden; }).observe(ta, { attributes: true, attributeFilter: ['hidden'] });
    const lang = ta.dataset.lang || 'auto';
    const sync = () => { pre.innerHTML = render(ta.value, lang) + '\n'; pre.scrollTop = ta.scrollTop; pre.scrollLeft = ta.scrollLeft; };
    ta.addEventListener('input', sync);
    ta.addEventListener('scroll', () => { pre.scrollTop = ta.scrollTop; pre.scrollLeft = ta.scrollLeft; });
    // programmatic .value changes do not fire "input": patch the setter so the colours follow
    const d = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value');
    Object.defineProperty(ta, 'value', { get() { return d.get.call(this); }, set(v) { d.set.call(this, v); sync(); }, configurable: true });
    sync();
  }

  function init() {
    document.querySelectorAll('pre[data-lang],code[data-lang]').forEach(watch);
    document.querySelectorAll('textarea[data-lang]').forEach(editor);
  }
  window.sumiHL = { render, detect, paint, watch, editor, init };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
