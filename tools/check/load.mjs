// This load generator only talks to its own loopback child process. It has
// no external target option. Use check:host for a two-player production smoke.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { fork } from 'node:child_process';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { liveServer } from '../../dist/release/server.mjs';

const countPerRoom = 8;
const seconds = process.argv.includes('--soak') ? 60 : 20;
const percentile = (list, p) => {
  assert(list.length);
  const ordered = [...list].sort((a, b) => a - b);
  return +ordered[Math.ceil(p * ordered.length) - 1].toFixed(2);
};

async function runServer() {
  const server = liveServer({ origin: '', betaCode: process.env.LOAD_PASS }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const lag = monitorEventLoopDelay({ resolution: 10 });
  lag.enable();
  let peak = 0;
  const sample = setInterval(() => { peak = Math.max(peak, process.memoryUsage.rss()); }, 100);
  process.send(server.address().port);
  process.once('message', () => {
    clearInterval(sample);
    lag.disable();
    process.send({ loopP99ms: +(lag.percentile(99) / 1e6).toFixed(2), peakServerMiB: +(peak / 1048576).toFixed(1) });
    server.disconnectAll();
    server.close();
  });
}

async function runTest(size) {
  const pass = randomBytes(24).toString('base64url');
  const child = fork(fileURLToPath(import.meta.url), ['server'], { env: { ...process.env, LOAD_PASS: pass } });
  const clients = Array.from({ length: size }, (_, id) => ({ group: Math.floor(id / countPerRoom), deliveries: 0 }));
  const deadline = AbortSignal.timeout(seconds * 1000 + 30000);
  const groups = new Map(), intervals = [], echoes = [], rtt = [], handshakes = [];
  let sent = 0, received = 0, bytes = 0, coldBytes = 0, failures = 0, rejoined = 0, timer;
  try {
    const [port] = await once(child, 'message', { signal: deadline });
    const origin = 'http://127.0.0.1:' + port;
    const login = async c => {
      const response = await fetch(origin, {
        method: 'POST', headers: { origin }, body: new URLSearchParams({ pass }), redirect: 'manual', signal: deadline,
      });
      assert.equal(response.status, 303);
      c.cookie = response.headers.get('set-cookie').split(';')[0];
    };
    async function connect(c, room) {
      const before = performance.now();
      const ws = c.ws = new WebSocket(origin.replace('http:', 'ws:') + '/live', {
        origin, headers: { cookie: c.cookie }, handshakeTimeout: 5000,
      });
      ws.on('error', () => { failures++; });
      await once(ws, 'open', { signal: deadline });
      ws.send(JSON.stringify({ type: 'join', room, resume: c.token }));
      const [message] = await once(ws, 'message', { signal: deadline });
      const welcome = JSON.parse(message);
      assert.equal(welcome.type, 'welcome');
      handshakes.push(performance.now() - before);
      if (c.token) {
        assert.equal(c.id, welcome.id);
        assert.notEqual(c.token, welcome.token);
        rejoined++;
      }
      Object.assign(c, { id: welcome.id, token: welcome.token, room: welcome.room, last: 0 });
      groups.set(c.id, c.group);
      ws.on('pong', b => rtt.push(performance.now() - Number(b)));
      ws.on('message', b => {
        const now = performance.now(), m = JSON.parse(b);
        if (m.type !== 'room') return;
        if (m.people.some(p => groups.has(p.id) && groups.get(p.id) !== c.group)) failures++;
        if (!timer) return;
        c.count = m.people.length;
        c.deliveries++;
        received++;
        bytes += b.length;
        if (c.last) intervals.push(now - c.last);
        c.last = now;
        const me = m.people.find(p => p.id === c.id);
        if (me?.x && c.sent?.has(me.x)) {
          echoes.push(now - c.sent.get(me.x));
          c.sent.delete(me.x);
        }
      });
    }
    await Promise.all(clients.map(login));
    for (let i = 0; i < size; i += countPerRoom) {
      await connect(clients[i], 'create');
      await Promise.all(clients.slice(i + 1, i + countPerRoom).map(c => connect(c, clients[i].room)));
    }
    assert.equal(new Set(clients.map(c => c.room)).size, size / countPerRoom);
    // Download actual current resources concurrently with game traffic. Use
    // eight cold caches even in the larger run to separate load from joins.
    async function cold(c) {
      const read = async path => {
        const r = await fetch(origin + '/' + path, { headers: { cookie: c.cookie, 'Accept-Encoding': 'br,gzip' }, signal: deadline });
        assert.equal(r.status, 200);
        coldBytes += Number(r.headers.get('content-length'));
        return r.arrayBuffer();
      };
      const html = new TextDecoder().decode(await read(''));
      const { files } = JSON.parse(html.match(/id="delivery">(.+?)<\/script>/s)[1]);
      const todo = [...new Set([...html.matchAll(/(?:src|href)="(res\/[^"]+)"/g)].map(m => m[1]))];
      for (const [name, url] of Object.entries(files)) {
        if (name === 'boot/materials.bin' || /^data\/pack\/(grove|surface|terrain|street|trees|props|detail)\./.test(name)) todo.push(url);
      }
      for (let i = 0; i < todo.length; i += 4) await Promise.all(todo.slice(i, i + 4).map(read));
    }
    let frame = 0;
    timer = setInterval(() => {
      frame++;
      for (const [i, c] of clients.entries()) {
        if (c.away || c.ws.readyState !== WebSocket.OPEN) continue;
        const x = 222 + frame / 10;
        c.sent ??= new Map();
        c.sent.set(x, performance.now());
        c.ws.send(JSON.stringify({ type: 'pose', x, z: -270 + i % 8, y: 6, mode: i % 2 ? 'run' : 'bike', yaw: 1.57, layer: 0 }));
        sent++;
        if (frame % 10 === 0) c.ws.ping(String(performance.now()));
        if (frame % 40 === 1) c.ws.send(JSON.stringify({ type: 'emote', text: 'Hi!' }));
      }
    }, 100);
    const start = performance.now();
    await Promise.all([sleep(6000), ...clients.slice(0, 8).map(cold)]);
    await Promise.all(clients.filter((_, i) => i % countPerRoom === 0).map(async c => {
      c.away = true;
      c.ws.terminate();
      await sleep(400);
      await connect(c, c.room);
      c.away = false;
    }));
    await sleep(Math.max(0, seconds * 1000 - (performance.now() - start)));
    clearInterval(timer);
    const elapsed = (performance.now() - start) / 1000;
    const minUpdates = Math.min(...clients.map(c => c.deliveries));
    assert(clients.every(c => c.count === countPerRoom && c.ws.readyState === WebSocket.OPEN));
    assert.equal(failures, 0);
    assert.equal(rejoined, size / countPerRoom);
    child.send('stop');
    const [stats] = await once(child, 'message', { signal: deadline });
    const report = {
      size, rooms: size / countPerRoom, seconds: +elapsed.toFixed(2), sent, received, minUpdates, rejoined, failures,
      coldMB: +(coldBytes / 1e6).toFixed(2), totalDownKBps: +(bytes / elapsed / 1000).toFixed(1),
      handshakeP95ms: percentile(handshakes, 0.95), pingP95ms: percentile(rtt, 0.95),
      snapshotGapP95ms: percentile(intervals, 0.95), poseEchoP95ms: percentile(echoes, 0.95), ...stats,
    };
    console.log(JSON.stringify(report));
    assert(minUpdates >= 0.8 * seconds * 10, 'Less than 80% of scheduled snapshots received');
    assert(report.poseEchoP95ms < 250, 'Pose echoes miss the local 250 ms target');
  } finally {
    clearInterval(timer);
    for (const c of clients) c.ws?.terminate();
    if (child.exitCode === null) child.kill();
  }
}

if (process.argv[2] === 'server' && process.send) await runServer();
else for (const size of [8, 64]) await runTest(size);
