// Environment-neutral {{expr}} evaluator shared by the Node and browser builds.
// Tiny safe expression evaluator for {{ t*360 }}, {{ sin(t*6.283)*20 }} ... (no eval).
export function evalExpr(src, vars) {
  const toks = src.match(/\d*\.?\d+|[a-z]+|[-+*/%(),]/gi);
  if (!toks || toks.join('') !== src.replace(/\s+/g, '')) throw new Error(`Bad expression: {{${src}}}`);
  let i = 0;
  const FN = { sin: Math.sin, cos: Math.cos, abs: Math.abs, round: Math.round, floor: Math.floor, ceil: Math.ceil, sqrt: Math.sqrt, min: Math.min, max: Math.max };
  const peek = () => toks[i], next = () => toks[i++];
  function primary() {
    const t = next();
    if (t === undefined) throw new Error('Bad expression');
    if (t === '(') { const v = sum(); if (next() !== ')') throw new Error('Missing )'); return v; }
    if (t === '-') return -primary();
    if (t === '+') return primary();
    if (/^[\d.]/.test(t)) return parseFloat(t);
    const name = t.toLowerCase();
    if (peek() === '(') { next(); const args = []; if (peek() !== ')') { do args.push(sum()); while (peek() === ',' && next()); } if (next() !== ')') throw new Error('Missing )'); if (!FN[name]) throw new Error(`Unknown function ${name}`); return FN[name](...args); }
    if (name === 'pi') return Math.PI;
    if (name in vars) return vars[name];
    throw new Error(`Unknown variable ${name}`);
  }
  function prod() { let v = primary(); while (['*', '/', '%'].includes(peek())) { const o = next(), r = primary(); v = o === '*' ? v * r : o === '/' ? v / r : v % r; } return v; }
  function sum() { let v = prod(); while (['+', '-'].includes(peek())) { const o = next(), r = prod(); v = o === '+' ? v + r : v - r; } return v; }
  const out = sum();
  if (i !== toks.length) throw new Error(`Bad expression: {{${src}}}`);
  return Math.round(out * 1000) / 1000;
}


export const fillFrame = (text, vars) => String(text).replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (m, e) => (/^[\w\s.+\-*/%(),]+$/.test(e) ? String(evalExpr(e, vars)) : m));
