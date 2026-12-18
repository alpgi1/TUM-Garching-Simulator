// The foyer doorway is a floor transfer. Once through it the usual walking capsule
// uses a separate indoor collision grid so the packed roof cannot obstruct the aisles.
import * as T from 'three/webgpu';
import { Body } from '../player/body.js';
import { CollisionWorld } from '../player/collision.js';
import { el } from '../ui/panel.js';
import { fittings, printShop } from './fittings.js';
import { buildAuditorium, lecturePlan } from './mw2001.js';

export const lobby = { x: 189.75, y: 6.01, z: -273.05, yaw: Math.PI, pitch: 0 };
export const nearLobby = p => Math.abs(p.y - lobby.y) < 0.68 && Math.abs(p.x - lobby.x) < 2.45 && p.z >= -274.65 && p.z < -270.78;
const layer = 2;
const rotation = Math.atan2(0.739, -0.674),
  cos = Math.cos(rotation),
  sin = Math.sin(rotation);
const floor = 9.02; // assumed lecture floor. Top landing is 5.10 m higher.
export function auditoriumPosition(p, target = new T.Vector3()) {
  return target.set(200.7 + cos * p.x - sin * p.z, floor + p.y, -250.3 + sin * p.x + cos * p.z);
}

export function lectureWorld() {
  return new CollisionWorld({
    terrain: { surfaceAt: () => 0 },
    campus: { x0: -23, x1: 23, z0: -23, z1: 23 },
    ground: {
      userData: { classes: ['floor', 'water', 'building'], x0: -25, z0: -25, nx: 1, nz: 1, res: 50 },
      image: { data: new Uint8Array(2) },
    },
    chunks: [],
    props: { arrays: { points: [], lines: [] } },
    forest: { eachTrunk() {} },
  });
}

// Ground floor access. The overhead wayfinding panel and lift are an in-game
// shortcut to the 2. OG, not a reconstruction of the unmeasured stair core.
export function foyerDoor(scene, world, atlas) {
  const kit = fittings(scene, world, 'MW • auditorium access', null, atlas),
    { box, sign, lamp } = kit;
  const { x, y } = lobby,
    z = -270.83;
  box(0x243546, x, y + 1.53, z, 3.54, 3.06, 0.14);
  for (const d of [-1, 1]) {
    box(0x8c979e, x + d * 0.584, y + 1.178, z - 0.109, 1.15, 2.351, 0.09);
    box(0xb7bdbe, x + d * 0.584, y + 1.178, z - 0.158, 1.09, 2.31, 0.012);
    box(0x667484, x + d * 1.22, y + 1.22, z - 0.127, 0.086, 2.44, 0.15);
    box(0x063d6e, x + d * 1.52, y + 1.5, z - 0.107, 0.41, 2.98, 0.11);
  }
  box(0x223542, x + 1.53, y + 1.22, z - 0.184, 0.156, 0.38, 0.07);
  lamp(0xffcc79, x + 1.53, y + 1.25, z - 0.225, 0.07, 0.07, 0.009);
  lamp(0xffefd7, x, y + 2.408, z - 0.16, 2.33, 0.034, 0.02);
  box(0x124b7e, x, y + 2.715, z - 0.118, 2.45, 0.49, 0.07);
  sign('auditorium', x, y + 2.715, z - 0.165, 2.36, 0.453, Math.PI);
  box(0x32424f, x, y + 0.015, z - 0.55, 2.46, 0.025, 0.66);
  for (const d of [-1, 1]) box(0xf8c168, x, y + 0.031, z - 0.53 + d * 0.27, 2.32, 0.004, 0.021);
  kit.solid(x, z - 0.048, 3.55, 0.29, y, 3.06);
  return kit.finish();
}

function lobbyArt() {
  return printShop([
    [
      'auditorium',
      '#064a80',
      (c, text) => {
        c.save();
        c.scale(0.62, 1);
        text('MW 2001', 24, 124, 103, '#fff', 700);
        c.restore();
        // Keep the destination readable on an unusually wide placard.
        c.fillStyle = '#ffcb73';
        c.fillRect(325, 28, 5, 186);
        text('2. OG', 356, 125, 94, '#ffde99');
      },
    ],
  ]);
}
const near = (a, b, r) => Math.abs(a.y - b.y) < 0.8 && Math.hypot(a.x - b.x, a.z - b.z) < r;
export function lectureVisit(app, person) {
  const { camera, player, scene, world } = app;
  const { input, follow, body, avatar } = player;
  const { entrance, goal, seat } = lecturePlan;
  const door = foyerDoor(scene, world, lobbyArt());
  const hint = el('div#lecture-hint', { role: 'status', hidden: true });
  document.body.append(hint);
  let group,
    hall,
    walker,
    inside = false,
    seated = false;
  function build() {
    if (group) return;
    const local = lectureWorld();
    walker = new Body(local);
    group = new T.Group();
    group.name = 'MW 2001 • Rudolf-Diesel-Hörsaal';
    auditoriumPosition({ x: 0, y: 0, z: 0 }, group.position);
    group.rotation.y = -rotation;
    hall = buildAuditorium(group, local, person);
    group.traverse(o => o.layers.set(layer));
    group.visible = false;
    scene.add(group);
  }
  function show() {
    const a = walker;
    auditoriumPosition(a.pos, body.pos);
    auditoriumPosition(a.prev, body.prev);
    auditoriumPosition(a.shown, body.shown);
    body.vel.set(cos * a.vel.x - sin * a.vel.z, a.vel.y, sin * a.vel.x + cos * a.vel.z);
    body.yaw = rotation + a.yaw;
    body.grounded = a.grounded;
    body.landed = a.landed;
    body.turn = a.turn;
    if (seated) auditoriumPosition(seat, camera.position);
    else {
      camera.position.copy(body.shown);
      camera.position.y += 1.61;
    }
    camera.rotation.set(follow.pitch, -follow.yaw, 0, 'YXZ');
    camera.layers.set(layer);
    if (avatar) avatar.group.visible = false;
  }
  function arrive(p = entrance) {
    walker.place(p.x, p.y, p.z, p.yaw);
    follow.yaw = rotation + p.yaw;
    follow.pitch = p.pitch;
    show();
  }
  function enter() {
    if (player.state !== 'walk' || player.free || player.slide?.active || player.slide?.carrying || player.web.on || player.calling)
      return false;
    build();
    player.safe.clear();
    group.visible = inside = true;
    seated = false;
    document.body.classList.add('in-lecture');
    arrive();
    app.audio?.ui('go', 0.32);
    return true;
  }
  function clear() {
    if (!inside) return;
    hall.setProjection(true);
    group.visible = inside = seated = false;
    camera.layers.set(0);
    hint.hidden = true;
    document.body.classList.remove('in-lecture');
    player.safe.clear();
  }
  player.onPlace(clear);
  function leave() {
    if (!inside) return;
    clear();
    player.put(lobby, -Math.PI / 2, 0);
    app.audio?.ui('close', 0.24);
    return lobby;
  }
  function sit() {
    if (!inside) return;
    seated = true;
    arrive({ ...goal, yaw: seat.yaw, pitch: seat.pitch });
  }
  function byExit() {
    return near({ ...walker.pos, x: Math.abs(walker.pos.x) }, entrance, 2.1);
  }
  function interact() {
    if (!inside) return nearLobby(body.pos) && body.grounded && enter() ? 'lecture' : null;
    if (seated) {
      seated = false;
      arrive({ ...goal, yaw: Math.PI / 2, pitch: 0.1 });
    } else if (byExit()) leave();
    else if (near(walker.pos, goal, 1.62)) sit();
    return 'lecture';
  }
  function walk(dt) {
    const look = input.takeLook();
    input.takeZoom();
    input.pressed('jump');
    follow.yaw += look.x;
    follow.pitch = T.MathUtils.clamp(follow.pitch + look.y, -1.23, 1.25);
    const m = input.move,
      yaw = follow.yaw - rotation,
      s = Math.sin(yaw),
      c = Math.cos(yaw);
    if (!seated) walker.update(dt, { x: s * m.y + c * m.x, z: -c * m.y + s * m.x, run: input.run, jump: false });
    // Advance the same stride phase as outdoors so walking sounds line up.
    avatar?.update(dt, walker, walker.world);
    show();
  }
  function update() {
    door.visible = !inside && Math.hypot(camera.position.x - lobby.x, camera.position.z - lobby.z) < 95;
    if (inside) camera.layers.set(layer); // the U6 view selects its layer earlier in the frame
    const action = inside
      ? seated
        ? 'Stand up'
        : byExit()
          ? 'Return to Faculty Street'
          : near(walker.pos, goal, 1.62)
            ? 'Take your seat'
            : null
      : nearLobby(body.pos) && player.state === 'walk' && !player.slide?.carrying && !player.free
        ? 'MW 2001 · Floor 2'
        : null;
    // The run's compass gives the forward instruction at the door and the seat.
    hint.hidden = !action || input.blocked || !!app.activities?.run || !!app.activities?.showingResult;
    if (action && hint.dataset.action !== action) {
      hint.dataset.action = action;
      hint.replaceChildren(el('kbd', {}, input.touch ? 'Use' : 'E'), ' ' + action);
      if (seated && !input.touch) hint.append('　', el('kbd', {}, 'Z'), ' Light lab');
    }
  }
  return {
    enter,
    leave,
    interact,
    walk,
    update,
    sit,
    project: working => hall?.setProjection(working),
    get inside() {
      return inside;
    },
    get seated() {
      return seated;
    },
    get local() {
      return inside ? walker.pos : null;
    },
  };
}
