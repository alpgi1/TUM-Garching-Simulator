// PGdP Connected. Simulated reservations for the 894 seats in the MW 2001
// model. Work out every possible input locally once. Never save Java source.
import * as T from 'three/webgpu';
import { el } from '../ui/panel.js';
import { lobby, auditoriumPosition } from './lectureVisit.js';
import { lecturePlan } from './mw2001.js';
import { exercise, checkJava } from './javaExercise.js';
import { compileBody, JavaProblem } from './miniJava.js';

const key = 'garching.pgdp.mw2001.v1';
const seats = 894;
const waves = [920, 876, 892, 893, 894, 890];
const counts = waves.flatMap(n => [n, n + 1]); // standing, seated
const correct = counts.map(n => Math.max(0, seats - n));
const starter = compileBody(exercise.starter);
const initial = counts.map(n => starter(seats, n));

export function reservations(store) {
  let values = initial;
  try {
    const saved = JSON.parse(store?.getItem(key));
    if (Array.isArray(saved) && saved.length === counts.length && correct.every((v, i) => saved[i] === v)) values = saved;
  } catch {}
  return {
    get linked() {
      return values !== initial;
    },
    read(wave, seated) {
      const i = 2 * wave + Number(seated);
      return { seats, students: counts[i], free: values[i], linked: this.linked };
    },
    submit(source) {
      // Only a complete submission can replace a working display.
      if (!checkJava(source, true).ok) return { error: 'Pass all ten tests first.' };
      const run = compileBody(source);
      const next = [];
      for (const [i, n] of counts.entries()) {
        const call = 'freeSeats(' + seats + ', ' + n + ')';
        try {
          const result = run(seats, n);
          if (result !== correct[i]) return { error: call + ' returned ' + result + '. Expected ' + correct[i] + '.' };
          next.push(result);
        } catch (e) {
          if (!(e instanceof JavaProblem)) throw e;
          return { error: call + ' · ' + e.message };
        }
      }
      values = next;
      try {
        store?.setItem(key, JSON.stringify(values));
      } catch {}
      return this.read(0, true);
    },
  };
}

// A portrait monitor fits in the narrow strip between the projection screen
// and the right chalkboard rail. Place it only on the indoor camera layer.
const mount = { x: 5.79, y: 4.52, z: -12.64 };
function makeDisplay(scene) {
  const panel = new T.Mesh(new T.BoxGeometry(1.54, 2.98, 0.16), new T.MeshBasicNodeMaterial({ color: 0x22252c }));
  panel.name = 'MW 2001 • PGdP Connected';
  auditoriumPosition(mount, panel.position);
  panel.lookAt(auditoriumPosition({ ...mount, z: mount.z + 1 }));
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 1024;
  const g = c.getContext('2d');
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const face = new T.Mesh(new T.PlaneGeometry(1.43, 2.86), new T.MeshBasicNodeMaterial({ map }));
  face.position.z = 0.082;
  panel.add(face);
  panel.layers.set(2);
  face.layers.set(2);
  scene.add(panel);
  const label = (text, y, size, color) => {
    g.font = 'bold ' + size + 'px Arial, sans-serif';
    g.textAlign = 'center';
    g.fillStyle = color;
    g.fillText(text, 256, y, 466);
  };
  return ({ linked, students, free }) => {
    const white = '#fff9e8', ink = '#09202d', highlight = linked ? '#7ce7bf' : '#ff9967';
    g.fillStyle = ink;
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = highlight;
    g.fillRect(0, 0, c.width, 138);
    label('MW 2001', 97, 82, ink);
    label(linked ? 'MI  /  CONNECTED' : 'MI  /  STARTER', 235, 44, highlight);
    label(free, 506, 234, free < 0 ? highlight : white);
    label(free === 1 ? 'FREE SEAT' : 'FREE SEATS', 593, 57, white);
    for (let i = 0; i < 18; i++) {
      g.fillStyle = i < free ? highlight : '#365365';
      g.fillRect(34 + (i % 9) * 50, 651 + Math.floor(i / 9) * 44, 42, 34);
    }
    label(students + ' / ' + seats, 832, 67, white);
    label('SIMULATED BOOKINGS', 889, 35, '#a7c7cd');
    label('PGdP   •   freeSeats()', 980, 38, highlight);
    map.needsUpdate = true;
  };
}

export function connected(app) {
  const { player, activities, ui, scene } = app;
  if (!activities?.study || !player.lecture) return null;
  let store;
  try {
    store = localStorage;
  } catch {}
  const feed = reservations(store);
  const tag = el('strong'), detail = el('span');
  const cue = el('div#pg-board', { hidden: true, role: 'status' }, tag, detail);
  document.body.append(cue);
  let draw, last = '', time = 0, focus = false;
  const read = () => feed.read(Math.floor(time / 5), player.lecture.seated);
  function update(dt) {
    if (!player.lecture.inside) {
      focus = false;
      time = 0;
      cue.hidden = true;
      return;
    }
    time = (time + dt) % (waves.length * 5);
    const value = read();
    const id = value.students + '/' + value.linked;
    if (last !== id) {
      last = id;
      draw ??= makeDisplay(scene);
      draw(value);
      tag.textContent = 'MW 2001　·　' + value.free + ' free ' + (value.free === 1 ? 'seat' : 'seats');
      detail.textContent = 'freeSeats(894, ' + value.students + ')　/　' + (value.linked ? 'Your Java method' : 'Starter code');
    }
    if (!player.lecture.seated) focus = false;
    cue.hidden = !focus || ui.panels.any;
  }
  function visit() {
    if (player.slide?.active || player.input.override || player.free) return false;
    ui.panels.closeAll();
    player.put(lobby, lobby.yaw, 0);
    if (!player.lecture.enter()) return false;
    player.lecture.sit();
    const { seat } = lecturePlan;
    player.follow.yaw += Math.atan2(mount.x - seat.x, seat.z - mount.z) - seat.yaw;
    player.follow.pitch = Math.atan2(mount.y - seat.y, Math.hypot(mount.x - seat.x, mount.z - seat.z));
    time = 0;
    focus = true;
    update(0);
    return true;
  }
  return {
    open: () => feed.linked ? visit() : activities.start('pgdp'),
    submit: source => feed.submit(source),
    visit,
    update,
    get linked() { return feed.linked; },
    get reading() { return read(); },
  };
}
