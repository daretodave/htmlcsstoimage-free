// Server-side "safe for work" check for any text that can reach the shared gallery or a saved, shareable URL.
// Deterministic (no model call): normalises common evasions, then matches whole words so names like Essex or peacock pass.
// The hateful terms are stored ROT13-encoded so they are not spelled out in the source.
const r13 = (s: string) => s.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 97 + 13) % 26) + 97));
const ENCODED = ["avttre","avttn","snttbg","xvxr","fcvp","puvax","tbbx","jrgonpx","genaal","ergneq"];
const PLAIN = ["porn","porno","pornhub","xxx","nsfw","nude","nudes","naked","sex","sexy","sexting","erotic","orgasm","blowjob","handjob","anal","dildo","vagina","penis","cock","dick","pussy","cum","cumshot","boob","boobs","tit","tits","titty","nipple","nipples","slut","whore","hentai","fetish","bdsm","milf","incest","rape","raped","rapist","molest","pedo","paedo","pedophile","paedophile","loli","lolicon","shota","onlyfans","camgirl","escort","masturbate","masturbation","horny","fuck","fucking","fucker","shit","bitch","cunt","asshole","bastard","wank","wanker","twat","prick","kys","killyourself","suicide","selfharm","nazi","hitler","heil","isis","jihad","terrorist","bomb","massacre","genocide","cocaine","heroin","meth","lsd"];
const WORDS = new Set([...ENCODED.map(r13), ...PLAIN]);
const LONG = [...WORDS].filter((w) => w.length >= 7); // long terms are also caught when letters are spaced or separated

const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's', '!': 'i', '+': 't' };

function normalise(s: string): string {
  return s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[01345 7@$!+]/g, (c) => (c === ' ' ? ' ' : LEET[c] ?? c));
}

/** Visible text of an HTML snippet (tags and style blocks removed, entities decoded). */
export function visibleText(html: string): string {
  return String(html).replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n));
}

export function isSafeText(input: string): boolean {
  const n = normalise(String(input ?? ''));
  if (!n.trim()) return true;
  const tokens = n.split(/[^a-z]+/).filter(Boolean);
  const collapsed = tokens.map((t) => t.replace(/(.)\1{2,}/g, '$1')); // "fuuuck" -> "fuck"
  for (const t of [...tokens, ...collapsed]) if (WORDS.has(t)) return false;
  // adjacent single letters ("s e x", "n.u.d.e"): glue runs of one-letter tokens
  const glued: string[] = []; let run = '';
  for (const t of tokens) { if (t.length === 1) run += t; else { if (run.length > 2) glued.push(run); run = ''; } }
  if (run.length > 2) glued.push(run);
  for (const g of glued) if (WORDS.has(g)) return false;
  const squashed = n.replace(/[^a-z]/g, '');
  for (const w of LONG) if (squashed.includes(w)) return false;
  return true;
}

export const SAFE_MESSAGE = 'Please keep it safe for work: no sexual, hateful, violent or harassing text.';
export function assertSafe(...parts: string[]): void {
  for (const p of parts) if (!isSafeText(p)) throw new Error(SAFE_MESSAGE);
}
