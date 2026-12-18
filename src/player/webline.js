// webline.js: the web as it is drawn (?swing), and the marks for aiming it.
//
//   WebLine   a thin white tube from the hand to the anchor. It flies out in a tenth of a second with a ripple, sags while
//             slack, and is never thinner than about a pixel and a half, so it reads at 40 m. Its shape lives in the
//             vertex shader; per frame only its matrix and a few uniforms change, so motion vectors (TRAA) stay right.
//   AimMarks  a small crosshair in the middle of the screen, lit when a web would stick, and a ring where it would.
import * as THREE from 'three/webgpu';
import { Fn, positionGeometry, modelWorldMatrix, cameraPosition, uniform, vec3, vec4, float, max, sin, length, PI } from 'three/tsl';

const SIDES = 6, ALONG = 24;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
const Y = new THREE.Vector3(0, 1, 0);

export class WebLine {
  constructor() {
    const g = new THREE.CylinderGeometry(1, 1, 1, SIDES, ALONG, true);
    g.translate(0, 0.5, 0);                               // y 0 at the hand, 1 at the anchor
    this.u = {
      len: uniform(1), reach: uniform(1), sag: uniform(new THREE.Vector3()), ripple: uniform(0), phase: uniform(0),
      side: uniform(new THREE.Vector3(1, 0, 0)), width: uniform(0.012), pixel: uniform(0.0011),
    };
    const u = this.u;
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.55, metalness: 0 });
    m.colorNode = vec3(0.9, 0.92, 0.93);
    m.emissiveNode = vec3(0.16, 0.17, 0.18);              // reads in the shade too
    m.positionNode = Fn(() => {
      const p = positionGeometry, t = p.y.mul(u.reach);
      // the line: out to the anchor, sagging in the middle while slack, a ripple running along it as it flies
      const bow = t.mul(float(1).sub(t)).mul(4);
      const axis = vec3(0, t.mul(u.len), 0).add(u.sag.mul(bow)).add(u.side.mul(u.ripple.mul(sin(PI.mul(t))).mul(sin(t.mul(17).sub(u.phase)))));
      // about a pixel and a half wide at any distance, never thinner than the web itself
      const world = modelWorldMatrix.mul(vec4(axis, 1)).xyz;
      const r = max(u.width, length(world.sub(cameraPosition)).mul(u.pixel));
      return axis.add(vec3(p.x, 0, p.z).mul(r));
    })();
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.name = 'web';
    this.mesh.frustumCulled = false;
    this.mesh.matrixAutoUpdate = false;
    this.mesh.visible = false;
    this.mesh.castShadow = false;
    this.shot = 0;                                         // time since the web was shot
  }

  /**
   * @param {THREE.Vector3} hand    where the web leaves the hand
   * @param {import('./swing.js').Swing} web
   * @param {THREE.PerspectiveCamera} camera
   */
  update(dt, hand, web, camera) {
    const { mesh, u } = this;
    if (!web.on) { mesh.visible = false; this.shot = 0; return; }
    this.shot += dt;
    const d = _a.subVectors(web.anchor, hand), len = d.length();
    d.divideScalar(len || 1);
    _q.setFromUnitVectors(Y, d);
    mesh.matrix.compose(hand, _q, _b.set(1, 1, 1));
    mesh.matrixWorldNeedsUpdate = true;
    mesh.visible = true;
    u.len.value = len;
    u.reach.value = Math.min(1, this.shot / 0.09);
    // slack: hangs by about half of what it has to spare, in the world's down, given in the line's own frame
    const slack = Math.max(0, web.len - len - 0.05);
    _q.invert();
    u.sag.value.set(0, -Math.min(slack * 0.5, len * 0.3), 0).applyQuaternion(_q);
    u.ripple.value = 0.35 * Math.exp(-this.shot * 7);
    u.phase.value = this.shot * 40;
    // the ripple goes sideways as the camera sees it
    _b.subVectors(camera.position, hand).cross(d).normalize().applyQuaternion(_q);
    u.side.value.copy(_b);
    u.pixel.value = Math.tan(camera.fov * Math.PI / 360) * 2 / Math.max(1, innerHeight) * 0.75;
  }
}

const CSS = `
#webAim { position: fixed; left: 50%; top: 50%; width: 6px; height: 6px; margin: -3px 0 0 -3px; border-radius: 50%;
  background: #ffffff55; box-shadow: 0 0 0 1px #0004; pointer-events: none; z-index: 4; transition: background .12s, transform .12s; }
#webAim.ok { background: #fff; transform: scale(1.35); }
#webAim.miss { background: #f2785c; transform: scale(1.6); }
#webMark { position: fixed; left: 0; top: 0; width: 18px; height: 18px; margin: -11px 0 0 -11px; border: 2px solid #fff;
  border-radius: 50%; box-shadow: 0 0 0 1px #0005, inset 0 0 0 1px #0005; pointer-events: none; z-index: 4; display: none; }
#webMark.assist { border-style: dashed; }
`;

export class AimMarks {
  constructor() {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    this.dot = Object.assign(document.createElement('div'), { id: 'webAim' });
    this.ring = Object.assign(document.createElement('div'), { id: 'webMark' });
    document.body.append(this.dot, this.ring);
    this.state = '';
  }

  /** aim: what Swing.find gave, or null; miss: a web was just shot at nothing. */
  update(aim, miss, camera, visible) {
    const state = !visible ? 'hidden' : miss ? 'miss' : aim ? 'ok' : '';
    if (state !== this.state) {
      this.dot.className = state;
      this.dot.style.display = state === 'hidden' ? 'none' : '';
      this.state = state;
    }
    if (aim && visible) camera.updateMatrixWorld();      // the camera has moved since it was last drawn
    const p = aim && visible && _a.copy(aim.point).project(camera);
    if (!p || p.z > 1) { this.ring.style.display = 'none'; return; }
    this.ring.style.display = 'block';
    this.ring.className = aim.assisted ? 'assist' : '';
    this.ring.style.transform = `translate(${((p.x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - p.y) / 2 * innerHeight).toFixed(1)}px)`;
  }
}

// Aiming is opt-in. The rope and its feedback work on the first press.
export function swingView(player, scene, camera, params) {
  const hand = new THREE.Vector3(), line = new WebLine(), marks = new AimMarks();
  scene.add(line.mesh);
  player.webAim = params.has('swing');
  const label = document.createElement('div');
  label.id = 'swing-guide';
  label.hidden = true;
  document.body.append(label);
  const toggle = () => {
    player.webAim = !player.webAim;
    player.aimClock = 0;
  };
  addEventListener('keydown', e => {
    if (e.code === 'KeyB' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && !player.input.blocked) toggle();
  });
  return {
    toggle,
    update(dt) {
      const {web, body, avatar} = player;
      line.update(dt, web.on ? avatar.hand(web.hand, hand) : hand, web, camera);
      const show = player.canSwing && (player.webAim || player.miss > 0 || web.on || body.flying);
      marks.update(player.aim, player.miss > 0, camera, show && !web.on);
      label.hidden = !show;
      if (!show) return;
      const text = player.input.touch
        ? (web.on ? 'Release Swing to glide' : player.miss > 0 ? 'Look up at a nearby roof and try again' : 'Hold Swing to catch a roof')
        : web.on ? Math.round(body.vel.length() * 3.6) + ' km/h   ·   Shift  reel in   ·   Space  leap   ·   Release to glide'
        : player.miss > 0 ? 'Aim higher at a nearby roof   ·   Release and hold X again'
        : body.flying ? 'In flight   ·   Hold X to catch another edge'
        : 'Aim at a roof   ·   Hold X to swing   ·   B  hide aim';
      if (label.textContent !== text) label.textContent = text;
    },
  };
}
