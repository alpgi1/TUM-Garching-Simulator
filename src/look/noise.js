// noise.js: smooth noise from a small tiling texture instead of evaluating Perlin noise in the shader.
//
// The ground and facade shaders used about a dozen mx_noise_float calls per pixel (each a 3D gradient noise of some
// fifty instructions), several of them computed more than once. One bilinear fetch from a 256² texture is far cheaper,
// and its mipmaps fade the noise to its mean in the distance instead of letting it shimmer.
//
// The texture holds four independent channels of 2D gradient noise, 32 lattice cells across, so it tiles. tnoise(q)
// takes coordinates in lattice cells, like mx_noise_float, and returns values in 0..1 centred on 0.5.
import * as THREE from 'three/webgpu';
import { texture, vec2 } from 'three/tsl';

const SIZE = 256, CELLS = 32, STEP = SIZE / CELLS;

function gradientNoise(seed) {
  // random unit gradients on a CELLS x CELLS lattice that wraps around
  let s = seed * 2654435761 >>> 0;
  const rand = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const gx = new Float32Array(CELLS * CELLS), gy = new Float32Array(CELLS * CELLS);
  for (let i = 0; i < CELLS * CELLS; i++) { const a = rand() * Math.PI * 2; gx[i] = Math.cos(a); gy[i] = Math.sin(a); }
  const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
  const out = new Float32Array(SIZE * SIZE);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const px = (x + 0.5) / STEP, py = (y + 0.5) / STEP, ix = Math.floor(px), iy = Math.floor(py), fx = px - ix, fy = py - iy;
    const dot = (cx, cy, dx, dy) => { const k = (cy % CELLS) * CELLS + (cx % CELLS); return gx[k] * dx + gy[k] * dy; };
    const a = dot(ix, iy, fx, fy), b = dot(ix + 1, iy, fx - 1, fy), c = dot(ix, iy + 1, fx, fy - 1), d = dot(ix + 1, iy + 1, fx - 1, fy - 1);
    const u = fade(fx), v = fade(fy);
    out[y * SIZE + x] = (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
  }
  return out;
}

function makeTexture() {
  const data = new Uint8Array(SIZE * SIZE * 4);
  for (let ch = 0; ch < 4; ch++) {
    const n = gradientNoise(ch * 7919 + 13);
    // gradient noise peaks near ±0.7; scale it to fill 0..1 around 0.5, as mx_noise_float * 0.5 + 0.5 does
    for (let i = 0; i < n.length; i++) data[i * 4 + ch] = Math.max(0, Math.min(255, Math.round((n[i] * 0.72 + 0.5) * 255)));
  }
  const tex = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export const noiseTexture = makeTexture();

/** Four channels of noise at q (in lattice cells, like mx_noise_float); seed shifts the pattern. */
export const tnoise4 = (q, seed = 0) => texture(noiseTexture, q.add(vec2(seed * 7.31, seed * 3.17)).div(CELLS));

/** One channel of noise at q in 0..1; seed picks the channel and shifts the pattern. */
export const tnoise = (q, seed = 0) => tnoise4(q, seed)[['x', 'y', 'z', 'w'][Math.abs(seed) % 4]];
