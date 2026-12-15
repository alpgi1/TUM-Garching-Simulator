// ground-detail.mjs: the rules for the small things on the ground (batch 6): manhole covers, drains, cracks, patches,
// gum, oil, tyre marks, October leaves and worn grass. Every number that says how often or how much is here, so that
// photos of the real campus can correct a spacing or a density without touching code. tools/bake/detail.mjs reads
// this file; the `runtime` part is copied into the pack for the browser (leaf cards and the ground shader).
//
// Rings (docs/BACKLOG.md, section 4): A is 0-15 m from the walking line U6 exit A -> MW entrance -> MI entrance and is
// checked by hand; B is 15-60 m, placed by these rules; C is the rest of the campus, placed by the same rules at a
// lower density. `ring.density` scales the scattered kinds (cracks, gum, oil, patches); covers and drains are utilities
// and keep their spacing everywhere.
//
// All coordinates are world metres [x, z] (+x east, +z south). Sizes are metres. Spacings are [min, max] and every
// random choice comes from a seeded generator, so a bake gives the same campus every time.

/** The showcase walk, from the stairs of U6 exit A over Boltzmannstraße to the MW entrance, then south along the
 *  boulevard's west footway, west along the tree-lined path and across the paved square to the MI's north entrance. */
export const LINE = [
  [258.5, -261], [247, -265.5], [240, -267.8], [229, -270.5], [215, -274.8], [205, -276],
  [216, -268], [227.6, -258], [225.3, -241], [222.7, -217.5], [220, -202], [216.4, -178], [213.1, -155], [210, -135],
  [207.4, -117.5], [201.8, -90], [195.9, -62.7], [189, -53.5], [170, -51.5], [151, -49.5],
  [136, -26], [118, 6], [97, 38], [76, 57], [62, 66],
];

export const RING = { a: 15, b: 60, density: { a: 1, b: 0.75, c: 0.45 } };

/**
 * Decal kinds. `tiles` name atlas tiles (tools/decals.mjs) with a weight each; `size` is [length, width] in metres
 * (length along the decal's own u axis), `scale` a random factor range, `alpha` an opacity range; `far` kinds stay in
 * view far away (runtime.fade.large), the rest fade out sooner (fade.small).
 * Where they go is decided by the placement rules below.
 */
export const KINDS = {
  // round covers: concrete-filled D400 (the common German road cover), ribbed and vented cast iron
  manhole: { tiles: { coverFilled: 6, coverRibbed: 2, coverVented: 2 }, size: [0.8, 0.8], scale: [0.95, 1.05], alpha: [1, 1], far: true },
  // footway covers: telecom double covers, square utility covers
  telecom: { tiles: { coverTelecom: 1 }, size: [1.2, 0.6], scale: [1, 1], alpha: [1, 1], far: true },
  square: { tiles: { coverSquare: 1 }, size: [0.7, 0.7], scale: [0.9, 1.1], alpha: [1, 1], far: true },
  // small round caps over water and gas valves (Schieberkappe, Hydrantenkappe), set in footways
  cap: { tiles: { coverRibbed: 1, coverVented: 1 }, size: [0.24, 0.24], scale: [0.85, 1.15], alpha: [1, 1] },
  // gully grates in the gutter, long side along the kerb
  gully: { tiles: { gully: 1 }, size: [0.62, 0.42], scale: [1, 1], alpha: [1, 1], far: true },
  // slot drains across entrances and along squares (the grate repeats along its length)
  slot: { tiles: { slot: 1 }, size: [0.5, 0.16], scale: [1, 1], alpha: [1, 1], far: true },
  // a square of newer asphalt round a road cover, and trench repairs
  patch: { tiles: { patchSquare: 2, patchLong: 1 }, size: [1.7, 1.7], scale: [0.85, 1.2], alpha: [0.55, 0.8], far: true },
  trench: { tiles: { patchLong: 1 }, size: [4, 0.9], scale: [0.9, 1.3], alpha: [0.5, 0.75], far: true },
  // cracks: open hairline cracks, and black sealed ones (bitumen crack sealing, common on German roads)
  crack: { tiles: { crackLong: 3, crackBranch: 2, crackNet: 1 }, size: [2.2, 0.6], scale: [0.7, 1.4], alpha: [0.45, 0.85] },
  sealed: { tiles: { sealed: 1 }, size: [2, 0.12], scale: [1, 1], alpha: [0.75, 0.95] },
  slabCrack: { tiles: { crackBranch: 1, crackLong: 1 }, size: [0.9, 0.35], scale: [0.7, 1.1], alpha: [0.35, 0.6] },
  gum: { tiles: { gum: 1 }, size: [1.3, 1.3], scale: [0.7, 1.3], alpha: [0.55, 0.95] },
  oil: { tiles: { oil: 3, oilSmall: 2 }, size: [0.9, 0.9], scale: [0.6, 1.4], alpha: [0.35, 0.7] },
  tyre: { tiles: { tyre: 1 }, size: [3.2, 0.7], scale: [0.8, 1.3], alpha: [0.18, 0.35] },
};

/** Ground classes (tools/bake/ground.mjs) by what lies on them. */
export const SURFACES = {
  road: ['asphalt'],
  parking: ['parking'],
  footway: ['path', 'paving', 'slab', 'greypaver', 'redpaver', 'darkpaver', 'plate'],
  laid: ['sett', 'darksett', 'slab', 'greypaver', 'redpaver', 'darkpaver', 'paving'],
  hard: ['asphalt', 'parking', 'path', 'paving', 'slab', 'greypaver', 'redpaver', 'darkpaver', 'sett', 'darksett'],
  green: ['lawn', 'meadow', 'pitch'],
};

/** Placement rules. */
export const RULES = {
  seed: 20261015,
  // nothing within this distance of a building wall, a cover edge or another decal of the same kind
  clearWall: 0.6,
  manhole: {
    road: { every: [40, 60], laneOffset: [-1.6, 1.6], patchChance: 0.35 },     // on vehicle roads, near the centreline
    footway: { every: [55, 85], kinds: { telecom: 2, square: 1, manhole: 1 } },  // on footways and squares
    caps: { every: [22, 40] },                                                 // valve caps along footways
    keepFromEnds: 6,                                                           // metres from a road's ends and junctions
  },
  gully: { every: [20, 30], lowPoint: { window: 9, depth: 0.025 }, fromKerb: 0.24, minGap: 7 },
  slot: { entranceChance: 0.45, before: 1.1, extra: 0.8 },                     // across LoD2 entrances on paved ground
  crack: {
    road: { perM2: 1 / 140, edgeShare: 0.45, sealedPerM: 1 / 55 },           // edge cracks run along the road edge
    footway: { perM2: 1 / 420 },
    laid: { perM2: 1 / 650 },                                                  // a broken slab here and there
    trenchPerM: 1 / 160,
  },
  gum: {
    hotspots: { u6: [9, 14], entrance: [3, 6], mainEntrance: [5, 9], bench: [1, 2], bin: [1, 2], bus: [4, 7] },  // sheets per spot
    radius: { u6: 9, entrance: 5, mainEntrance: 7, bench: 2.2, bin: 1.8, bus: 6 },
    perM2: 1 / 900,                                                            // a few anywhere on paving
  },
  oil: { perM2: 1 / 45, edgeClear: 0.8 },                                      // in parking areas
  tyre: { perM2: 1 / 400 },                                                    // faint marks in parking aisles
};

/** Places drawn by hand in ring A (from the aerial photo, DOP20 2025, and the laser points). */
// Entries: { kind, tile, at: [x, z], angle, size?: [L, W], alpha?, on?: SURFACES key (checked; default by kind) }.
// The 20 cm photo shows covers as two or three pixels, too few to tell them from stains: the one candidate seen (a
// dark square at [236.6, -277.6]) lies on the lawn strip west of Boltzmannstraße, not on the road, and was dropped.
// Owner photos of the walk would put the real covers here.
export const PLACED = [];

/** No scattered decals (cracks, gum, oil, tyre marks) inside these circles [x, z, r]; covers and drains still go in. */
export const CALM = [];

/**
 * Worn grass: lines people walk across lawns (desire lines), as polylines with a width and a strength (0..1). The 20 cm
 * summer photo shows no clear ones near the walk; this one is a likely short cut, to be confirmed or moved with photos
 * (the bake warns when a line runs mostly over paving). Lawn edges along paths and patches under benches and bicycle
 * stands are worn by rule.
 */
export const DESIRE = [
  // the short cut from the tree-lined path to the MI square's north-east corner
  { pts: [[160.5, -50.5], [153, -44], [148.5, -38]], w: 1.2, strength: 0.6 },
];

export const WEAR = {
  bench: { r: 1.5, strength: 0.7 },      // in front of benches standing on lawn
  bike: { r: 1.1, strength: 0.55 },      // round bicycle stands on lawn
  res: 1,                                // metres per cell of the wear mask
};

/**
 * October leaves (15 October: about a fifth of the broadleaf crowns' leaves are down). Each broadleaf tree drops leaves
 * on a disc a little wider than its crown, pushed downwind; a share of what lands on hard ground is blown further
 * until a wall, a hedge, a kerb or the grass stops it.
 */
export const LEAVES = {
  res: 1,                                // metres per cell of the leaf mask
  crown: 0.31,                           // crown radius as a share of the tree's height (src/world/trees.js uses 0.62 / 2)
  minR: 1.6, maxR: 8,
  fallen: 0.32,                          // how much a typical crown has dropped by mid October (scales the whole mask)
  wind: [0.94, 0.34],                    // the prevailing wind blows towards here: east, a little south (from the WSW)
  push: 0.45,                            // the drop disc's centre moves this many crown radii downwind
  spread: 1.35,                          // and reaches this many crown radii
  tail: 2.6,                             // a thin tail downwind, in crown radii
  scatter: { reach: 24, level: 0.1 },    // and a thin scatter blown further, fading out by `reach` metres downwind
  drift: { share: 0.4, reach: 16 },      // of the leaves on hard ground, this share drifts downwind up to reach metres
  conifer: false,                        // pines and spruces drop nothing now
  column: 0.6,                           // the forecourt's columnar trees drop this much of a broadleaf's share
};

/** What the browser does with the masks (copied into the pack's meta). */
export const RUNTIME = {
  leaves: {
    // the litter drawn into the ground: below `from` nothing shows, at `full` the ground is covered
    from: 0.05, full: 1.1,
    // more along edges: hard ground against walls, kerbs, hedges and grass, within `edge` metres
    edge: 0.6, edgeGain: 1.3,
    // roads: tyres keep the middle of the lanes clean
    laneClean: 0.9,
    green: 0.55,                         // leaves on lawns show less (they sink into the grass)
    // cards: leaves lying on the ground near the player, from the same mask
    cards: 16384, side: 48, near: 22, perM2: 14, size: [0.06, 0.11], lift: 0.012, skitter: 0.12,
  },
  wear: { edge: 0.45, edgeGain: 0.5, grassHeight: 0.8, grassDensity: 0.55 },
  // how far the scattered decals are drawn (metres): cracks and gum fade out, covers stay
  fade: { small: [45, 90], large: [140, 260] },
};
