// tracks.js: the tyre tracks the bike leaves on soft ground.
//
// A ring of 4096 short quads (one draw): each wheel lays a new one every 0.3 m on ground that takes a track (lawn,
// meadow, pitch, field, wood: grass pressed flat, fading in 2 minutes; gravel, paths, dirt: pushed aside, 10 minutes;
// paving and asphalt: none; src/world/surface.js). A quad multiplies the ground under it by a darker tint, stronger in
// the middle of the tyre than at its edges, fading to nothing over its life. Only the quads written since the last frame
// are sent to the GPU (addUpdateRange). The mesh is transparent, so it is drawn in the scene pass only and never in the
// pre-pass that writes motion vectors: a slot that is reused moves nothing on screen.
import * as THREE from 'three/webgpu';
import { attribute, uniform, float, vec3, vec4, select, abs, max, mix, smoothstep } from 'three/tsl';
import { surfaceOf, TRACKS } from './surface.js';

const N = 4096;                                        // quads in the ring
const EVERY = 0.3;                                     // m between the ends of a quad
const WIDTH = 0.065;                                   // m: a 26 x 1.75 tyre (47 mm) and the blades it lays down
const LIFT = 0.02;                                     // m above the ground (and a depth bias for the rest)
const KINDS = Object.keys(TRACKS);                     // grass, gravel

export class Tracks {
  constructor() {
    const g = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(N * 4 * 3), 3);
    this.info = new THREE.BufferAttribute(new Float32Array(N * 4 * 4).fill(-1e6), 4);     // birth, life, side (-1, 1), kind
    g.setAttribute('position', this.pos);
    g.setAttribute('aTrack', this.info);
    const idx = new Uint16Array(N * 6);
    for (let i = 0; i < N; i++) idx.set([i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2], i * 6);
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);

    this.now = uniform(0);
    const m = new THREE.MeshBasicNodeMaterial();
    const a = attribute('aTrack', 'vec4'), age = this.now.sub(a.x), life = a.y, grass = a.w.lessThan(0.5);
    // across the tyre: a.z runs from -1 on one edge to 1 on the other; the kind's strength comes from the table
    const strength = select(grass, float(TRACKS.grass.opacity), float(TRACKS.gravel.opacity));
    const fade = max(float(1).sub(age.div(life)), 0).mul(float(1).sub(smoothstep(0.55, 1, abs(a.z))));
    const tint = select(grass, vec3(...TRACKS.grass.tint), vec3(...TRACKS.gravel.tint));
    m.colorNode = vec4(mix(vec3(1), tint, strength.mul(fade)), 1);
    m.transparent = true;
    m.depthWrite = false;
    m.blending = THREE.CustomBlending;                 // result = this colour x what is drawn: a multiply
    m.blendSrc = THREE.DstColorFactor; m.blendDst = THREE.ZeroFactor;
    m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor;
    m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4;
    m.fog = false;
    m.toneMapped = false;
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.name = 'tracks';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    this.next = 0; this.time = 0; this.written = 0;
    this.last = [null, null];                          // per wheel: where its strip ended { x, y, z, kind }
    this.dirty = null;                                 // [first, last] quads written this frame
    this.span = null;                                  // [first, last] quads waiting for the renderer to send them
  }

  /** Forget where the strips ended (a teleport, getting off): the next marks start new ones. */
  break() { this.last[0] = this.last[1] = null; }

  /** Wheel i (0 front, 1 rear) touches the ground at x, y, z, on ground class cls. */
  mark(i, x, y, z, cls) {
    const kind = surfaceOf(cls).track, l = this.last[i];
    if (!kind) { this.last[i] = null; return; }
    if (!l || l.kind !== kind) { this.last[i] = { x, y, z, kind }; return; }
    const dx = x - l.x, dz = z - l.z, d = Math.hypot(dx, dz);
    if (d < EVERY) return;
    if (d > 3) { this.last[i] = { x, y, z, kind }; return; }         // jumped: start again
    const t = TRACKS[kind], sx = -dz / d * WIDTH / 2, sz = dx / d * WIDTH / 2, q = this.next;
    const P = this.pos.array, I = this.info.array;
    const corners = [[l.x - sx, l.y, l.z - sz, -1], [x - sx, y, z - sz, -1], [x + sx, y, z + sz, 1], [l.x + sx, l.y, l.z + sz, 1]];
    corners.forEach(([cx, cy, cz, side], k) => {
      P.set([cx, cy + LIFT, cz], (q * 4 + k) * 3);
      I.set([this.time, t.life, side, KINDS.indexOf(kind)], (q * 4 + k) * 4);
    });
    this.dirty = this.dirty ? [Math.min(this.dirty[0], q), Math.max(this.dirty[1], q)] : [q, q];
    if (q < this.dirty[0] || this.dirty[1] - this.dirty[0] > N / 2) this.dirty = [0, N - 1];     // wrapped round
    this.next = (q + 1) % N;
    this.written++;
    this.last[i] = { x, y, z, kind };
  }

  /** Once a frame: the clock, and the new quads up to the GPU. Several updates can come before one frame is drawn
   *  (sim.ride, a slow frame): the renderer empties an attribute's update ranges once it has sent them, so until then
   *  the range keeps growing to cover every quad written since the last upload. */
  update(dt) {
    this.time += dt;
    this.now.value = this.time;
    if (!this.dirty) return;
    if (!this.pos.updateRanges.length) this.span = null;            // sent
    const [a, b] = this.span ? [Math.min(this.span[0], this.dirty[0]), Math.max(this.span[1], this.dirty[1])] : this.dirty;
    this.span = [a, b];
    this.pos.clearUpdateRanges(); this.info.clearUpdateRanges();
    this.pos.addUpdateRange(a * 12, (b - a + 1) * 12);
    this.info.addUpdateRange(a * 16, (b - a + 1) * 16);
    this.pos.needsUpdate = true; this.info.needsUpdate = true;
    this.dirty = null;
  }
}
