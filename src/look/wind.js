// wind.js: one wind for everything that moves with the air (backlog D27): the painted clouds, the grass, the tree
// crowns, and later falling leaves and particles. One direction, one speed and one gustiness, so clouds drifting over
// the sky, the gusts running through the lawn and the crowns leaning away all agree.
//
// Used by look A (?look=maket): today's look keeps its own wind constants, so it stays exactly as it was.
//
//   windUniforms.dir       where the wind blows to, on the ground (x east, y = z south), a unit vector (setWind keeps it one)
//   windUniforms.speed     metres per second near the ground (clouds move faster, see cloudSpeed)
//   windUniforms.strength  0 calm .. 1 a breezy Föhn day .. 2 gusty; scales sway and gusts, not the drift
//
// windDrift(scale) is how far the air has moved since the page started, in metres times scale, as a vec2: add it to a
// noise coordinate (in metres times the same scale) and the pattern travels with the wind. gustAt(p) is the gust field
// on the ground at p (world x, z in metres): about -0.5 .. 0.6, travelling with the wind, as the grass uses it.
import * as THREE from 'three/webgpu';
import { uniform, vec2, time, sin, dot } from 'three/tsl';
import { tnoise } from './noise.js';

export const windUniforms = {
  dir: uniform(new THREE.Vector2(0.8, 0.6)),     // towards east-south-east: the air comes over the campus from the west
  speed: uniform(4.5),
  strength: uniform(1.0),
  cloudSpeed: uniform(9),                          // m/s at cloud height
};

/** The distance the air has moved (metres) times scale, as a vec2 along the wind. */
export const windDrift = (scale = 1, speed = windUniforms.speed, at = time) => windUniforms.dir.mul(at.mul(speed).mul(scale));

/** The gust field on the ground at p (world x, z): slow gusts travelling with the wind plus a quick ripple. */
export const gustAt = (p, at = time) => tnoise(p.mul(0.05).sub(windDrift(0.05, windUniforms.speed, at)), 1).sub(0.45).mul(1.1)
  .add(sin(at.mul(2.1).sub(dot(p, windUniforms.dir).mul(0.9))).mul(0.07));

/** Set the wind from a compass bearing the wind blows towards (degrees, 0 = north), a speed and a strength. */
export function setWind({ towards, speed, strength } = {}) {
  if (towards !== undefined) { const a = towards * Math.PI / 180; windUniforms.dir.value.set(Math.sin(a), -Math.cos(a)); }
  if (speed !== undefined) windUniforms.speed.value = speed;
  if (strength !== undefined) windUniforms.strength.value = strength;
}

/** The wind on the CPU (for sounds or particles stepped in JavaScript): direction (x, z) and speed. */
export const windNow = () => ({ x: windUniforms.dir.value.x, z: windUniforms.dir.value.y, speed: windUniforms.speed.value, strength: windUniforms.strength.value });

windUniforms.dir.value.normalize();
