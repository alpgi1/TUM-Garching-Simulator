// node tools/check/live.mjs — real clients on an ephemeral loopback port.
// Only game time is virtual. A ping/pong barrier ensures the server consumed
// a movement sample before the next step, even under a busy renderer.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import WebSocket from 'ws';
import { hiddenPlaces } from '../../src/autumn/passportTrail.js';
import { liveServer } from '../live/server.mjs';
import { Race } from '../live/race.mjs';
import { courses, gridSpot } from '../../src/online/courses.js';
import { cleanPose, roomCode, signals } from '../../src/online/protocol.js';

const pose = (kind, slot = 0) => ({ ...gridSpot(kind, slot), mode: kind === 'foot' ? 'run' : 'bike', layer: 0 });
const roster =
  (...players) =>
  (room) => {
    const members = room.people.map((p) => p.id);
    return members.length === players.length && players.every((p) => members.includes(p.id));
  };
const runner = (room, p) => room.race.runners.find((r) => r.id === p.id);
const person = (room, p) => room.people.find((m) => m.id === p.id);

function checkProtocol() {
  const base = { x: 1.12345, y: 5, z: 3, yaw: 0.12345, mode: 'swing', layer: 0 };
  const clean = { ...base, x: 1.123, yaw: 0.123 };
  assert.deepEqual(cleanPose({ ...base, anchor: [1, 20.5678, 4], name: 'Ignored', ms: 2 }), { ...clean, anchor: [1, 20.568, 4] });
  for (const anchor of [[0, 0], [1, 2, 3, 4], [Infinity, 0, 0], [0, 0, 200], 'anchor'])
    assert.deepEqual(cleanPose({ ...base, anchor }), clean);
  for (const mode of ['idle', 'walk', 'run', 'bike', 'sit', 'slide'])
    assert.deepEqual(cleanPose({ ...base, mode, anchor: [1, 2, 3] }), { ...clean, mode });
  for (const bad of [
    { x: '5' },
    { x: -4001 },
    { z: NaN },
    { y: -101 },
    { y: 501 },
    { layer: 3 },
    { layer: '2' },
    { mode: 'plane' },
    { yaw: null },
  ])
    assert.equal(cleanPose({ ...base, ...bad }), null);
  assert.equal(cleanPose(null), null);
  assert(signals.includes('Hi!') && signals.includes('Lunch?'));
  assert(!roomCode.test('public') && !roomCode.test('create'));
}

// Exercise timing boundaries without waiting for a broadcast at every step.
function checkRules() {
  const a = { id: 'a', name: 'A' },
    b = { id: 'b', name: 'B' },
    c = { id: 'c', name: 'C' };
  function offer() {
    const race = new Race('foot', a, 0, 'test');
    race.join(b);
    race.start(a.id, 0);
    return race;
  }
  const starter = pose('foot'),
    rival = pose('foot', 1);
  const late = offer();
  late.sample(a.id, starter, 20, true);
  late.tick(18000);
  assert.equal(late.phase, 'done');
  assert.equal(late.find(b.id).out, 'Not ready');
  assert.equal(late.find(a.id).out, 'Need two players');
  const falseStart = offer();
  falseStart.sample(a.id, starter, 1, true);
  falseStart.sample(b.id, rival, 1, true);
  falseStart.tick(2);
  falseStart.sample(a.id, { ...starter, x: starter.x + 4 }, 3, false);
  falseStart.tick(4);
  assert.equal(falseStart.phase, 'done');
  assert.equal(falseStart.find(a.id).out, 'False start');

  const race = offer();
  race.join(c);
  assert.equal(race.runners.length, 2);
  race.sample(a.id, starter, 1, true);
  race.sample(b.id, rival, 1, true);
  race.tick(2);
  race.tick(3202);
  assert.equal(race.phase, 'go');
  // Pass above the first gate, then visit the second. Progress
  // requires the first checkpoint at the proper elevation.
  const path = route('foot', 0, 4);
  const second = path.findIndex((p) => Math.abs(p.x - courses.foot.points[1].x) < 0.001);
  for (let i = 0; i <= second; i++) {
    const step = path[i];
    race.sample(
      a.id,
      { ...step, y: step.y + (Math.abs(step.x - courses.foot.points[0].x) < 7 ? 3 : 0) },
      3202 + (i + 1) * 500,
      false,
    );
  }
  assert.equal(race.find(a.id).next, 0);
  assert.equal(race.find(a.id).out, '');
  race.sample(b.id, { ...rival, mode: 'bike' }, 17000, false);
  assert.equal(race.find(b.id).out, 'Changed transport');
  race.tick(race.until);
  assert.equal(race.find(a.id).out, 'Time up');
  assert.equal(race.phase, 'done');
  assert.equal(race.tick(race.until), false);
  // Lag tolerance is a shared reserve, not a fresh allowance per sample.
  const burst = offer();
  burst.sample(a.id, starter, 1, true);
  burst.sample(b.id, rival, 1, true);
  burst.tick(2);
  burst.tick(3202);
  for (let i = 1; i <= 5; i++) burst.sample(a.id, { ...starter, x: starter.x - i }, 3202 + i, false);
  assert.equal(burst.find(a.id).out, 'Left course');
  burst.drop(b.id);
  burst.tick(3210);
  assert.equal(burst.find(b.id).out, 'Left');
  assert.equal(burst.phase, 'done');
  const cup = new Race('bike', a, 0, 'capacity');
  for (let id = 0; id < 10; id++) cup.join({ id, name: 'Player' });
  assert.equal(cup.runners.length, 8);
  assert.equal(cup.tick(90000), false);
}

let now = 1000;
const server = liveServer({ clock: () => now, origin: '' });
let endpoint, origin;
async function socket() {
  const ws = new WebSocket(endpoint, { origin, handshakeTimeout: 4000 });
  const received = [];
  ws.on('message', (bytes) => received.push(JSON.parse(bytes)));
  await once(ws, 'open');
  async function wait(test) {
    const limit = Date.now() + 4500;
    for (;;) {
      const match = received.findLast(test);
      if (match) return match;
      if (Date.now() >= limit || ws.readyState === WebSocket.CLOSED)
        assert.fail('Expected ' + test + ' at ' + now + ' but got ' + JSON.stringify(received.at(-1)));
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }
  async function send(msg) {
    ws.send(JSON.stringify(msg));
    const reply = once(ws, 'pong', { signal: AbortSignal.timeout(4000) });
    ws.ping();
    await reply;
  }
  return {
    ws,
    received,
    send,
    wait,
    snapshot: (match = () => true) => wait((m) => m.type === 'room' && m.now === now && match(m)),
    async leave() {
      const closed = once(ws, 'close');
      ws.send(JSON.stringify({ type: 'leave' }));
      assert.equal((await closed)[0], 1000);
    },
  };
}

async function join(room, opts = {}) {
  const client = await socket();
  await client.send({ type: 'join', room, ...opts });
  const welcome = await client.wait((m) => m.type === 'welcome');
  if (room === 'create') assert(roomCode.test(welcome.room));
  else assert.equal(welcome.room, room);
  assert(welcome.token && welcome.name && welcome.id);
  return Object.assign(client, welcome);
}

async function refused(packet) {
  const client = await socket();
  const closed = once(client.ws, 'close', { signal: AbortSignal.timeout(4500) });
  client.ws.send(typeof packet === 'string' ? packet : JSON.stringify(packet));
  assert.equal((await closed)[0], 4003);
  assert.equal(client.received.length, 0);
}

async function checkRooms() {
  const wrongOrigin = new WebSocket(endpoint, { origin: 'https://example.invalid', handshakeTimeout: 4000 });
  await assert.rejects(once(wrongOrigin, 'open'));

  for (const data of [
    { type: 'join' },
    { type: 'pose' },
    { type: 'join', room: 'bad' },
    { type: 'join', room: 'abcdefghABCDEFGH' },
    '{',
  ])
    await refused(data);
  const maple = await join('public', { color: 4 });
  const cedar = await join('public');
  const host = await join('create');
  assert(roomCode.test(host.room));
  const guest = await join(host.room);
  const other = await join('create');
  assert.notEqual(other.room, host.room);
  const pub = await maple.snapshot(roster(maple, cedar));
  assert.equal(person(pub, maple).color, 4);
  await host.snapshot(roster(host, guest));
  await other.snapshot(roster(other));
  now += 200;
  await maple.send({
    type: 'pose',
    ...pose('foot'),
    mode: 'swing',
    anchor: [250, 18, -265],
    name: 'Guest',
    id: cedar.id,
    extra: 'ignored',
  });
  await maple.send({ type: 'pose', ...pose('bike'), x: null });
  await maple.send({ type: 'emote', text: 'Hi!' });
  const hello = await cedar.snapshot((m) => person(m, maple).emote === 'Hi!');
  assert.deepEqual(person(hello, maple).anchor, [250, 18, -265]);
  assert.equal(person(hello, maple).name, maple.name);
  assert(!('extra' in person(hello, maple)));
  now += 300;
  await maple.send({ type: 'emote', text: 'Lunch?' });
  await cedar.send({ type: 'emote', text: 'not a preset' });
  await cedar.send({ type: 'pose', ...pose('foot', 1) });
  const cooldown = await cedar.snapshot((m) => person(m, cedar)?.mode === 'run');
  assert.equal(person(cooldown, maple).emote, 'Hi!');
  assert.equal(person(cooldown, cedar).emote, '');
  now += 3200;
  await cedar.snapshot((m) => person(m, maple).emote === '');
  await maple.send({ type: 'emote', text: 'Lunch?' });
  await cedar.snapshot((m) => person(m, maple).emote === 'Lunch?');

  // Losing a socket keeps the identity briefly. A successful resume rotates
  // its token and leaves one visible guest, never a duplicate.
  now += 500;
  const closed = once(guest.ws, 'close');
  guest.ws.close();
  await closed;
  await host.snapshot(roster(host));
  now += 3000;
  const back = await join(host.room, { resume: guest.token });
  assert.equal(back.id, guest.id);
  assert.notEqual(back.token, guest.token);
  await host.snapshot(roster(host, back));
  const fresh = await join(host.room, { resume: guest.token });
  assert.notEqual(fresh.id, guest.id);
  await fresh.leave();
  const outsider = await join(other.room, { resume: back.token });
  assert.notEqual(outsider.id, guest.id);
  await outsider.leave();
  now += 200;
  await back.leave();
  await host.snapshot(roster(host));
  const replacement = await join(host.room, { resume: back.token });
  assert.notEqual(replacement.id, back.id);
  const extra = await join(host.room);
  await host.snapshot(roster(host, replacement, extra));

  const closedOther = once(other.ws, 'close');
  other.ws.close();
  await closedOther;
  // Wait for a separate room to broadcast before advancing through cleanup.
  now += 100;
  await maple.send({ type: 'pose', ...pose('foot') });
  await cedar.snapshot();
  now += 13000;
  await cedar.send({ type: 'pose', ...pose('bike') });
  await maple.snapshot();
  const tooLate = await join(other.room, { resume: other.token });
  assert.notEqual(tooLate.id, other.id);
  await tooLate.leave();
  now += 100;
  await cedar.send({ type: 'pose', ...pose('foot') });
  await maple.snapshot();
  now += 61000;
  await cedar.send({ type: 'pose', ...pose('bike') });
  await maple.snapshot();
  await refused({ type: 'join', room: other.room });

  const seats = [];
  for (let i = 0; i < 5; i++) seats.push(await join(host.room));
  await host.snapshot(roster(host, replacement, extra, ...seats));
  await refused({ type: 'join', room: host.room });
  await Promise.all(seats.map((p) => p.leave()));
  for (const client of [maple, cedar, host, guest, back, replacement, extra, other]) {
    const visible =
      client.room === 'public'
        ? [maple, cedar]
        : client.room === host.room
          ? [host, guest, fresh, replacement, extra, ...seats]
          : [other, outsider, tooLate];
    for (const frame of client.received.filter((m) => m.type === 'room')) {
      assert(frame.people.every((p) => visible.some((v) => v.id === p.id)));
      assert(!JSON.stringify(frame).includes('token'));
    }
  }
  return { host, guest: replacement, extra, maple, cedar };
}

async function checkPublic({ maple, cedar }) {
  // The seventeenth visitor enters a distinct public campus, and doesn't
  // appear in the first campus even when sending the same kind of snapshot.
  now += 200;
  const crowd = await Promise.all(Array.from({ length: 14 }, () => join('public')));
  const full = roster(maple, cedar, ...crowd);
  const group = await maple.snapshot(full);
  assert.equal(new Set(group.people.map((p) => p.name)).size, 16);
  const next = await join('public');
  await next.snapshot(roster(next));
  now += 200;
  await next.send({ type: 'pose', ...pose('bike') });
  await cedar.send({ type: 'pose', ...pose('foot') });
  await next.snapshot(roster(next));
  await maple.snapshot(full);
  await Promise.all([...crowd, next].map((p) => p.leave()));

  now += 200;
  await maple.send({ type: 'offer', kind: 'foot' });
  const offer = await cedar.snapshot((m) => roster(maple, cedar)(m) && m.race?.phase === 'open');
  const race = offer.race.id;
  await cedar.send({ type: 'accept', race });
  await maple.snapshot((m) => m.race?.runners.length === 2);
  // Dropping from the waiting list transfers the start button to the
  // next entrant. Once staged, dropping cancels a two-person countdown.
  now += 200;
  await maple.send({ type: 'drop', race });
  const waiting = await cedar.snapshot((m) => m.race?.runners.length === 1);
  assert.equal(waiting.race.runners[0].id, cedar.id);
  now += 200;
  await maple.send({ type: 'accept', race });
  await cedar.snapshot((m) => m.race?.runners.length === 2);
  await cedar.send({ type: 'start', race });
  await maple.snapshot((m) => m.race?.phase === 'stage');
  await cedar.send({ type: 'staged', race, ...pose('foot') });
  await maple.send({ type: 'staged', race, ...pose('foot', 1) });
  await maple.snapshot((m) => m.race?.phase === 'count');
  now += 200;
  await cedar.send({ type: 'drop', race });
  const done = await maple.snapshot((m) => m.race?.phase === 'done');
  assert.equal(runner(done, cedar).out, 'Left');
  assert.equal(runner(done, maple).out, 'Need two players');
  now = done.race.until;
  await maple.snapshot((m) => m.race === null);
}

function route(kind, slot, speed) {
  const poses = [];
  let from = pose(kind, slot);
  for (const gate of courses[kind].points) {
    const n = Math.ceil(Math.hypot(gate.x - from.x, gate.z - from.z) / (speed * 0.5));
    for (let i = 1; i <= n; i++) {
      const point = { ...from };
      for (const field of ['x', 'y', 'z']) point[field] += ((gate[field] - point[field]) * i) / n;
      poses.push(point);
    }
    from = poses.at(-1);
  }
  return poses;
}

async function checkRace(kind, { host, guest, extra, maple, cedar }) {
  now += 500;
  await host.send({ type: 'offer', kind });
  const offered = await guest.snapshot((m) => m.race?.phase === 'open');
  const race = offered.race.id;
  assert.equal(offered.race.kind, kind);
  now += 200;
  await host.send({ type: 'start', race });
  await guest.send({ type: 'accept', race: 'outdated' });
  assert.equal((await host.snapshot()).race.runners.length, 1);
  now += 200;
  await guest.send({ type: 'accept', race });
  await extra.send({ type: 'accept', race });
  await guest.snapshot((m) => m.race?.runners.length === 3);
  now += 200;
  await guest.send({ type: 'start', race });
  assert.equal((await host.snapshot()).race.phase, 'open');
  now += 200;
  await host.send({ type: 'start', race });
  await extra.snapshot((m) => m.race?.phase === 'stage');
  now += 200;
  await guest.send({ type: 'staged', race: 'old', ...pose(kind, 1) });
  await host.send({ type: 'staged', race, ...pose(kind) });
  const staged = await host.snapshot((m) => runner(m, host).staged);
  assert(!runner(staged, guest).staged);
  await guest.send({ type: 'staged', race, ...pose(kind, 1) });
  await extra.send({ type: 'staged', race, ...pose(kind, 2) });
  const count = await extra.snapshot((m) => m.race?.phase === 'count');
  now = count.race.until;
  const go = await host.snapshot((m) => m.race?.phase === 'go');
  assert.equal(go.race.started, now);
  await extra.send({ type: 'pose', ...pose(kind, 2), ...courses[kind].points.at(-1), ms: 1, next: 5 });
  const out = await guest.snapshot((m) => runner(m, extra).out);
  assert.equal(runner(out, extra).out, 'Left course');
  assert.equal(runner(out, extra).ms, null);

  const first = route(kind, 0, kind === 'foot' ? 4 : 7);
  const second = route(kind, 1, kind === 'foot' ? 3.2 : 5.5);
  // Finish times come from the clock, independent of client-supplied fields.
  for (let index = 0; index < Math.max(first.length, second.length); index++) {
    now += 500;
    if (first[index]) await host.send({ type: 'pose', ...first[index], ms: 1, next: 5 });
    if (second[index]) await guest.send({ type: 'pose', ...second[index] });
  }
  const final = await host.snapshot((m) => m.race?.phase === 'done');
  const peer = await guest.snapshot((m) => m.race?.phase === 'done');
  assert.deepEqual(peer.race, final.race);
  for (const [client, steps] of [
    [host, first],
    [guest, second],
  ]) {
    const result = runner(final, client);
    assert.equal(result.out, '');
    assert.equal(result.next, courses[kind].points.length);
    const finish = courses[kind].points.at(-1);
    const arrival = steps.findIndex((p) => Math.hypot(p.x - finish.x, p.z - finish.z) <= finish.r);
    assert(arrival >= 0);
    assert.equal(result.ms, (arrival + 1) * 500);
    assert.deepEqual(Object.keys(result).sort(), ['id', 'ms', 'name', 'next', 'out', 'staged']);
  }
  assert(runner(final, host).ms < runner(final, guest).ms);
  await maple.send({ type: 'pose', ...pose(kind === 'foot' ? 'bike' : 'foot') });
  const parallel = await cedar.snapshot(roster(maple, cedar));
  assert.equal(parallel.race, null);
  console.log(
    kind,
    'race in ms',
    final.race.runners.map((r) => r.ms ?? r.out),
  );
}

try {
  checkProtocol();
  checkRules();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const host = '127.0.0.1:' + server.address().port;
  endpoint = 'ws://' + host + '/live';
  origin = 'http://' + host;
  const team = [await join('create')];
  team.push(await join(team[0].room));
  const outsiders = await join('create');
  for (const [i,t] of hiddenPlaces.entries()) {
    const packet={type:'pose',mode:'walk',layer:t.id==='stars'?1:0,x:t.x,y:t.y,z:t.z,yaw:0};
    const guest=team[i%2];
    await guest.send(packet);
    now+=230;
    await guest.send(packet);
    for(const device of team){
      const album=(await device.snapshot(m=>!!m.album[t.id])).album;
      assert.equal(album[t.id],guest.name);
      assert.equal(Object.keys(album).length,i+1);
    }
  }
  now+=200;
  await outsiders.send({type:'pose',...pose('foot')});
  assert.deepEqual((await outsiders.snapshot()).album,{});
  await Promise.all([...team,outsiders].map(c=>c.leave()));
  console.log('Team passport · six discoveries shared, other room isolated');
  const players = await checkRooms();
  for (const kind of ['foot', 'bike']) await checkRace(kind, players);
  await checkPublic(players);
  await Promise.all(Object.values(players).map((p) => p.leave()));
  console.log('Live campus · rooms, visibility, emotes, resume, departures, races and cleanup passed');
} finally {
  if (server.listening) {
    server.disconnectAll();
    await new Promise((resolve) => server.close(resolve));
  }
}
