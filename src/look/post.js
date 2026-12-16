// post.js: the render pipeline after the scene is drawn.
//
//   pre-pass (normals, depth, velocity)  ->  GTAO at half resolution, fed into the scene's ambient light only
//   scene pass (lit colour, HDR)         ->  TRAA (also cleans up GTAO noise and foliage shimmer)
//                                        ->  bloom (high threshold: sun glints and the sky near the sun)
//                                        ->  tone mapping, then a light grade and vignette in display space
//
// Every effect can be switched off for slower machines (see quality.js).
import * as THREE from 'three/webgpu';
import {
  pass, mrt, sample, screenUV, normalView, velocity, packNormalToRGB, unpackRGBToNormal, builtinAOContext,
  renderOutput, uniform, vec3, vec4, float, mix, smoothstep, length, dot, pow, max,
} from 'three/tsl';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { traa } from 'three/addons/tsl/display/TRAANode.js';
import { smaa } from 'three/addons/tsl/display/SMAANode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { STYLE } from './style.js';
import { amberLut, sampleGrade } from './amber.js';
import { inkOutput, inkPass } from './ink.js';

export const gradeUniforms = {
  vignette: uniform(0.22),     // darkening at the corners
  saturation: uniform(1.06),
  lift: uniform(new THREE.Vector3(0.006, 0.008, 0.014)),  // a touch of blue in the blacks
  gain: uniform(new THREE.Vector3(1.0, 0.995, 0.985)),    // and warmth in the whites
};

/** Display-space grade, then the same vignette on either path. */
function grade(c, lut) {
  const g = gradeUniforms;
  let col;
  if (lut) col = sampleGrade(c.rgb, lut);
  else {
    col = c.rgb.mul(g.gain).add(g.lift.mul(vec3(1).sub(c.rgb)));
    const luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
    col = mix(vec3(luma), col, g.saturation);
  }
  const d = length(screenUV.sub(0.5).mul(vec3(1.25, 1, 0).xy));
  col = col.mul(float(1).sub(g.vignette.mul(pow(smoothstep(0.25, 0.95, d), float(1.6)))));
  return vec4(max(col, vec3(0)), c.a);
}

/**
 * @param {THREE.WebGPURenderer} renderer
 * @param {{ ao?: boolean, aa?: 'traa'|'smaa'|'none', bloom?: boolean }} q
 */
export function createPipeline(renderer, scene, camera, q = {}) {
  const { ao: useAO = true, aa = 'traa', bloom: useBloom = true } = q;
  const pipeline = new THREE.RenderPipeline(renderer);
  const nodes = {};

  const prePass = pass(scene, camera, { type: THREE.UnsignedByteType });
  prePass.name = 'pre-pass';
  prePass.transparent = false;
  // look B (STYLE.ink): one more target, the geometric normal, an id and a class per pixel for the ink edge pass (ink.js)
  prePass.setMRT(mrt({ output: packNormalToRGB(normalView), velocity, ...(STYLE.ink ? { ink: inkOutput } : {}) }));
  prePass.getTexture('velocity').type = THREE.HalfFloatType;
  const depth = prePass.getTextureNode('depth'), vel = prePass.getTextureNode('velocity');

  const scenePass = pass(scene, camera);
  scenePass.name = 'scene';
  if (useAO) {
    const normal = sample(uv => unpackRGBToNormal(prePass.getTextureNode().sample(uv)));
    const aoPass = ao(depth, normal, camera);
    aoPass.resolutionScale = 0.5;
    aoPass.radius.value = 1.2;      // metres: the scale of door recesses, kerbs, tree bases
    aoPass.distanceExponent.value = 1.4;
    aoPass.scale.value = 1.1;
    aoPass.thickness.value = 1.5;
    scenePass.contextNode = builtinAOContext(aoPass.getTextureNode().sample(screenUV).r);
    nodes.ao = aoPass;
  }

  // look B: ink lines mixed into the lit scene before TRAA, so its jitter smooths them
  let beauty = scenePass;
  if (STYLE.ink) { beauty = inkPass(scenePass.getTextureNode(), depth, prePass.getTextureNode('ink'), camera); nodes.ink = beauty.uniforms; }
  let hdr = beauty;
  if (aa === 'traa') { const t = traa(beauty, depth, vel, camera); t.useSubpixelCorrection = false; hdr = t; nodes.traa = t; }
  let lit = hdr;
  if (useBloom) { const b = bloom(hdr, 0.16, 0.55, 1.6); lit = hdr.add(b); nodes.bloom = b; }

  pipeline.outputColorTransform = false;   // tone map here, then grade in display space
  if (new URLSearchParams(globalThis.location?.search).get('lut') === 'amber') nodes.lut = amberLut();
  let out = grade(renderOutput(lit), nodes.lut);
  if (aa === 'smaa') out = smaa(out);
  pipeline.outputNode = out;
  return { pipeline, nodes, prePass, scenePass };
}
