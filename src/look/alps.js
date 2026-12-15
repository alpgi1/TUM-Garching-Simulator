// alps.js: the skyline (the Alps on a Föhn day) as two rings around the camera, built from the baked profile
// (tools/bake/alps.mjs). Each ring is a strip with one column per compass direction: its top at the real elevation
// angle of the skyline, its bottom just below the horizon. The rings follow the camera like the sky does, so they
// always sit at the horizon; their colour is worked out from the real distance (60-150 km), not the ring's own.
//
// Shading: snow above a ragged snow line, rock below, slopes facing the sun brighter than those facing away, then the
// haze of the real distance towards the horizon sky.
import * as THREE from 'three/webgpu';
import { inkTag, INK } from './ink.js';
import { attribute, uniform, float, vec3, mix, smoothstep, clamp, normalize, positionWorld, cameraPosition, max, dot } from 'three/tsl';
import { skyRadiance, hazeFactor, skyUniforms } from './sky.js';
import { MAKET } from './maket.js';
import { paintedSky } from './clouds.js';

export const alpsUniforms = {
  exaggeration: uniform(1.8),   // the skyline subtends about 1°; more reads like the view on a Föhn day
  clarity: uniform(0.55),       // Föhn air: haze over the mountains relative to the usual
  snowLine: uniform(2250),      // metres, mid October
};

const RADII = [7400, 7600];     // near hills, main chain (inside the sky dome, beyond the outer fields)

function ring(profile, layer, radius) {
  const n = profile.meta.n, A = profile.arrays;
  const angle = A[`angle${layer}`], dist = A[`dist${layer}`], alt = A[`alt${layer}`];
  const ex = alpsUniforms.exaggeration.value;
  const pos = new Float32Array((n + 1) * 2 * 3), aT = new Float32Array((n + 1) * 2), aAlt = new Float32Array((n + 1) * 2);
  const aDist = new Float32Array((n + 1) * 2), aSlope = new Float32Array((n + 1) * 2), aRise = new Float32Array((n + 1) * 2);
  const idx = [];
  for (let i = 0; i <= n; i++) {
    const k = i % n, az = k / n * Math.PI * 2;
    const sx = Math.sin(az), sz = -Math.cos(az);
    const top = radius * Math.tan(Math.max(angle[k], 0) * ex), bottom = -radius * Math.tan(0.6 * Math.PI / 180);
    pos.set([sx * radius, bottom, sz * radius, sx * radius, top, sz * radius], i * 6);
    // slope across the view: positive where the ridge rises to the east (that side faces west)
    // (smoothed over a few columns so the shading follows ridges, not the noise of single samples)
    const W = 6, d = (angle[(k + W) % n] - angle[(k - W + n) % n]) / (2 * W);
    const slope = d * n / (2 * Math.PI) * dist[k] * 1000 / Math.max(alt[k] - 500, 200);
    for (let j = 0; j < 2; j++) {
      aT[i * 2 + j] = j; aAlt[i * 2 + j] = alt[k]; aDist[i * 2 + j] = dist[k]; aSlope[i * 2 + j] = slope; aRise[i * 2 + j] = angle[k];
    }
    if (i < n) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aT', new THREE.BufferAttribute(aT, 1));
  g.setAttribute('aAlt', new THREE.BufferAttribute(aAlt, 1));
  g.setAttribute('aDist', new THREE.BufferAttribute(aDist, 1));
  g.setAttribute('aSlope', new THREE.BufferAttribute(aSlope, 1));
  g.setAttribute('aRise', new THREE.BufferAttribute(aRise, 1));
  g.setIndex(idx);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), radius * 1.01);
  return g;
}

function material(originHeight) {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false });
  inkTag(m, INK.none);            // look B: the mountains draw no ink (src/look/ink.js)
  const t = attribute('aT', 'float'), ridge = attribute('aAlt', 'float'), distKm = attribute('aDist', 'float'), slope = attribute('aSlope', 'float');
  const rise = attribute('aRise', 'float');
  // altitude down the column: from the valley floors up to the ridge
  const alt = mix(float(650), ridge, t.pow(0.8));
  const snow = smoothstep(alpsUniforms.snowLine.sub(120), alpsUniforms.snowLine.add(160), alt);
  const rock = vec3(0.16, 0.17, 0.19), forest = vec3(0.07, 0.09, 0.08), snowCol = vec3(0.86, 0.88, 0.92);
  const ground = mix(forest, rock, smoothstep(1300, 1900, alt));
  // light: the sun's side of each ridge (from the slope of the skyline) is brighter
  const sun = normalize(skyUniforms.sunDir);
  const V = normalize(positionWorld.sub(cameraPosition));
  const east = normalize(vec3(V.z.negate(), 0, V.x));        // the viewer's right, on the ground
  const facing = clamp(slope.negate().mul(dot(east, vec3(sun.x, 0, sun.z))).mul(1.6), -1, 1);
  const lit = mix(float(0.42), float(1.0), facing.mul(0.5).add(0.5)).mul(max(sun.y, 0.05).mul(1.4).add(0.35));
  const albedo = mix(ground, snowCol, snow);
  const radiance = albedo.mul(skyUniforms.sunColor).mul(lit).mul(0.9).add(albedo.mul(vec3(0.05, 0.07, 0.11)));
  // haze of the real distance, through air thinning with height
  const meanH = alt.add(originHeight).mul(0.5);
  // low skyline (distant hills, flat land past the fields) melts into the horizon haze; so does everything below the
  // horizon line, which stands in for the land between the outer fields and the mountains
  const low = float(1).sub(smoothstep(0.0015, 0.006, rise));
  const below = smoothstep(0.0, -0.004, V.y);
  const h = max(max(hazeFactor(distKm.mul(1000).mul(alpsUniforms.clarity), meanH), low), below.mul(0.85));
  const horizon = skyRadiance(normalize(vec3(V.x, 0.002, V.z)), float(0));
  m.colorNode = mix(radiance, horizon, h);
  if (MAKET) {
    // look A: flat painted layers. Two tones per ridge (the sun's side and the shade), cool blue rock, lit snow, and
    // less haze than the real distance gives (the Föhn's clear air brings the chain close), into the painted horizon
    const rockA = mix(vec3(0.07, 0.1, 0.13), vec3(0.15, 0.19, 0.27), smoothstep(1300, 1900, alt));
    const side = smoothstep(-0.1, 0.1, facing);
    const shadeA = mix(rockA, vec3(0.5, 0.58, 0.72), snow), litA = mix(rockA.mul(1.7), vec3(1.05, 1.03, 1.0), snow);
    const paint = mix(shadeA, litA, side).mul(skyUniforms.sunColor.mul(0.35).add(0.65));
    const hA = max(max(hazeFactor(distKm.mul(1000).mul(alpsUniforms.clarity.mul(0.55)), meanH), low), below.mul(0.85));
    m.colorNode = mix(paint, paintedSky(normalize(vec3(V.x, 0.01, V.z))), hA.mul(0.85));
  }
  return m;
}

/** @param {object} profile   the alps pack ({ meta, arrays }) */
export function createAlps(profile, originHeight = 470) {
  const group = new THREE.Group();
  group.name = 'alps';
  const mat = material(originHeight);
  RADII.forEach((r, layer) => {
    const mesh = new THREE.Mesh(ring(profile, layer, r), mat);
    mesh.name = `alps-${layer ? 'chain' : 'hills'}`;
    mesh.renderOrder = -1;
    mesh.frustumCulled = false;
    group.add(mesh);
  });
  return group;
}
