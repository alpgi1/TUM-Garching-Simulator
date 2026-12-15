// covers.js: what each ground class sounds like under a foot and under a tyre (docs/plans/4b.md 2.1), keyed by the class
// names of tools/bake/ground.mjs. Kept here for the sounds; when the bike's table (src/world/surface.js) lands, the two
// can be joined into one.
//
//   step   the footstep set: hard, grass, gravel, soft (tartan), metal
//   tyre   how a tyre rolls on it: smooth, joints (a tick per slab joint, every `joint` metres), rattle (setts: a stone
//          every `joint` metres), fine (fine gravel: no class uses it now), gravel, grass, soft
//
// A foot on something built above the ground (a bridge deck, a model's floor or steps) is BUILT, whatever the raster says.

export const COVERS = {
  asphalt: { step: 'hard', tyre: 'smooth' },
  parking: { step: 'hard', tyre: 'smooth' },
  paving: { step: 'hard', tyre: 'joints', joint: 0.6 },
  slab: { step: 'hard', tyre: 'joints', joint: 1.0 },
  redpaver: { step: 'hard', tyre: 'joints', joint: 0.24 },
  darkpaver: { step: 'hard', tyre: 'joints', joint: 0.24 },
  greypaver: { step: 'hard', tyre: 'joints', joint: 0.2 },
  sett: { step: 'hard', tyre: 'rattle', joint: 0.12 },
  darksett: { step: 'hard', tyre: 'rattle', joint: 0.12 },
  tartan: { step: 'soft', tyre: 'soft' },
  path: { step: 'hard', tyre: 'smooth' },               // asphalt footways (tools/bake/ground.mjs surfaceOf), not gravel
  gravel: { step: 'gravel', tyre: 'gravel' },
  dirt: { step: 'gravel', tyre: 'gravel' },
  pitch: { step: 'grass', tyre: 'grass' },
  lawn: { step: 'grass', tyre: 'grass' },
  meadow: { step: 'grass', tyre: 'grass' },
  field: { step: 'grass', tyre: 'grass' },
  scrub: { step: 'grass', tyre: 'grass' },
  wood: { step: 'grass', tyre: 'grass' },               // the woodland floor: no leaf set yet, see docs/plans/4b-sounds.md
  rail: { step: 'metal', tyre: 'rattle', joint: 0.6 },
  water: { step: 'hard', tyre: 'smooth' },              // only reachable on a bridge, which counts as built
  building: { step: 'hard', tyre: 'joints', joint: 0.6 },  // under a canopy or in a passage
};

export const BUILT = { step: 'hard', tyre: 'joints', joint: 0.6 };
export const NONE = { step: 'hard', tyre: 'smooth' };

/** The cover entry of a class name; 'built' and unknown names fall back. */
export const cover = name => (name === 'built' ? BUILT : COVERS[name] ?? NONE);
