// Three architectural photographs along the north aisle of the Magistrale.
// Positions use the same local coordinates as the hall, exhibition and ride.
import { Vector3, MathUtils } from 'three/webgpu';
import { NF, FLOOR, slidePath, sampleAt, TUBE_R } from '../world/magistrale.js';
import { el } from '../ui/panel.js';

const { clamp, degToRad } = MathUtils;
export const eyeHeight = 1.59;

function at(u, v, y = FLOOR) {
  const [x, z] = NF.w(u, v);
  return new Vector3(x, y, z);
}

export const fieldStart = at(-68, -7.4);
const aisle = at(-42, -10.65);
const aisleEnd = at(-12, -10.55);
const east = degToRad(90 + NF.deg);
const level = p => Math.abs(p.y - FLOOR) < 0.44;
const groundDistance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// The lower bend of the west slide. sampleAt follows the bottom of the
// steel surface, so aim half a metre higher along the tube's normal.
const curve = sampleAt(slidePath(0), 13);
const slide = new Vector3(curve.x, curve.y, curve.z).addScaledVector(
  new Vector3(curve.ux, curve.uy, curve.uz),
  TUBE_R,
);

export function fieldSubjects(detailed = true) {
  function shot(name, spot, radius, focus, span) {
    const eye = spot.clone();
    eye.y += eyeHeight;
    const ideal = span / (2 * Math.tan(degToRad(31)) * eye.distanceTo(focus));
    return { name, spot, radius, focus, span, ideal };
  }
  // With the optional hall furnishings disabled, use the built-in west
  // staircase and first bridge. The same three viewpoints remain accessible.
  const west = at(-59.4, -7.4),
    gallery = at(-47.5, -6);
  return [
    detailed
      ? shot('The hanging sphere', west, 3.2, at(-51, -5.4, 17.4), 4.92)
      : shot('The west stair', west, 3.2, at(-45, -1.87, 8.55), 4.4),
    detailed
      ? shot('ix-quadrat windows', gallery, 2.15, at(-47.3, -11.58, 8.6), 3.5)
      : shot('The first bridge', gallery, 2.15, at(-40.6, -6, 11.1), 3.15),
    shot('The steel parabola', at(-8.1, -9.6), 2.15, slide, 3.15),
  ];
}

// The camera matrix, rather than the avatar heading, decides the photograph.
// The centre tolerance is measured in screen space, capped on ultra-wide views.
// Fill is a vertical fraction of the full photograph and responds to the lens.
export function checkFrame(camera, feet, subject, world) {
  camera.updateMatrixWorld();
  const { focus, spot, span, radius, ideal } = subject;
  const distance = groundDistance(feet, spot);
  const local = focus.clone().applyMatrix4(camera.matrixWorldInverse);
  const depth = -local.z;
  const ndc = local.applyMatrix4(camera.projectionMatrix);
  const size = depth > 0 ? (span * camera.projectionMatrix.elements[5]) / (depth * 2) : 0;
  const ratio = size / ideal;
  const centre = Math.hypot((ndc.x * Math.max(1, camera.aspect)) / 0.37, ndc.y / 0.32);
  const result = { ndc, depth, distance, size, ready: false, score: 0 };
  if (!level(feet) || distance > radius) return { ...result, reason: 'walk' };
  if (depth <= 0 || !(centre <= 1)) return { ...result, reason: 'aim' };
  if (ratio > 1.54) return { ...result, reason: 'back' };
  if (ratio < 0.6) return { ...result, reason: 'closer' };
  const ray = focus.clone().sub(camera.position);
  // At oblique angles the slide shell can be well in front of its centreline.
  const far = ray.length() - (focus === slide ? 1.5 : 0.78);
  if (world.raycast(camera.position, ray.normalize(), far)) return { ...result, reason: 'blocked' };
  const error = 29 * centre ** 1.5 + 29 * Math.abs(Math.log(ratio)) + 6 * (distance / radius) ** 2;
  return { ...result, ready: true, score: Math.round(100 - error), reason: 'ready' };
}

export function approach(feet, index, subject) {
  const [u, v] = NF.l(feet.x, feet.z);
  // Walk past the ends of the long desks before turning down the aisle.
  if (index === 2) {
    if (u < -41 && v > -9.85) return aisle;
    if (u < -13.1) return aisleEnd;
  }
  return subject.spot;
}

function icon(path) {
  return el('span', {
    'aria-hidden': 'true',
    innerHTML:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
      path +
      '"/></svg>',
  });
}

function setText(node, text) {
  if (node.textContent !== text) node.textContent = text;
}

function overlay(shoot, quit) {
  const title = el('strong'),
    count = el('small'),
    strip = Array.from({ length: 3 }, (_, i) => el('span.fs-slot', {}, '0' + (i + 1))),
    direction = icon('M12 3 21 21 12 17 3 21Z'),
    guide = el('b'),
    note = el('span'),
    shutter = el('button.fs-shutter', { onclick: shoot, 'aria-keyshortcuts': 'Z', 'aria-label': 'Take photograph' },
      icon('M3 8h4l2-3h6l2 3h4v12H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0'), el('kbd', {}, 'Z')),
    stop = el('button.fs-quit', { onclick: quit, 'aria-label': 'Leave field notes' }, icon('m6 6 12 12M6 18 18 6')),
    pin = el('div.fs-pin', { 'aria-hidden': 'true' }),
    root = el('div#field-study', {},
      el('div.fs-card', {},
        el('div', {}, count, title),
        el('div.fs-strip', { 'aria-hidden': 'true' }, strip),
        stop),
      el('div.fs-focus', { 'aria-hidden': 'true' }, el('i'), el('i'), el('i'), el('i')),
      pin,
      el('div.fs-bar', {},
        el('div.fs-bearing', {}, direction),
        el('div.fs-copy', {}, guide, note), shutter),
      el('span.fs-status', { role: 'status' }));
  const status = root.querySelector('.fs-status');
  document.body.append(root);
  return { root, title, count, strip, guide, note, shutter, direction, pin, status };
}

function photo(canvas) {
  // The game renders after update(), in the same animation callback. A
  // microtask can sample that frame before the browser presents it. No DOM
  // overlays, camera permissions, file writes or persistent storage.
  try {
    const paper = document.createElement('canvas');
    const scale = Math.min(1, 1280 / Math.max(canvas.width, canvas.height));
    paper.width = Math.max(1, Math.round(canvas.width * scale));
    paper.height = Math.max(1, Math.round(canvas.height * scale));
    paper.getContext('2d').drawImage(canvas, 0, 0, paper.width, paper.height);
    return paper.toDataURL('image/jpeg', 0.91);
  } catch {
    // A browser that disallows canvas readback can still grade composition.
    return '';
  }
}

function aimMessage(frame, bearing) {
  if (frame.reason === 'closer') return 'Step closer';
  if (frame.reason === 'back') return 'Step back';
  if (frame.reason === 'blocked') return 'Move sideways for a clear view';
  if (frame.depth <= 0 || Math.abs(frame.ndc.x) > Math.abs(frame.ndc.y)) return bearing > 0 ? 'Look right' : 'Look left';
  return frame.ndc.y > 0 ? 'Tilt up' : 'Tilt down';
}

export function fieldStudy(app, { onWin, onQuit }) {
  const { player, camera, avatar } = app;
  const eye = new Vector3(),
    behind = new Vector3(),
    mark = new Vector3();
  let round = null;

  function reset() {
    if (!round) return;
    round.keys.abort();
    round.hud.root.remove();
    document.body.classList.remove('field-study');
    // A teleport has already snapped the camera at the new location.
    if (camera.position.equals(eye)) {
      camera.position.copy(behind);
      camera.updateMatrixWorld();
      avatar.group.visible = round.visible;
    }
    round = null;
  }

  function quit() {
    if (!round) return;
    reset();
    onQuit();
  }

  function paused() {
    return app.paused || player.input.blocked || app.ui.panels.any;
  }

  function shoot() {
    if (!round || paused() || round.feedback > 0 || round.pending) return;
    round.pending = true;
  }

  function start() {
    reset();
    player.safe.clear();
    player.put(fieldStart, east, -0.07);
    const keys = new AbortController();
    const hud = overlay(shoot, quit);
    const subjects = fieldSubjects(!!app.scene.getObjectByName('MI • Magistrale'));
    round = { keys, hud, subjects, photos: [], scores: [], feedback: 0, pending: false, visible: avatar.group.visible };
    document.body.classList.add('field-study');
    window.addEventListener('keydown', e => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || paused()) return;
      if (e.target.closest?.('input,textarea,select,[contenteditable]')) return;
      if (e.code === 'KeyZ' || e.key?.toLowerCase() === 'z') {
        e.preventDefault();
        shoot();
      }
    }, { signal: keys.signal });
    update(0);
  }

  function capture(run, index, score) {
    const { hud, photos, scores } = run;
    run.feedback = 0.94;
    hud.root.dataset.state = 'taken';
    hud.shutter.disabled = true;
    setText(hud.guide, 'Frame 0' + (index + 1) + ' collected');
    setText(hud.note, 'Composition  ·  ' + score + ' / 100');
    setText(hud.status, hud.guide.textContent + '. ' + score + ' points.');
    queueMicrotask(() => {
      if (round !== run) return;
      const image = photo(app.renderer.domElement);
      photos.push(image);
      scores.push(score);
      const slot = hud.strip[index];
      slot.replaceChildren(image ? el('img', { src: image, alt: '' }) : '✓');
      slot.classList.add('done');
    });
  }

  function update(dt) {
    if (!round) return;
    if (paused()) {
      round.pending = false;
      return;
    }
    if (player.state !== 'walk' || player.slide?.active || player.free || player.input.override || player.web?.on || player.body.flying) return quit();

    const { hud, subjects, photos, scores } = round;
    // Keep the normal follow controller for navigation, but take photographs
    // through the student's eyes. Preserve its pose on the frame we finish.
    if (!camera.position.equals(eye)) {
      behind.copy(camera.position);
      round.visible = avatar.group.visible;
    }
    eye.copy(player.body.shown);
    eye.y += eyeHeight;
    camera.position.copy(eye);
    camera.updateMatrixWorld();
    avatar.group.visible = false;
    round.feedback = Math.max(0, round.feedback - dt);
    if (round.feedback > 0) return;
    const i = photos.length;
    if (i === subjects.length) {
      const result = Math.round(scores.reduce((a, b) => a + b) / scores.length);
      reset();
      onWin(result, photos);
      return;
    }
    const subject = subjects[i],
      feet = player.body.pos,
      frame = checkFrame(camera, feet, subject, app.world);
    const walking = frame.reason === 'walk',
      goal = walking ? approach(feet, i, subject) : subject.focus;
    const turn = Math.atan2(goal.x - eye.x, eye.z - goal.z) - player.follow.yaw;
    const bearing = Math.atan2(Math.sin(turn), Math.cos(turn));
    const ready = frame.ready && player.body.grounded;
    const state = walking ? 'walk' : ready ? 'ready' : 'aim';
    if (hud.root.dataset.state !== state) hud.root.dataset.state = state;
    if (hud.title.textContent !== subject.name) {
      setText(hud.count, 'Field notes  /  MI    ' + (i + 1) + ' of 3');
      setText(hud.title, subject.name);
      hud.strip[i].classList.add('current');
      if (i) hud.strip[i - 1].classList.remove('current');
    }

    let cue, hint, angle = bearing;
    if (walking) {
      const metres = Math.ceil(groundDistance(feet, goal));
      const path = goal === aisle ? 'Enter the aisle' : goal === aisleEnd ? 'Pass the desks' : 'Walk to the mark';
      cue = level(feet) ? path + ' · ' + metres + ' m' : 'Return to the ground floor';
      if (Math.abs(bearing) > 0.44) hint = (bearing > 0 ? 'Turn right' : 'Turn left') + ' · drag to look';
      else if (player.follow.pitch > 0.34) hint = 'Tilt down to find the mark';
      else if (player.follow.pitch < -0.5) hint = 'Tilt up to find the mark';
      else hint = 'WASD to walk · drag to look';
      mark.copy(goal);
      mark.y += 0.81;
      mark.project(camera);
    } else {
      mark.copy(frame.ndc);
      cue = ready ? 'Take the shot' : frame.ready ? 'Land before shooting' : aimMessage(frame, bearing);
      hint = ready ? 'Framing  ·  ' + frame.score + ' / 100' : 'Drag to centre the diamond';
      if (frame.depth > 0) angle = Math.atan2(mark.x * camera.aspect, mark.y);
      else angle = Math.sign(bearing) * Math.PI / 2;
      if (frame.reason === 'back' || frame.reason === 'closer') {
        angle = frame.reason === 'back' ? Math.PI : 0;
        hint = 'Keep the diamond centred';
      }
    }
    setText(hud.guide, cue);
    setText(hud.note, hint);
    const live = walking ? 'Walk to the mark' : cue;
    setText(hud.status, subject.name + '. ' + live + (ready ? '. Press Z.' : ''));
    hud.shutter.disabled = !ready;
    hud.direction.style.transform = 'rotate(' + angle.toFixed(3) + 'rad)';
    hud.pin.hidden = mark.z > 1 || mark.z < -1 || Math.abs(mark.x) > 0.92 || Math.abs(mark.y) > 0.78;
    if (!hud.pin.hidden) {
      hud.pin.style.left = (50 + mark.x * 50).toFixed(2) + '%';
      hud.pin.style.top = (50 - mark.y * 50).toFixed(2) + '%';
    }
    if (round.pending) {
      round.pending = false;
      if (ready) capture(round, i, frame.score);
      else if (hud.guide.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches)
        hud.guide.animate([{ opacity: 0.4 }, { opacity: 1 }], 290);
    }
  }

  return { start, update, reset, get active() { return !!round; } };
}
