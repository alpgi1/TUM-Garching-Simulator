// soundscape.mjs: the sounds' world in Node, for tools/check/sounds.mjs and listen.mjs: the campus's CollisionWorld,
// the probe, the director, and a walker that is the browser's own Body and Avatar (so the footsteps come from the real
// walk cycle), plus the scripted 30 s walk that listen.mjs renders.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { loadWorld } from './world.mjs';
import { decodePack } from '../../src/data/pack.js';
import { Body } from '../../src/player/body.js';
import { Avatar } from '../../src/player/avatar.js';
import { Probe } from '../../src/audio/probe.js';
import { Director, gustAt } from '../../src/audio/director.js';
import { rng } from '../../src/audio/procedural.js';
import { windNow } from '../../src/look/wind.js';
import { noiseTexture } from '../../src/look/noise.js';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const gz = f => new Uint8Array(gunzipSync(readFileSync(join(ROOT, f))));

export function loadScene() {
  const { world, terrain, manifest, models, holes } = loadWorld();
  const trees = decodePack(gz(`data/pack/${manifest.trees}`).buffer);
  const map = JSON.parse(new TextDecoder().decode(gz(`data/pack/${manifest.map}`)));
  const sounds = JSON.parse(readFileSync(join(ROOT, 'assets', 'sounds.json'), 'utf8'));
  const probe = new Probe({ world, trees, map });
  const avatarPack = decodePack(gz('assets/character/student.bin.gz').buffer);
  return {
    world, terrain, manifest, models, holes, trees, map, sounds, probe,
    director: (seed = 1) => new Director({ manifest: sounds, probe, rand: rng(seed) }),
    avatar: () => new Avatar(avatarPack, new THREE.Texture()),
  };
}

/** The player: Body and Avatar as in the browser; collects the footsteps and landings. */
export class Walker {
  constructor(scene) {
    this.scene = scene; this.body = new Body(scene.world); this.avatar = scene.avatar();
    this.steps = []; this.falling = 0; this.wasGrounded = true;
    this.avatar.onStep = (side, foot) => this.steps.push({ side, x: foot.x, y: Math.min(foot.y, this.body.pos.y + 0.3), z: foot.z });
  }

  place(x, z, yaw = 0) {
    const w = this.scene.world, y = w.support(x, z, this.scene.terrain.surfaceAt(x, z) + 1);
    this.body.place(x, y, z, yaw);
    this.wasGrounded = true; this.falling = 0;
  }

  /** One frame towards dir ({ x, z } of length 0..1, or null to stand). Returns { steps, landed }. */
  frame(dt, dir, run = false, jump = false) {
    const b = this.body;
    b.update(dt, { x: dir?.x ?? 0, z: dir?.z ?? 0, run, jump });
    this.avatar.update(dt, b, this.scene.world);
    let landed = 0;
    if (!b.grounded) this.falling = Math.max(this.falling, -b.vel.y);
    else if (!this.wasGrounded) { landed = this.falling; this.falling = 0; }
    this.wasGrounded = b.grounded;
    return { steps: this.steps.splice(0), landed };
  }

  /** The director's state for this frame, as src/audio/index.js builds it in the browser. */
  state(t, clock, { steps, landed }, bike = null) {
    const b = this.body, ear = { x: b.pos.x, y: b.pos.y + 1.6, z: b.pos.z };
    return {
      t, ear, clock, steps, landed, bike,
      player: { x: b.pos.x, y: b.pos.y, z: b.pos.z, speed: b.speed, grounded: b.grounded, running: false },
      gust: gustAt(noiseTexture.image.data, ear.x, ear.z, t, windNow()),
    };
  }
}

/** Seconds since midnight of 'hh:mm[:ss]'. */
export const hms = s => s.split(':').map(Number).reduce((a, v, i) => a + v * [3600, 60, 1][i], 0);

/**
 * The U6 stairs of an exit: where to stand at the top and which way is down (the stairs run along z on the pit's
 * west side; the open end is found by trying both, as tools/check/walk.mjs does).
 */
export function stairsOf(scene, ref) {
  const e = scene.probe.exits.find(x => x.ref === ref), { x0, x1, z0, z1, floor } = e.pit;
  const x = x0 + 0.25 + (x1 - 3.1 - x0 - 0.25) / 2;
  for (const dir of [1, -1]) {
    const top = dir > 0 ? z0 : z1, w = new Walker(scene);
    w.place(x, top - dir * 3);
    let low = Infinity;
    for (let t = 0; t < 12; t += 1 / 60) { w.frame(1 / 60, { x: 0, z: dir }); low = Math.min(low, w.body.pos.y); }
    if (low < floor + 0.3) return { x, start: top - dir * 3, dir, floor };
  }
  return null;
}

/**
 * The scripted walk (Thursday 12:00:10, so that a train comes in at 20 s):
 *   0-9 s    the asphalt footway 45 m north of exit A, walking east onto the lawn
 *   9-17 s   the Mensa's courtyard at lunch, walking east
 *   17-30 s  the top of the stairs of U6 exit A, then down into the pit while the train arrives
 * Calls onFrame(t, state, frame, walker) every frame. Returns the director.
 */
export function scriptedWalk(scene, { dt = 1 / 30, seed = 1, onFrame = () => {} } = {}) {
  const director = scene.director(seed), clock = { seconds: hms('12:00:10'), weekday: 4 };
  const s = stairsOf(scene, 'A');
  const legs = [
    { from: 0, at: [243, -300], dir: { x: 1, z: 0 } },
    { from: 9, at: [262, -548], dir: { x: 1, z: 0 } },
    { from: 17, at: [s.x, s.start - s.dir * 4], dir: { x: 0, z: s.dir } },
  ];
  const w = new Walker(scene);
  let leg = -1;
  for (let i = 0, t = 0; t < 30; i++, t = i * dt) {
    const next = legs.findLastIndex(l => t >= l.from);
    if (next !== leg) { leg = next; w.place(...legs[leg].at, Math.atan2(legs[leg].dir.x, -legs[leg].dir.z)); }
    const moved = w.frame(dt, legs[leg].dir);
    clock.seconds = hms('12:00:10') + t;
    const state = w.state(t, { ...clock }, moved);
    const frame = director.update(dt, state);
    onFrame(t, state, frame, w);
  }
  return director;
}
