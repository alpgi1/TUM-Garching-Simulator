// Run after build:release. All keys, clocks and storage are local fixtures.
import { strict as assert } from 'node:assert';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import { liveServer } from '../../dist/release/server.mjs';
import { backup } from '../live/storage.mjs';
import { dashboard } from '../live/report.mjs';

const key = randomBytes(32).toString('hex');
const origin = 'https://app.invalid';
let time = Date.parse('2026-03-28T23:58:00Z');
const now = () => time;
const analytics = { key, now };
const request = (base, path, opts = {}) => fetch(base + path, { redirect: 'manual', ...opts });
async function run(config, check) {
  const server = liveServer({ origin, ...config }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  try { await check(request.bind(null, 'http://127.0.0.1:' + server.address().port)); }
  finally { server.close(); server.closeAllConnections(); await once(server, 'close'); }
}
for (const test of [{}, { analytics: { key: 'weak' } }]) {
  await run(test, async get => {
    assert.equal((await get('/analytics')).status, 404);
    assert(!(await (await get('/')).text()).includes('campus-metrics'));
  });
}
await run({ analytics, betaCode: randomBytes(16).toString('hex') }, async get => {
  assert.equal((await get('/analytics')).status, 403);
});
await run({ analytics }, async get => {
  const page = await (await get('/')).text();
  assert(page.includes('campus-metrics') && !page.includes(key) && !page.includes('ANALYTICS_KEY'));
  const login = (value, from = origin) => get('/analytics/login', {
    method: 'POST', body: new URLSearchParams({ key: value }), headers: { origin: from },
  });
  const event = (data, headers) => get('/events', {
    method: 'POST', body: JSON.stringify(data), headers: { origin, 'Content-Type':'application/json', ...headers },
  });
  const home = await get('/analytics');
  assert.match(home.headers.get('cache-control'), /no-store/);
  assert.match(home.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert(!(await home.text()).includes('Kampüs trafiği'));
  assert.equal((await get('/analytics/export')).status, 403);
  assert.equal((await login('incorrect')).status, 403);
  assert.equal((await login(key,'https://other.invalid')).status, 403);
  const auth = await login(key);
  assert.equal(auth.status, 303);
  const raw = auth.headers.get('set-cookie');
  assert(raw.startsWith('__Host-') && raw.includes('Secure') && raw.includes('HttpOnly') &&
    raw.includes('SameSite=Strict') && !raw.includes(key));
  const cookie = raw.split(';')[0];
  const report = () => get('/analytics/export', { headers: { cookie } });
  const data = { id: randomBytes(16).toString('hex'), flags:['linkedin','touch'], playing:false, seconds:0 };
  assert.equal((await get('/events')).status, 405);
  assert.equal((await event(data, { origin:'https://other.invalid' })).status, 403);
  assert.equal((await event(data, { 'content-type':'text/plain' })).status, 415);
  assert.equal((await event({ ...data, flags:['not-a-feature'] })).status, 400);
  assert.equal((await event({ ...data, code:'private' })).status, 400);
  assert.equal((await event({ ...data, id:'a'.repeat(1400) })).status, 413);
  assert.equal((await event(data, { 'sec-gpc':'1' })).status, 204);
  assert.equal((await event(data, { dnt:'1' })).status, 204);
  assert.deepEqual((await (await report()).json()).hours, {});
  assert.equal((await event(data)).status, 204);
  data.flags.push('play','online','swing','mi','exam','passed');
  data.playing = true;
  assert.equal((await event(data)).status, 204);
  time += 20000;
  data.seconds = 20;
  await event(data);
  await event(data);
  const result = await report();
  assert.equal(result.status, 200);
  assert.match(result.headers.get('cache-control'), /no-store/);
  const body = await result.text();
  assert(![data.id, key, cookie, 'private'].some(text => body.includes(text)));
  const bucket = Object.values(JSON.parse(body).hours)[0];
  for (const k of ['opens', ...data.flags, 'linkedinPlay', 'touchPlay']) assert.equal(bucket[k],1,k);
  assert.equal(bucket.seconds, 20);
  const panel = async () => (await get('/analytics?period=7d', { headers:{ cookie } })).text();
  assert.match(await panel(), /Şu an oyunda<b>1/);
  time += 46000;
  assert.match(await panel(), /Şu an oyunda<b>0/);
  const logout = from => get('/analytics/logout', { method:'POST', headers:{ origin: from, cookie } });
  assert.equal((await logout('https://other.invalid')).status, 403);
  assert.equal((await logout(origin)).status, 303);
  assert.equal((await report()).status, 403);
  const next = (await login(key)).headers.get('set-cookie').split(';')[0];
  time += 30 * 60000;
  assert.equal((await get('/analytics/export', { headers:{ cookie:next } })).status, 403);
  for (let i=0; i<12; i++) await login('wrong');
  assert.equal((await login('wrong')).status, 429);
});
for (const period of ['today','7d','24h','30d','<script>']) {
  const html = dashboard({ buckets:{}, active:0, time, period, storage:'memory' });
  assert(!/NaN|undefined|<script>/.test(html));
}
let saved = null;
const opts = { key, redisURL: 'https://test.upstash.io', redisToken: 'fixture', current: () => 5000, span: 720,
  request: async (_, opts) => {
    const [action,,,,old,next] = JSON.parse(opts.body);
    if (action === 'GET') return Response.json({ result:saved });
    assert.equal(action,'EVAL');
    assert.equal(old,saved || '');
    saved = next;
    return Response.json({ result:1 });
  } };
const initial = backup({ ...opts, buckets:{ 5000:{ opens:4 }, 1234:{ opens:8 } } });
initial.changed();
await initial.close();
assert(saved && !saved.includes('opens'));
const counts = { 5000:{ opens:1 } };
const resume = backup({ ...opts, buckets:counts });
await resume.close();
assert.deepEqual(counts, { 5000:{ opens:5 } });
const encrypted = saved;
const wrong = backup({ ...opts, key: key + 'x', buckets:{} });
wrong.changed();
await wrong.close();
assert.equal(wrong.status(), 'error');
assert.equal(saved, encrypted);
console.log('Passed: disabled mode, origin, login, aggregate-only export, expiry, logout, limits and encrypted restart.');
