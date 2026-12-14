// sky.js: batch 1 sky dome, a zenith-to-horizon gradient with a soft sun glow. Batch 2 adds the Alps and haze.
import * as THREE from 'three';
import { lookUniforms } from './materials.js';

export function skyDome(sunDir) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...lookUniforms, uSun: { value: sunDir } },
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        gl_Position = p.xyww; // on the far plane
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uSkyZenith, uSkyHorizon, uSun;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.);
        vec3 col = mix(uSkyHorizon, uSkyZenith, pow(h, .55));
        float s = max(dot(d, normalize(uSun)), 0.);
        col += vec3(1., .93, .8) * (smoothstep(.99985, .99995, s) * 4. + pow(s, 40.) * .12 + pow(s, 6.) * .06);
        col = mix(col, uSkyHorizon * .92, smoothstep(.0, -.08, d.y)); // below the horizon: haze
        gl_FragColor = vec4(col, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1000, 48, 24), mat);
  mesh.name = 'sky';
  mesh.renderOrder = -1;
  mesh.frustumCulled = false;
  return mesh; // the frame loop keeps it centred on the camera
}
