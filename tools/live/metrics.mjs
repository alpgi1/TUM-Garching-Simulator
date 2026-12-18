import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { dashboard, signin } from './report.mjs';
import { backup } from './storage.mjs';

const hour = 3600000;
const span = 30 * 24;
const sessionTTL = 30 * 60000;
const flags = new Set(['touch', 'linkedin', 'play', 'failed', 'online', 'swing', 'bike', 'slide', 'exam', 'passed',
  'mi', 'mw', 'mensa', 'galileo', 'lrz', 'u6', 'chemie', 'studitum']);
const digest = value => createHash('sha256').update(value).digest();
const empty = () => ({ opens: 0, seconds: 0, touchPlay: 0, linkedinPlay: 0, ...Object.fromEntries([...flags].map(k => [k, 0])) });

function valid(m) {
  return m && typeof m.id === 'string' && /^[0-9a-f]{32}$/.test(m.id) && Object.keys(m).length === 4 &&
    typeof m.playing === 'boolean' && Array.isArray(m.flags) && m.flags.length <= flags.size &&
    m.flags.every(k => flags.has(k)) && Number.isSafeInteger(m.seconds) && m.seconds >= 0 &&
    (m.flags.includes('play') || (!m.playing && !m.seconds && m.flags.every(k => ['touch','linkedin','failed'].includes(k)))) &&
    (!m.flags.includes('passed') || m.flags.includes('exam'));
}

function read(req, res, done) {
  let length = 0, value = '';
  req.on('error', () => res.destroy());
  req.on('data', chunk => {
    length += chunk.length;
    if (length <= 1024) value += chunk;
  });
  req.on('end', () => {
    if (length > 1024) return res.writeHead(413).end();
    done(value);
  });
}

// Only aggregate hour buckets leave this process. The login and player maps
// have independent, short lifetimes and neither is included in any export.
export function metrics({ key, origin, now = Date.now, redisURL, redisToken, request }) {
  if (!key) return null;
  if (!/^[!-~]{32,128}$/.test(key)) {
    console.warn('Analytics disabled. Generate a random ANALYTICS_KEY of 32–128 printable ASCII characters.');
    return null;
  }
  const secure = origin?.startsWith('https://');
  const prefix = (secure ? '__Host-' : '') + 'campus_admin=';
  const secret = digest(key);
  const sessions = new Map(), visitors = new Map();
  const buckets = {};
  const current = () => Math.floor(now() / hour);
  const stored = backup({ key, redisURL, redisToken, request, now, buckets, current, span });
  let failures = 0, reset = 0;
  let requests = 0, windowEnd = 0;
  function prune() {
    for (const [token, until] of sessions) if (until <= now()) sessions.delete(token);
    for (const [id, entry] of visitors) if (now() - entry.last >= sessionTTL) visitors.delete(id);
    for (const h of Object.keys(buckets)) if (+h <= current() - span) delete buckets[h];
  }
  const timer = setInterval(prune, 60000);
  timer.unref();

  function record(m) {
    const time = now();
    let v = visitors.get(m.id);
    if (!v || time - v.last >= sessionTTL || v.hour <= current() - span) {
      if (visitors.size >= 10000) return false;
      v = { hour: current(), start: time, last: time, offset: m.seconds, seconds: 0, seen: new Set(), playing: false };
      visitors.set(m.id, v);
      const bucket = buckets[v.hour] ??= empty();
      bucket.opens++;
    }
    const bucket = buckets[v.hour];
    for (const k of m.flags) {
      if (v.seen.has(k)) continue;
      v.seen.add(k);
      bucket[k]++;
    }
    if (v.seen.has('play')) {
      for (const key of ['touch','linkedin']) {
        if (!v.seen.has(key) || v.seen.has(key + 'Play')) continue;
        v.seen.add(key + 'Play');
        bucket[key + 'Play']++;
      }
    }
    const seconds = Math.min(Math.floor((time - v.start) / 1000) + 1, m.seconds - v.offset);
    if (seconds >= v.seconds) {
      bucket.seconds += seconds - v.seconds;
      v.seconds = seconds;
      v.playing = m.playing;
    }
    v.last = time;
    stored.changed();
    return true;
  }

  function handle(req, res, sameOrigin) {
    const path = req.url.split('?')[0];
    if (!['/events', '/analytics', '/analytics/login', '/analytics/logout', '/analytics/export'].includes(path)) return false;
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, nosnippet');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
    const end = (code, html) => {
      if (html) res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.writeHead(code).end(html);
      return true;
    };
    if (!secure && !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) return end(403);
    if (req.method === 'POST' && !sameOrigin) return end(403);
    const type = req.headers['content-type']?.split(';')[0];
    if (path === '/events') {
      if (req.method !== 'POST') return end(405);
      if (type !== 'application/json') return end(415);
      if (req.headers.dnt === '1' || req.headers['sec-gpc'] === '1') return end(204);
      if (windowEnd <= now()) { requests = 0; windowEnd = now() + 1000; }
      if (++requests > 512) return end(429);
      read(req, res, body => {
        let m;
        try { m = JSON.parse(body); } catch { return end(400); }
        if (!valid(m)) return end(400);
        end(record(m) ? 204 : 429);
      });
      return true;
    }
    const token = req.headers.cookie?.split(/;\s*/).find(c => c.startsWith(prefix))?.slice(prefix.length);
    const authorized = sessions.get(token) > now();
    const redirect = value => {
      res.setHeader('Set-Cookie', prefix + value + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=' +
        (value ? sessionTTL / 1000 : 0) + (secure ? '; Secure' : ''));
      res.setHeader('Location', '/analytics');
      end(303);
    };
    if (path === '/analytics/login') {
      if (req.method !== 'POST' || type !== 'application/x-www-form-urlencoded') return end(403);
      read(req, res, body => {
        if (reset <= now()) { failures = 0; reset = now() + 60000; }
        if (failures >= 12) {
          res.setHeader('Retry-After', '60');
          return end(429, signin('Bir dakika sonra tekrar dene.'));
        }
        const input = new URLSearchParams(body).get('key') || '';
        if (!timingSafeEqual(secret, digest(input))) {
          failures++;
          return end(403, signin('Erişim anahtarı geçersiz.'));
        }
        const id = randomBytes(32).toString('base64url');
        if (sessions.size >= 4) sessions.delete(sessions.keys().next().value);
        sessions.set(id, now() + sessionTTL);
        redirect(id);
      });
      return true;
    }
    if (path === '/analytics/logout') {
      if (req.method !== 'POST') return end(405);
      sessions.delete(token);
      redirect('');
      return true;
    }
    if (req.method !== 'GET') return end(405);
    if (!authorized) return path === '/analytics' ? end(200, signin()) : end(403);
    prune();
    if (path === '/analytics/export') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename="campus-analytics-' + new Date(now()).toISOString().slice(0, 10) + '.json"');
      return end(200, JSON.stringify({ unit: 'opening hour, UTC', hours: Object.fromEntries(
        Object.entries(buckets).map(([h, counts]) => [new Date(+h * hour).toISOString(), counts])) }));
    }
    const active = [...visitors.values()].filter(v => v.playing && now() - v.last < 45000).length;
    const period = new URLSearchParams(req.url.split('?')[1]).get('period');
    return end(200, dashboard({ buckets, active, time: now(), period, storage: stored.status() }));
  }
  return {
    handle,
    close() { clearInterval(timer); return stored.close(); },
  };
}
