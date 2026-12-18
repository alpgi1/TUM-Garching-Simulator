import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { admissionPage } from './admission.mjs';

const lifetime = 24 * 60 * 60;

export function settings(env) {
  const origin = env.PUBLIC_ORIGIN || (env.RENDER_EXTERNAL_HOSTNAME ? 'https://' + env.RENDER_EXTERNAL_HOSTNAME : '');
  const mode = env.CAMPUS_ACCESS || (env.BETA_CODE ? 'beta' : 'local');
  if (!['beta', 'local', 'public'].includes(mode)) throw Error('Invalid CAMPUS_ACCESS');
  if (env.NODE_ENV === 'production' || env.RENDER) {
    if (mode === 'local') throw Error('Set CAMPUS_ACCESS to beta or public explicitly.');
    if (!origin || new URL(origin).origin !== origin || !origin.startsWith('https://'))
      throw Error('Production needs PUBLIC_ORIGIN or RENDER_EXTERNAL_HOSTNAME with a valid HTTPS origin.');
  }
  if (mode === 'beta' && !env.BETA_CODE?.trim()) throw Error('Missing BETA_CODE for this closed beta.');
  if (env.BETA_CODE && mode !== 'beta') throw Error('Remove BETA_CODE before making the campus public.');
  return { origin, betaCode: env.BETA_CODE, host: env.HOST || '127.0.0.1', port: Number(env.PORT || 5395) };
}

// A browser session and a private room are separate capabilities. The access
// cookie is host-only. Neither the password nor cookie goes in a share link.
export function admission(code, origin, now = Date.now) {
  if (!code) return null;
  if (code.trim() !== code || code.length < 16 || code.length > 96 || !/^[!-~]+$/.test(code))
    throw Error('Use a random BETA_CODE of 16–96 printable ASCII characters without spaces.');
  const secure = origin?.startsWith('https://');
  const prefix = (secure ? '__Host-' : '') + 'garching_pass=';
  const sign = input => createHmac('sha256', code).update(input).digest('base64url');
  const matches = (a, b) => {
    const bytes = Buffer.from(a);
    return bytes.length === Buffer.byteLength(b) && timingSafeEqual(bytes, Buffer.from(b));
  };
  const allowed = req => {
    const cookie = req.headers.cookie?.split(/;\s*/).find(c => c.startsWith(prefix));
    if (!cookie) return false;
    const token = cookie.slice(prefix.length);
    const [until, nonce, tag, extra] = token.split('.');
    return extra === undefined && Number(until) > now() && !!nonce && !!tag && matches(tag, sign(until + '.' + nonce));
  };
  const failures = new Map();
  const interval = setInterval(() => {
    for (const [ip, entry] of failures) if (entry.until < now()) failures.delete(ip);
  }, 60000);
  interval.unref();

  function handle(req, res, sameOrigin) {
    const path = req.url.split('?')[0];
    const home = path === '/' || path === '/index.html';
    if (allowed(req) && req.method !== 'POST') {
      // The page is private. A browser may keep immutable assets for later visits.
      res.setHeader('Vary', 'Cookie');
      res.setHeader('Cache-Control', 'private, no-store');
      return false;
    }
    res.setHeader('Cache-Control', 'private, no-store');
    // Chromium omits the Origin on form posts under no-referrer. Preserve it only locally.
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
    if (!home) {
      res.writeHead(403).end();
      return true;
    }
    const page = (status, error = '') => {
      res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(req.method === 'HEAD' ? undefined : admissionPage(error));
    };
    if (req.method === 'GET' || req.method === 'HEAD') page(200);
    else if (req.method !== 'POST' || !sameOrigin ||
      req.headers['content-type']?.split(';')[0] !== 'application/x-www-form-urlencoded') res.writeHead(403).end();
    else {
      const peer = req.socket.remoteAddress;
      let length = 0, body = '';
      req.on('error', () => res.destroy());
      req.on('data', chunk => {
        length += chunk.length;
        if (length <= 512) body += chunk;
      });
      req.on('end', () => {
        if (length > 512) return res.writeHead(413).end();
        let rate = failures.get(peer);
        if (!rate || rate.until <= now()) rate = { count: 0, until: now() + 60000 };
        if (rate.count >= 30) {
          res.setHeader('Retry-After', '60');
          return page(429, 'Too many tries. Wait one minute and try again.');
        }
        const password = (new URLSearchParams(body).get('pass') || '').trim();
        if (!matches(sign('input:' + password), sign('input:' + code))) {
          rate.count++;
          failures.set(peer, rate);
          return page(403, 'Check the beta pass from your host and try again.');
        }
        const data = (now() + lifetime * 1000) + '.' + randomBytes(12).toString('base64url');
        const cookie = prefix + data + '.' + sign(data) + '; HttpOnly; Path=/; SameSite=Lax; Max-Age=' + lifetime;
        // A relative redirect on the same page retains the invitation fragment.
        res.writeHead(303, { 'Set-Cookie': cookie + (secure ? '; Secure' : ''), Location: req.url }).end();
      });
    }
    return true;
  }
  return { allowed, handle, close: () => clearInterval(interval) };
}
