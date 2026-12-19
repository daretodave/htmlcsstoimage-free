import dns from 'node:dns';
import net from 'node:net';
import { Agent, fetch as ufetch } from 'undici';

export function isPrivateIp(ip        )          {
  const l = ip.toLowerCase();
  if (l.startsWith('::ffff:') && l.includes('.')) return isPrivateIp(l.slice(7));
  if (net.isIPv4(l)) {
    const [a, b] = l.split('.').map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
  }
  return l === '::1' || l === '::' || l.startsWith('fc') || l.startsWith('fd') || l.startsWith('fe8') || l.startsWith('fe9') || l.startsWith('fea') || l.startsWith('feb');
}

// Validates the *connected* address, so DNS rebinding can't slip a private IP past the check.
const agent = new Agent({
  connect: {
    lookup(hostname        , options     , cb     ) {
      dns.lookup(hostname, options, (err     , address     , family     ) => {
        if (err) return cb(err);
        const list = Array.isArray(address) ? address.map((a     ) => a.address) : [address];
        if (list.some(isPrivateIp)) return cb(new Error('Blocked: address is not public'));
        cb(null, address, family);
      });
    },
  },
});

                                                                              

/** Fetches a public http(s) URL with SSRF guards: ports 80/443 only, no private IPs, capped redirects/time/size. */
export async function safeFetch(input        , opts                                                             = {})                        {
  const { maxBytes = 1_500_000, timeoutMs = 6000, accept = '*/*', method = 'GET', body: reqBody, headers: extra = {}, allowErrors = false, httpsOnly = false } = opts;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    let url = new URL(input);
    for (let hop = 0; hop <= 4; hop++) {
      if (!/^https?:$/.test(url.protocol)) throw new Error('Only http(s) URLs are allowed');
      if (httpsOnly && url.protocol !== 'https:') throw new Error('Only https:// URLs are allowed');
      const port = url.port || (url.protocol === 'https:' ? '443' : '80');
      if (port !== '80' && port !== '443') throw new Error('Only ports 80 and 443 are allowed');
      if (url.username || url.password) throw new Error('Credentials in URLs are not allowed');
      const host = url.hostname.replace(/^\[|\]$/g, '');
      if (net.isIP(host) && isPrivateIp(host)) throw new Error('Blocked: address is not public');
      if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.internal')) throw new Error('Blocked: address is not public');
      const res      = await ufetch(url, { dispatcher: agent, redirect: 'manual', signal: ctl.signal, method, body: reqBody, headers: { 'user-agent': 'htmlcsstoimage.app link-card/1.0 (+https://htmlcsstoimage.app)', accept, ...extra } });
      if (method === 'GET' && res.status >= 300 && res.status < 400 && res.headers.get('location')) { url = new URL(res.headers.get('location'), url); await res.body?.cancel(); continue; }
      if (res.status >= 400 && !allowErrors) throw new Error(`Upstream returned ${res.status}`);
      const chunks           = []; let size = 0;
      for await (const c of res.body) { size += c.length; if (size > maxBytes) { ctl.abort(); throw new Error('Response too large'); } chunks.push(Buffer.from(c)); }
      return { url: url.href, status: res.status, contentType: res.headers.get('content-type') ?? '', body: Buffer.concat(chunks) };
    }
    throw new Error('Too many redirects');
  } finally { clearTimeout(timer); }
}

const IMG = /^image\/(png|jpe?g|gif|webp)/i;
/** Fetches an image safely and returns a data: URI (so the renderer never touches the network itself). */
export async function imageDataUri(url        , maxBytes = 3_000_000)                  {
  const r = await safeFetch(url, { maxBytes, timeoutMs: 4000, accept: 'image/*' });
  const ct = r.contentType.split(';')[0].trim();
  if (!IMG.test(ct)) throw new Error('Not a supported image type');
  return `data:${ct};base64,${r.body.toString('base64')}`;
}
