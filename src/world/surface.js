// surface.js: what each ground cover means for the bike, the feet and the tyre tracks (and, in batch 4b.3, the sounds).
//
// One row per ground class of the baked raster (src/look/palette.js, GROUND):
//   crr     rolling resistance: how fast the bike coasts down, and the steady power the rider needs
//   pace    the share of the wanted speed the rider holds on it (what a fixed power gives on each cover)
//   steps   the footstep set: hard, soft, gravel, grass, leaves
//   tyre    the tyre noise: smooth, joints (a tick per slab), rattle (setts, rails), gravel, grass, soft
//   track   the tyre track it takes: null (paved), 'grass' (springs back in 2 minutes), 'gravel' (10 minutes)
//
// No browser or three.js in here: Node uses it too (tools/check/ride.mjs).

const row = (crr, pace, steps, tyre, track = null) => ({ crr, pace, steps, tyre, track });

export const SURFACE = {
  asphalt: row(0.006, 1, 'hard', 'smooth'),
  parking: row(0.007, 0.99, 'hard', 'smooth'),
  paving: row(0.008, 0.98, 'hard', 'joints'),
  slab: row(0.008, 0.98, 'hard', 'joints'),
  redpaver: row(0.008, 0.98, 'hard', 'joints'),
  darkpaver: row(0.008, 0.98, 'hard', 'joints'),
  greypaver: row(0.008, 0.98, 'hard', 'joints'),
  building: row(0.008, 0.98, 'hard', 'joints'),        // only reachable under canopies and on decks: rides like paving
  tartan: row(0.010, 0.97, 'soft', 'soft'),
  path: row(0.007, 0.99, 'hard', 'smooth'),            // footways with an asphalt surface (tools/bake/ground.mjs), drawn as asphalt
  sett: row(0.016, 0.88, 'hard', 'rattle'),
  darksett: row(0.016, 0.88, 'hard', 'rattle'),
  pitch: row(0.020, 0.85, 'grass', 'grass', 'grass'),
  gravel: row(0.022, 0.8, 'gravel', 'gravel', 'gravel'),
  dirt: row(0.025, 0.8, 'gravel', 'gravel', 'gravel'),
  rail: row(0.03, 0.6, 'hard', 'rattle'),
  lawn: row(0.045, 0.7, 'grass', 'grass', 'grass'),
  meadow: row(0.06, 0.62, 'grass', 'grass', 'grass'),
  wood: row(0.06, 0.6, 'leaves', 'grass', 'grass'),
  field: row(0.07, 0.55, 'grass', 'grass', 'grass'),
  scrub: row(0.08, 0.5, 'leaves', 'grass', 'grass'),
  water: row(0.08, 0.5, 'grass', 'grass'),             // never ridden (the bike stops at the bank); here for completeness
};

/** Anything not in the table (a class added later) rides like lawn. */
export const surfaceOf = cls => SURFACE[cls] ?? SURFACE.lawn;

/**
 * Tyre tracks by kind: how long they last (seconds), how strong they start (0..1), and the colour they multiply the
 * ground by at full strength (linear RGB): grass is pressed flat and shows the darker, browner stems; gravel is pushed
 * aside and shows the damper, darker layer under it.
 */
export const TRACKS = {
  grass: { life: 120, opacity: 0.7, tint: [0.45, 0.5, 0.28] },
  gravel: { life: 600, opacity: 0.5, tint: [0.62, 0.6, 0.56] },
};
