// shadowcast.js: what the sun's cascaded shadow maps draw, and when.
//
// Every cascade renders the scene again from the sun, so an object is drawn once per cascade, every frame. Three
// changes keep the picture the same and cut that work:
//
// 1. Far cascades draw only buildings. A far cascade covers hundreds of metres per texture, a texel is metres wide, and
//    a hedge, a tree crown or a bike rack is smaller than one. A shadow camera whose mask holds layer 0 alone takes the
//    main camera's mask (three's ShadowNode), so the near cascades keep drawing whatever the player's view draws,
//    including the platform and lecture views that use layers 1 and up. The far cascades select layer FAR instead,
//    which only buildings carry besides layer 0.
// 2. A far cascade is drawn again only when its map would come out different. Its caster set is static and its frustum
//    is fixed (fitShadows), so the map depends on one thing: where the light camera sits across the light's direction,
//    which CSM snaps to the texel grid. Measured over five seconds of play on the high profile, the two far cascades are
//    drawn again every 3 frames while walking, every 10 and every 25 frames while running, and not at all while
//    standing.
// 3. A shadow map needs no colour attachment: the PCF filter reads the depth texture alone, and three allocates a
//    colour texture of the same size per cascade that nothing samples.
import { DepthTexture, LessEqualCompare, GreaterEqualCompare, PCFShadowMap, Vector3 } from 'three/webgpu';

export const FAR = 30;
const FAR_MASK = 1 << FAR;

/** Draw these objects (not their children) in the far cascades too. */
export function castsFar(objects) {
  for (const o of objects) o.layers.enable(FAR);
}

/**
 * Applies the three changes to a CSM as soon as three creates its cascade lights, before any render target exists.
 * @param {object} csm      the CSMShadowNode
 * @param {number} farFrom  index of the first cascade that draws only the large casters
 * @returns {{ invalidate(): void }}  call invalidate() when anything a far cascade draws has changed (a tile streamed
 *                                    in, the cascades were refitted)
 */
export function shapeCascades(csm, farFrom) {
  const init = csm._init.bind(csm);
  const control = { invalidate() { for (const { shadow } of csm.lights) shadow.needsUpdate = true; } };
  csm._init = builder => {
    init(builder);
    csm.lights.forEach((light, i) => {
      const { shadow } = light, node = csm._shadowNodes[i];
      const colourTarget = node.setupRenderTarget.bind(node);
      node.setupRenderTarget = (target, b) => {
        if (b.renderer.shadowMap.type !== PCFShadowMap) return colourTarget(target, b);       // VSM samples the colour texture
        const depthTexture = new DepthTexture(target.mapSize.width, target.mapSize.height);
        depthTexture.name = 'ShadowDepthTexture';
        depthTexture.compareFunction = b.renderer.reversedDepthBuffer ? GreaterEqualCompare : LessEqualCompare;
        const shadowMap = b.createRenderTarget(target.mapSize.width, target.mapSize.height, { count: 0 });
        shadowMap.depthTexture = depthTexture;
        return { shadowMap, depthTexture };
      };
      if (i < farFrom) return;
      shadow.camera.layers.mask = FAR_MASK;
      shadow.autoUpdate = false;
      const sun = new Vector3(), across = new Vector3(), drawn = new Vector3();
      let along = 0, first = true;
      const before = node.updateBefore.bind(node);
      node.updateBefore = frame => {
        sun.subVectors(csm.light.target.position, csm.light.position).normalize();
        const p = light.position, s = p.dot(sun);
        across.copy(p).addScaledVector(sun, -s);
        // The step is a texel or more. The distance along the light only moves the camera back and forth in front
        // of the 400 m margin the cascade keeps above its slice.
        if (first || across.distanceToSquared(drawn) > 1e-6 || Math.abs(s - along) > 150) {
          shadow.needsUpdate = true;
          drawn.copy(across);
          along = s;
          first = false;
        }
        before(frame);
      };
    });
  };
  return control;
}
