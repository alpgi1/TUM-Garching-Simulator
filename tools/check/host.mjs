// Start the exact production artifact by default. For an active deployment set
// BETA_URL and BETA_CODE for a gated site, or use --public and CAMPUS_URL.
// Remote checks always use two guests in an isolated private room.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import WebSocket from 'ws';
import { admission, settings } from '../live/access.mjs';

const open = process.argv.includes('--public');
const remote = open ? process.env.CAMPUS_URL : process.env.BETA_URL;
const pass = open ? '' : remote ? process.env.BETA_CODE : randomBytes(18).toString('base64url');
if (remote && ((!open && !pass) || new URL(remote).origin !== remote || !remote.startsWith('https://')))
  throw Error(open ? 'Set CAMPUS_URL to the exact HTTPS origin.' : 'Set BETA_URL to the exact HTTPS origin of your service and BETA_CODE privately.');
const origin = remote || 'https://test.invalid';
const env = { ...process.env, HOST: '127.0.0.1', PORT: '0', NODE_ENV: 'production', CAMPUS_ACCESS: open ? 'public' : 'beta',
  RENDER_EXTERNAL_HOSTNAME: 'test.invalid', PUBLIC_ORIGIN: '', BETA_CODE: pass };
// Local release checks must never access an operator's database.
for (const key of Object.keys(env)) if (key.startsWith('ANALYTICS_')) delete env[key];
let child, base;
const guests = [];
const signal = AbortSignal.timeout(35000);
const get = (path, cookie = '') => fetch(base + path, { signal, headers: { cookie }, redirect: 'manual' });
const login = (value, from = origin) => fetch(base + '/?skip=1', {
  method: 'POST', signal, headers: { Origin: from }, body: new URLSearchParams({ pass: value }), redirect: 'manual',
});
async function connect(cookie, room) {
  const ws = new WebSocket(base.replace(/^http/, 'ws') + '/live', { headers: { cookie }, origin, handshakeTimeout: 15000 });
  guests.push(ws);
  const messages = [];
  ws.on('message', b => messages.push(JSON.parse(b)));
  ws.on('error', () => {});
  const wait = async fn => {
    for (;;) {
      signal.throwIfAborted();
      const packet = messages.findLast(fn);
      if (packet) return packet;
      if (ws.readyState === WebSocket.CLOSED) throw Error('Socket closed during room check');
      await new Promise(r => setTimeout(r, 35));
    }
  };
  await once(ws, 'open', { signal });
  ws.send(JSON.stringify({ type: 'join', room }));
  const welcome = await wait(m => m.type === 'welcome');
  return { ws, welcome, wait };
}
try {
  if (remote) base = origin;
  else {
    assert.throws(() => settings({ ...env, CAMPUS_ACCESS: 'beta', BETA_CODE: '' }));
    assert.throws(() => settings({ ...env, RENDER_EXTERNAL_HOSTNAME: '' }));
    assert.throws(() => settings({ ...env, PUBLIC_ORIGIN: 'http://test.invalid' }));
    assert.throws(() => settings({ ...env, CAMPUS_ACCESS: 'public', BETA_CODE: 'unexpected' }));
    assert.equal(settings(env).origin, origin);
    child = spawn(process.execPath, ['server.mjs'], { cwd: 'dist/release', env, stdio: ['ignore', 'pipe', 'inherit'] });
    const [line] = await once(createInterface({ input: child.stdout }), 'line', { signal });
    const port = Number(line.split(' ').at(-1));
    assert.ok(port);
    base = 'http://127.0.0.1:' + port;
  }
  const health = await get('/healthz');
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { ok: true, access: open ? 'open' : 'beta', protocol: 1 });
  const front = await (await get('/')).text();
  if (open) assert(front.includes('id="delivery"') && !front.includes('Beta pass'));
  else assert(front.includes('Beta pass') && !front.includes('id="delivery"') && !front.includes(pass));
  if (!remote && !open) {
    assert.equal((await login('wrong')).status, 403);
    assert.equal((await login(pass, 'https://other.invalid')).status, 403);
    const blocked = new WebSocket(base.replace('http:', 'ws:') + '/live', { origin });
    blocked.on('error', () => {});
    const [, response] = await once(blocked, 'unexpected-response', { signal });
    assert.equal(response.statusCode, 403);
    blocked.terminate();
  }
  async function authenticate() {
    const result = await login(pass);
    assert.equal(result.status, 303);
    assert.equal(new URL(result.headers.get('location'), base).href, base + '/?skip=1');
    const set = result.headers.get('set-cookie');
    assert(set.startsWith('__Host-') && set.includes('Secure') && set.includes('HttpOnly') && !set.includes(pass));
    return set.split(';')[0];
  }
  const a = open ? '' : await authenticate(), b = open ? '' : await authenticate();
  if (!open) assert(a !== b);
  const home = await get('/', a);
  const html = await home.text();
  assert(html.includes('id="delivery"') && (open || !html.includes(pass)));
  const js = '/' + html.match(/href="(res\/[a-f\d]+\.js)"/)[1];
  const file = await get(js, a);
  assert.equal(file.status, 200);
  assert.match(file.headers.get('cache-control'), open ? /public.*immutable/ : /private/);
  assert((await file.arrayBuffer()).byteLength > 100000);
  if (!remote && !open) {
    assert.equal((await get(js)).status, 403);
    assert.equal((await get(js, a + 'x')).status, 403);
    const future = admission(pass, origin, () => Date.now() + 86401000);
    assert(!future.allowed({ headers: { cookie: a } }));
    future.close();
  }
  if (open && !remote) {
    const room = await connect('', 'public');
    assert.equal(room.welcome.room, 'public');
    const players = [room];
    while (players.length < 6) players.push(await connect('', 'public'));
    const full = m => m.type === 'room' && m.people.length === players.length;
    await Promise.all(players.map(p => p.wait(full)));
    room.ws.send(JSON.stringify({ type: 'emote', text: 'Hi!' }));
    await Promise.all(players.slice(1).map(p => p.wait(m => full(m) && m.people.some(person => person.emote === 'Hi!'))));
    console.log('Six anonymous players met in one public room and exchanged a signal.');
  }
  const first = await connect(a, 'create');
  const other = await connect(b, first.welcome.room);
  const together = m => m.type === 'room' && m.people.length === 2;
  await Promise.all([first.wait(together), other.wait(together)]);
  first.ws.send(JSON.stringify({ type: 'emote', text: 'Hi!' }));
  await other.wait(m => together(m) && m.people.some(p => p.emote === 'Hi!'));
  if (child) {
    const closed = once(first.ws, 'close', { signal });
    const stopped = once(child, 'exit', { signal });
    child.kill('SIGTERM');
    assert.equal((await closed)[0], 1012);
    assert.equal((await stopped)[0], 0);
  }
  console.log(open ? 'Public entry, assets, private room and signal delivery passed.' : 'Closed beta passed. Health, two separate logins, private room and signal delivery.', remote ? 'Hosted HTTPS + WSS.' : 'Local production bundle and graceful restart.');
} finally {
  for (const ws of guests) {
    if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'leave' }));
    ws.close();
  }
  if (child && child.exitCode === null) child.kill('SIGTERM');
}
