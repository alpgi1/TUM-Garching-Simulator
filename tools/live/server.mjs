import { randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import { admission, settings } from './access.mjs';
import { serve } from '../web/http.mjs';
import { cleanPose, roomCode, signals } from '../../src/online/protocol.js';
import { hiddenPlaces } from '../../src/autumn/passportTrail.js';
import { metrics } from './metrics.mjs';
import { Race } from './race.mjs';

const key = (n = 12) => randomBytes(n).toString('base64url');
const names = [
  'Maple',
  'Lynx',
  'Birch',
  'Ember',
  'Cedar',
  'Otter',
  'Isar',
  'Finch',
  'Hazel',
  'Aspen',
  'Pine',
  'River',
  'Heron',
  'Birch',
  'Dusk',
  'Hare',
];
const send = (ws, data) => {
  if (ws?.readyState === WebSocket.OPEN && ws.bufferedAmount < 120000) ws.send(data);
};
const refuse = (ws, message) => ws.close(4003, message);

// One process owns the rooms. A private room is accessible only by its random code.
// The invite and the shorter lived reconnection token never appear in HTTP logs.
export function liveServer({ root, clock = () => performance.now(), origin = process.env.PUBLIC_ORIGIN, betaCode, analytics } = {}) {
  const gate = admission(betaCode, origin);
  const stats = !gate && analytics ? metrics({ ...analytics, origin }) : null;
  let draining = false;
  function sameOrigin(req) {
    const from = req.headers.origin;
    const host = req.headers.host;
    if (!host || !from) return false;
    return origin ? from === origin : from === 'https://' + host || from === 'http://' + host;
  }
  const server = serve(root, (req, res) => {
    if (draining) {
      res.writeHead(503, { 'Retry-After': '10' }).end();
      return true;
    }
    if (req.url === '/healthz' && ['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, access: gate ? 'beta' : 'open', protocol: 1 }));
      return true;
    }
    if (stats?.handle(req, res, sameOrigin(req))) return true;
    if (gate) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      return gate.handle(req, res, sameOrigin(req));
    }
  }, stats ? html => html.replace('</head>', '<meta name="campus-metrics" content="enabled"></head>') : undefined);
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 2048, perMessageDeflate: false });
  const rooms = new Map(),
    attempts = new Map();
  let serial = 0;
  function roomFor(wanted) {
    if (roomCode.test(wanted)) return rooms.get(wanted);
    const open = wanted === 'public';
    if (open) {
      for (const r of rooms.values()) if (r.open && r.members.size < 16) return r;
    }
    if ((!open && wanted !== 'create') || rooms.size >= 96) return;
    const id = open ? 'campus-' + ++serial : key();
    const room = { id, open, members: new Map(), album: {}, race: null, empty: null, dirty: true };
    rooms.set(id, room);
    return room;
  }
  function forget(room, p) {
    room.members.delete(p.id);
    room.race?.drop(p.id);
    room.dirty = true;
  }
  server.on('upgrade', (req, socket, head) => {
    if (draining || req.url !== '/live' || !sameOrigin(req) || sockets.clients.size >= 256) return socket.destroy();
    if (gate && !gate.allowed(req)) return socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
    const addr = socket.remoteAddress;
    let rate = attempts.get(addr);
    if (!rate || Date.now() > rate.until) {
      rate = { n: 0, until: Date.now() + 60000 };
      attempts.set(addr, rate);
    }
    if (++rate.n > 120) return socket.destroy();
    sockets.handleUpgrade(req, socket, head, (ws) => sockets.emit('connection', ws));
  });
  sockets.on('connection', (ws) => {
    let room,
      user,
      last = clock(),
      budget = 42;
    const timer = setTimeout(() => {
      if (!user) refuse(ws, 'Room selection timed out');
    }, 9000);
    ws.alive = true;
    ws.on('pong', () => {
      ws.alive = true;
    });
    ws.on('error', () => ws.terminate());
    ws.on('close', () => {
      clearTimeout(timer);
      if (user?.ws === ws) {
        user.ws = null;
        user.away = clock();
        room.dirty = true;
      }
    });
    ws.on('message', (bytes, binary) => {
      const now = clock();
      budget = Math.min(42, budget + (now - last) * 0.024) - 1;
      last = now;
      if (binary || budget < 0) return refuse(ws, 'Please reconnect more slowly');
      let msg;
      try {
        msg = JSON.parse(bytes.toString());
      } catch {
        return refuse(ws, 'Invalid message');
      }
      if (!msg || typeof msg.type !== 'string') return;
      if (!user) {
        if (msg.type !== 'join' || typeof msg.room !== 'string') return refuse(ws, 'Missing room');
        if (typeof msg.resume === 'string') {
          for (const candidate of rooms.values()) {
            if (candidate.open ? msg.room !== 'public' : candidate.id !== msg.room) continue;
            const found = [...candidate.members.values()].find((m) => m.token === msg.resume);
            if (found) {
              room = candidate;
              user = found;
              break;
            }
          }
        }
        room ??= roomFor(msg.room);
        if (!room) return refuse(ws, 'Room unavailable or invitation expired');
        if (!user && room.members.size >= (room.open ? 16 : 8)) return refuse(ws, 'Room full');
        if (!user) {
          const id = key(6);
          const used = new Set([...room.members.values()].map((m) => m.name));
          const name = names
            .map((_, i) => names[(i + serial) % names.length] + ' ' + (((serial + i) % 90) + 10))
            .find((n) => !used.has(n));
          serial++;
          user = {
            id,
            name,
            color: Number.isInteger(msg.color) && msg.color >= 0 && msg.color < 8 ? msg.color : serial % 8,
            pose: null,
            signal: '',
            signalUntil: 0,
            action: -1e4,
          };
          room.members.set(id, user);
        }
        const previous = user.ws;
        user.ws = ws;
        if (previous) previous.terminate();
        user.token = key(24);
        room.dirty = true;
        room.empty = null;
        clearTimeout(timer);
        send(
          ws,
          JSON.stringify({
            type: 'welcome',
            id: user.id,
            token: user.token,
            room: room.open ? 'public' : room.id,
            name: user.name,
          }),
        );
        return;
      }
      if (ws !== user.ws) return;
      const { id } = user;
      if (msg.type === 'leave') {
        forget(room, user);
        user.ws = null;
        return ws.close(1000);
      }
      if (msg.type === 'pose' || msg.type === 'staged') {
        const pose = cleanPose(msg);
        if (!pose) return;
        const hash = JSON.stringify(pose);
        if (hash !== user.hash) {
          user.hash = hash;
          user.pose = pose;
          room.dirty = true;
        }
        // A shared find needs two connected guests in the same room and
        // repeated on-foot samples at the correct floor. Personal saves stay local.
        const place =
          ['idle', 'walk', 'run'].includes(pose.mode) &&
          hiddenPlaces.find(
            (t) =>
              !room.album[t.id] &&
              pose.layer === (t.id === 'stars' ? 1 : 0) &&
              Math.abs(t.y - pose.y) < 0.38 &&
              Math.hypot(t.x - pose.x, t.z - pose.z) <= t.radius,
          );
        if (!place || ![...room.members.values()].some((p) => p !== user && p.ws)) user.stop = null;
        else if (user.stop !== place) {
          user.stop = place;
          user.since = now;
        } else if (now - user.since >= 180) {
          room.album[place.id] = user.name;
          room.dirty = true;
        }
        const race = room.race;
        if (race?.tick(now)) race.sample(id, pose, now, msg.type === 'staged' && msg.race === race.id);
        return;
      }
      if (msg.type === 'emote' && signals.includes(msg.text) && now >= user.signalUntil - 1200) {
        user.signal = msg.text;
        user.signalUntil = now + 3200;
        room.dirty = true;
      }
      if (now - user.action < 150 && msg.type !== 'drop') return;
      if (msg.type === 'offer' && (!room.race || room.race.phase === 'done') && ['foot', 'bike'].includes(msg.kind)) {
        room.race = new Race(msg.kind, user, now, key(6));
      } else if (msg.race === room.race?.id && room.race) {
        if (msg.type === 'accept') room.race.join(user);
        if (msg.type === 'start') room.race.start(id, now);
        if (msg.type === 'drop') room.race.drop(id);
      }
      user.action = now;
      room.dirty = true;
    });
  });
  const loop = setInterval(() => {
    const now = clock();
    for (const room of rooms.values()) {
      for (const p of room.members.values()) {
        if (!p.ws && now - p.away > 12000) forget(room, p);
        if (p.signal && now >= p.signalUntil) {
          p.signal = '';
          room.dirty = true;
        }
      }
      if (!room.members.size) {
        room.empty ??= now;
        room.race = null;
        if (room.open || now - room.empty > 60000) rooms.delete(room.id);
        continue;
      }
      if (!room.race && !room.dirty) continue;
      if (room.race && !room.race.tick(now)) room.race = null;
      const people = [...room.members.values()]
        .filter((p) => p.ws)
        .map((p) => ({ id: p.id, name: p.name, color: p.color, emote: p.signal, ...p.pose }));
      const payload = JSON.stringify({ type: 'room', people, now, album: room.album, race: room.race?.snapshot() ?? null });
      for (const p of room.members.values()) send(p.ws, payload);
      room.dirty = false;
    }
  }, 100);
  const heartbeat = setInterval(() => {
    for (const ws of sockets.clients) {
      if (!ws.alive) ws.terminate();
      else {
        ws.alive = false;
        ws.ping();
      }
    }
    for (const [k, v] of attempts) if (Date.now() > v.until) attempts.delete(k);
  }, 20000);
  server.on('close', () => {
    gate?.close();
    stats?.close();
    clearInterval(loop);
    clearInterval(heartbeat);
    sockets.close();
  });
  server.disconnectAll = () => {
    for (const ws of sockets.clients) ws.terminate();
  };
  server.shutdown = () => {
    if (draining) return;
    draining = true;
    for (const ws of sockets.clients) ws.close(1012, 'Server restarting');
    server.close();
    setTimeout(() => {
      server.disconnectAll();
      server.closeAllConnections();
    }, 4500).unref();
  };
  return server;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const config = settings(process.env);
  const server = liveServer({ ...config, analytics: {
    key: process.env.ANALYTICS_KEY,
    redisURL: process.env.ANALYTICS_REDIS_URL,
    redisToken: process.env.ANALYTICS_REDIS_TOKEN,
  } });
  for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, server.shutdown);
  server.listen(config.port, config.host, () => console.log('Garching web + live listening on port', server.address().port));
}
