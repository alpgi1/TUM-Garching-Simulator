// sky.js: the "Föhn day" sky, its light and the haze, all from one analytic model so they always agree.
//
// Radiance is in the same linear units as the lights: the sun's directional light makes a white wall facing it
// about 1.0, and the sky dome averages about 0.2-0.3, so on a horizontal surface the sky gives roughly a fifth of
// the sun's light, as on a very clear day. The same sky function colours the dome, lights the scene through a PMREM
// environment map and tints the aerial perspective, so distant buildings and the Alps fade into exactly the horizon
// colour behind them.
import { night } from './evening.js';
import * as THREE from 'three/webgpu';
import { inkTag, INK } from './ink.js';
import {
  Fn, uniform, vec3, float, max, pow, exp, mix, smoothstep, dot, normalize, clamp, positionWorld, cameraPosition,
  length, fog,
} from 'three/tsl';
import { STYLE } from './style.js';
import { paintedSkyColor, paintedFog, skyClouds } from './clouds.js';

// look A (?look=maket): the painted sky with clouds and the painted haze (src/look/clouds.js); &clouds=0, &haze=0 for
// comparisons
const q = new URLSearchParams(globalThis.location?.search ?? '');
const PAINTED = STYLE.maket, CLOUDS = q.get('clouds') !== '0', PAINTED_HAZE = q.get('haze') !== '0';

export const skyUniforms = {
  sunDir: uniform(new THREE.Vector3(0, 1, 0)),
  sunColor: uniform(new THREE.Color(1, 0.95, 0.88)),       // linear; the atmosphere's transmittance, set by update()
  zenith: uniform(new THREE.Color(0.085, 0.2, 0.45)),
  horizon: uniform(new THREE.Color(0.44, 0.54, 0.66)),
  haze: uniform(new THREE.Color(0.5, 0.54, 0.58)),          // the thin bright band right at the horizon
  groundHaze: uniform(new THREE.Color(0.2, 0.22, 0.24)),    // below the horizon
  sunDisc: uniform(60),                                      // disc radiance multiplier (it blooms)
  extinction: uniform(1 / 18000),                            // per metre at ground level; Föhn air
  hazeHeight: uniform(1600),                                 // metres; scale height of the haze layer
};

/** Sky radiance seen along a unit direction (linear HDR). withSun: 1 to draw the sun disc. */
export const skyRadiance = Fn(([dir, withSun]) => {
  const u = skyUniforms;
  const s = normalize(u.sunDir);
  const up = max(dir.y, 0);
  const sunUp = clamp(s.y, -0.2, 1);
  const g = pow(float(1).sub(up), 3.2);
  const cosS = dot(dir, s);
  const side = dot(normalize(dir.xz.add(1e-5)), normalize(s.xz.add(1e-5))).mul(0.5).add(0.5);
  // deep blue overhead, paler towards the horizon, a little brighter on the sun's side
  const col = mix(u.zenith, u.horizon, g).toVar();
  col.assign(mix(col, u.haze, pow(float(1).sub(up), 18).mul(0.85)));
  col.mulAssign(mix(0.82, 1.18, side.mul(g)));
  // Mie aureole around the sun, tight on a clear day
  const c = max(cosS, 0);
  col.addAssign(u.sunColor.mul(pow(c, 10).mul(0.35).add(pow(c, 120).mul(1.4))).mul(0.32));
  // dim and warm the sky as the sun goes down
  const day = smoothstep(-0.12, 0.25, sunUp);
  col.mulAssign(mix(0.05, 1, day));
  const dusk = smoothstep(0.35, 0.0, sunUp).mul(day).mul(pow(float(1).sub(up), 6)).mul(side);
  col.assign(mix(col, col.mul(vec3(1.9, 1.15, 0.65)), dusk.mul(0.8)));
  // below the horizon: haze over the plain
  col.assign(mix(col, u.groundHaze.mul(mix(0.05, 1, day)), smoothstep(0.0, -0.06, dir.y)));
  // the sun itself
  col.addAssign(u.sunColor.mul(u.sunDisc).mul(smoothstep(0.999962, 0.999985, cosS)).mul(withSun));
  return col;
});

/** Fraction of haze between the eye and a point dist metres away whose mean height is avgHeight above sea level. */
export const hazeFactor = Fn(([dist, avgHeight]) => {
  const u = skyUniforms;
  const density = exp(max(avgHeight, 0).negate().div(u.hazeHeight));
  return float(1).sub(exp(dist.mul(u.extinction).mul(density).negate()));
});

/** For the dome as seen; with forLight, the sky as a light: its blue is halfway to white, as the eye (or a camera's
 *  white balance) sees things in the shade, and the sunlit ground below gives back warm light. */
function skyMaterial(forLight) {
  const mat = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false });
  inkTag(mat, INK.none);          // look B: the sky draws no ink (src/look/ink.js)
  const dir = normalize(positionWorld.sub(cameraPosition)), sky = skyRadiance(dir, float(forLight ? 0 : 1));
  const grey = dot(sky, vec3(0.25, 0.6, 0.15)), up = clamp(skyUniforms.sunDir.y.mul(2), 0, 1);
  mat.colorNode = forLight ? mix(sky, vec3(grey), 0.5).mul(1.3).add(vec3(0.1, 0.095, 0.085).mul(smoothstep(0.02, -0.06, dir.y)).mul(up)) : sky;
  if(STYLE.autumn && !forLight && CLOUDS){
    const cloud=skyClouds(dir);
    mat.colorNode=mix(sky,cloud.rgb.mul(vec3(1.05,.99,.93)).mul(1 - night * .965),cloud.a.mul(.78));
  }
  mat.fog = false;
  return mat;
}

/** Sun colour after passing through the air (airmass model, tuned for very clear air). */
export function sunTransmittance(altitudeRad, target = new THREE.Color()) {
  const alt = Math.max(altitudeRad, 0.001);
  const deg = alt * 180 / Math.PI;
  const airmass = 1 / (Math.sin(alt) + 0.50572 * Math.pow(deg + 6.07995, -1.6364));
  return target.setRGB(...[0.018, 0.04, 0.095].map(b => Math.exp(-b * airmass)));
}

/**
 * The visible sky dome, an environment map lit by the same sky, and the haze as the scene's fog node.
 * Call update(sunDir) when the sun moves: it re-renders the environment map.
 */
export function createSky(renderer, scene, originHeight = 470) {
  const domeMat = skyMaterial(false);
  if (PAINTED) domeMat.colorNode = paintedSkyColor(CLOUDS);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(8000, 48, 24), domeMat);
  dome.name = 'sky';
  dome.frustumCulled = false;
  dome.renderOrder = -1;

  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), skyMaterial(true)));
  const pmrem = new THREE.PMREMGenerator(renderer);
  let envTarget = null;

  // aerial perspective: fade towards the sky's own colour just above the horizon in the view direction
  const toP = positionWorld.sub(cameraPosition);
  const viewDir = normalize(toP);
  const flat = normalize(vec3(viewDir.x, max(viewDir.y, 0.015), viewDir.z));
  const meanHeight = positionWorld.y.add(cameraPosition.y).mul(0.5).add(originHeight);
  scene.fogNode = PAINTED && PAINTED_HAZE ? paintedFog(originHeight) : fog(skyRadiance(flat, float(0)).mul(0.92), hazeFactor(length(toP), meanHeight));

  function update(sunDir) {
    skyUniforms.sunDir.value.copy(sunDir).normalize();
    sunTransmittance(Math.asin(THREE.MathUtils.clamp(sunDir.y, -1, 1)), skyUniforms.sunColor.value);
    if (envTarget) envTarget.dispose();
    envTarget = pmrem.fromScene(envScene, 0, 0.1, 100);
    scene.environment = envTarget.texture;
  }

  return { dome, update, uniforms: skyUniforms };
}
