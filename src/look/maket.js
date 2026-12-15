// maket.js: look A, the "Föhn model" (?look=maket). The light and the palette change, not the image: every lit surface
// gets one lighting model instead of three's physical one, see docs/plans/6-look.md.
//
//   direct    half-Lambert (n·l / 2 + 1/2) times the sun's shadow (CSM) and the clouds' shadow, looked up in a painted
//             64 x 1 RGB ramp: cast shadows and faces turned away land in the same band and share one colour; the ramp
//             warms up and saturates at the terminator and is flat and bright on the lit side, so a large wall gets one
//             tone per orientation
//   indirect  a hemisphere ambient painted in three colours (sky above, a light sky blue from the side, warm bounce
//             from the ground below), a little brighter on the sun's side and more saturated than the surface itself;
//             times the material's ambient occlusion (textures, baked per vertex). This is where the luminous blue
//             shade comes from; the colours are the tone preset's (src/look/tones.js, &tone=sunny|clean).
//   extras    a toon glint on glossy surfaces (smooth step on the mirror direction), a sky sheen on metals, a rim of sky
//             light on objects (trees, people, furniture) where they turn away from the eye
//
// maket(material, options) switches a material to this model when the look is on (otherwise it returns the material
// unchanged); maketScene(scene) gives every lit node material that was missed the default options.
//
// URL options for comparisons (with ?look=maket): &clouds=0 (no clouds, no cloud shadows), &cshadow=0 (clouds but no
// shadows), &bao=0 (no baked occlusion), &glass=0 (today's glass), &detail=0.45 (texture contrast kept, 0 .. 1), &rim=0,
// &haze=0 (today's haze); look A leaves out GTAO (&ao=1 brings it back); the other post options work as before.
import * as THREE from 'three/webgpu';
import { LightingModel } from 'three/webgpu';
import {
  uniform, texture, vec2, vec3, float, dot, max, mix, clamp, smoothstep, pow, normalize, reflect, normalView, normalWorld,
  positionViewDirection, diffuseColor, metalness, roughness,
} from 'three/tsl';
import { STYLE } from './style.js';
import { skyUniforms } from './sky.js';
import { cloudShadow } from './clouds.js';
import { TONE } from './tones.js';

const q = new URLSearchParams(globalThis.location?.search ?? '');
const off = k => q.get(k) === '0';

/** Look A is on. */
export const MAKET = STYLE.maket;
/** Parts of look A that can be switched off one by one for comparisons. */
export const MAKET_OPT = Object.freeze({
  clouds: !off('clouds'),
  cloudShadows: !off('clouds') && !off('cshadow'),
  bakedAO: !off('bao'),
  glass: !off('glass'),
  rim: !off('rim'),
  haze: !off('haze'),
  detail: q.has('detail') ? +q.get('detail') : null,
});

const lin = (r, g, b) => new THREE.Color(r, g, b);          // linear values, as the light works in them

/** Everything there is to tune, in one place (linear colours; sim.maket in the console). */
export const maketUniforms = {
  light: uniform(1.0),                                     // the sun through the ramp
  // ambient: what a surface facing up, sideways and down receives from the sky and the ground (times its albedo)
  // (the colours come from the tone preset, src/look/tones.js)
  ambTop: uniform(lin(...TONE.ambTop)),
  ambSide: uniform(lin(...TONE.ambSide)),                  // the blue shade on walls
  ambGround: uniform(lin(...TONE.ambGround)),              // warm light bounced from the sunlit ground
  sunSide: uniform(TONE.sunSide),                          // shade on the sun's side of a building is brighter by this
  shadeSat: uniform(TONE.shadeSat),                        // saturation of the shade (above 1: shade more colourful)
  shadeTint: uniform(lin(0.78, 0.92, 1.3)),                // a hue shadows can lean to, keeping their lightness
  shadeShift: uniform(TONE.shadeShift),                    // how far they lean to it (0 none .. 1 all)
  rim: uniform(MAKET_OPT.rim ? 0.45 : 0),                  // sky light along the silhouettes of objects
  glint: uniform(0.6),                                     // the sun's glint on glossy surfaces
  sheen: uniform(0.35),                                    // the sky in metals
  detail: uniform(MAKET_OPT.detail ?? 0.45),               // texture contrast kept on top of the palette colour (L3)
  family: uniform(TONE.family),                            // how far colours are pulled to their tone family (L3)
  groundFamily: uniform(TONE.groundFamily),                // the same for the ground and grass
  aoSteps: uniform(3),                                     // baked occlusion in this many soft steps (L9)
  aoStrength: uniform(0.85),
};

// ---------------------------------------------------------------- the painted ramp

// Stops [x, [r, g, b]] in linear light, as a share of the sun. x = half-Lambert times the shadow: 0 in full shadow or
// facing away, 0.5 side-on, 1 facing the sun. The soft ramp (look A) keeps a warm, saturated terminator and a flat
// lit side; the banded one (look B, with the ink) has three clear bands: shade, half light, full light.
const RAMPS = { soft: TONE.ramp, banded: TONE.banded };
const RAMP_N = 64;

/** Paint a ramp into the 64 x 1 texture (linear interpolation between stops). */
export function paintRamp(stops, tex = rampTexture) {
  const data = tex.image.data;
  for (let i = 0; i < RAMP_N; i++) {
    const x = i / (RAMP_N - 1);
    let k = 1;
    while (k < stops.length - 1 && stops[k][0] < x) k++;
    const [x0, a] = stops[k - 1], [x1, b] = stops[k], t = Math.min(Math.max((x - x0) / Math.max(x1 - x0, 1e-6), 0), 1);
    for (let c = 0; c < 3; c++) data[i * 4 + c] = THREE.DataUtils.toHalfFloat(a[c] + (b[c] - a[c]) * t);
    data[i * 4 + 3] = THREE.DataUtils.toHalfFloat(1);
  }
  tex.needsUpdate = true;
  return tex;
}

export const rampTexture = (() => {
  const t = new THREE.DataTexture(new Uint16Array(RAMP_N * 4), RAMP_N, 1, THREE.RGBAFormat, THREE.HalfFloatType);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.generateMipmaps = false;
  t.colorSpace = THREE.NoColorSpace;
  return t;
})();
paintRamp(STYLE.ink ? RAMPS.banded : RAMPS.soft);
export { RAMPS };

// ---------------------------------------------------------------- the lighting model

/**
 * Options per material: { rim: 0..1 (objects 1, buildings and ground 0), glint: 0..1, foliage: true for leaves (no glint,
 * the back light stays in the material's emission) }.
 */
export class MaketLightingModel extends LightingModel {
  constructor(opts = {}) {
    super();
    this.opts = opts;
  }

  direct({ lightDirection, lightColor, lightNode, reflectedLight }, builder) {
    const u = maketUniforms, N = normalView;
    const shadowed = builder.object.receiveShadow && lightNode.shadowNode;
    let vis = shadowed ? float(lightNode.shadowNode.x) : float(1);
    if (MAKET_OPT.cloudShadows && builder.object.receiveShadow) vis = vis.mul(cloudShadow());
    const base = lightNode.baseColorNode ?? lightColor;          // the sun without its shadow: the ramp paints the shade
    const x = dot(N, lightDirection).mul(0.5).add(0.5).mul(vis);
    const ramp = texture(rampTexture, vec2(x, 0.5)).rgb;
    reflectedLight.directDiffuse.addAssign(ramp.mul(base).mul(diffuseColor.rgb).mul(u.light.mul(1 / Math.PI)));
    if (this.opts.foliage || this.opts.glint === 0) return;
    // a glint where the mirror direction meets the sun: a small hard-edged spot, only on smooth surfaces
    const R = reflect(positionViewDirection.negate(), N), smooth = float(1).sub(roughness).pow(2);
    const spot = smoothstep(0.985, 0.992, dot(R, lightDirection)).mul(smooth).mul(vis).mul(u.glint).mul(this.opts.glint ?? 1);
    reflectedLight.directSpecular.addAssign(base.mul(spot).mul(0.35));
  }

  indirect(builder) {
    const u = maketUniforms, { ambientOcclusion, reflectedLight } = builder.context;
    const n = normalWorld, upW = max(n.y, 0), downW = max(n.y.negate(), 0);
    const sun = skyUniforms.sunDir, sunH = normalize(vec2(sun.x, sun.z).add(1e-5));
    const nH = vec2(n.x, n.z), toSun = dot(nH, sunH);
    const amb = u.ambSide.mul(float(1).sub(upW).sub(downW)).add(u.ambTop.mul(upW)).add(u.ambGround.mul(downW))
      .mul(toSun.mul(u.sunSide).add(1)).toVar();
    // objects: sky light along the outline (strongest where the surface turns away from the eye and faces up a little)
    if ((this.opts.rim ?? 0) > 0) {
      const ndv = max(dot(normalView, positionViewDirection), 0);
      const rim = pow(float(1).sub(ndv), 3).mul(upW.mul(0.6).add(0.4)).mul(u.rim).mul(this.opts.rim);
      amb.addAssign(u.ambTop.mul(rim));
    }
    // the shade keeps the surface's lightness but leans to the Föhn blue, as a painter cools the shadow side (the lit
    // side hardly changes: there the sun through the ramp outweighs this)
    const shade0 = diffuseColor.rgb.mul(amb), luma = dot(shade0, vec3(0.2126, 0.7152, 0.0722));
    const shade = max(mix(vec3(luma), shade0, u.shadeSat), vec3(0));
    reflectedLight.indirectDiffuse.addAssign(mix(shade, u.shadeTint.mul(luma), u.shadeShift).mul(ambientOcclusion));
    // metals show the sky: brighter where they mirror the sky above, darker where they mirror the ground
    if (!this.opts.foliage) {
      const R = reflect(positionViewDirection.negate(), normalView), rY = R.y;      // view space y is close enough to up
      const sky = mix(u.ambGround, u.ambTop.mul(1.5), smoothstep(-0.3, 0.6, rY));
      reflectedLight.indirectSpecular.addAssign(sky.mul(metalness).mul(u.sheen).mul(diffuseColor.rgb).mul(ambientOcclusion));
    }
  }
}

// ---------------------------------------------------------------- switching materials

/**
 * Give a material look A's lighting (only when ?look=maket; otherwise it is returned as it is). The material keeps its
 * colour, normal, emission and occlusion; the environment map and three's physical light are no longer used.
 */
export function maket(material, opts = {}) {
  if (!MAKET || !material?.isNodeMaterial || material.lights !== true || material.userData.maket) return material;
  material.userData.maket = opts;
  material.setupLightingModel = () => new MaketLightingModel(opts);
  material.setupEnvironment = () => null;
  // programs are cached by the material's type and node graph: mark ours so it never shares one with a physical twin
  const key = material.customProgramCacheKey.bind(material), tag = `maket${JSON.stringify(opts)}`;
  material.customProgramCacheKey = () => key() + tag;
  material.needsUpdate = true;
  return material;
}

/** Every lit node material in the scene that has not been switched yet gets the default options. */
export function maketScene(root, opts = {}) {
  if (!MAKET) return 0;
  let n = 0;
  root.traverse(o => {
    for (const m of [o.material].flat()) if (m && !m.userData?.maket && m.isNodeMaterial && m.lights === true) { maket(m, opts); n++; }
  });
  return n;
}

/** Soft steps: x (0..1) rounded to `steps` levels with smooth risers, for the baked occlusion. */
export const softSteps = (x, steps = maketUniforms.aoSteps) => {
  const k = x.mul(steps), f = k.fract();
  return k.floor().add(smoothstep(0.3, 0.7, f)).div(steps);
};

/** The occlusion a surface gets from its baked value (1 open .. 0 closed in), stepped and scaled. */
export const bakedOcclusion = ao => mix(float(1), clamp(softSteps(ao), 0, 1), maketUniforms.aoStrength);
