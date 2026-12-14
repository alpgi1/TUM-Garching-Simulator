// props.mjs: street furniture, hedges and building entrances from OpenStreetMap, placed and oriented for the browser.
//
// Points (one record each): x, y, z, angle (radians about +y, 0 = facing +z), kind:
//   0 street lamp (its arm points at the nearest path), 1 bench (its seat faces the nearest path), 2 waste bin,
//   3 bicycle stand (Sheffield stand; a parking spot becomes a row of them along the nearest path), 4 picnic table,
//   5 bollard-like block, 6 bench with a backrest (backrest=yes), 7 bench of bare concrete or stone (material=concrete
//   or stone without a backrest). Kind 1 is the campus's usual bench: timber slats on a concrete beam, no backrest.
// Lines (hedges and low walls): x0, z0, x1, z1, y0, y1, kind (0 hedge, 1 wall), height.
// Entrances: x, y, z, angle (the door's outward normal), kind (0 door, 1 main entrance with a canopy), width.
//
// Entrances are moved onto the nearest LoD2 footprint edge (OSM entrance nodes sit on the OSM outline, which is
// often a metre or two off) and turned to face out of it.

const KIND = { lamp: 0, bench: 1, bin: 2, bike: 3, picnic: 4, block: 5, benchBack: 6, benchBlock: 7 };
/** Which bench a bench's tags describe (OSM: 176 without a backrest, 80 with; 171 of wood, 36 of concrete or stone). */
const benchKind = (t = {}) => t.backrest === 'yes' ? 'benchBack' : /^(concrete|stone)$/.test(t.material) ? 'benchBlock' : 'bench';
const PATHS = new Set(['footway', 'path', 'pedestrian', 'cycleway', 'service', 'living_street', 'residential', 'unclassified', 'steps', 'track']);

/** Nearest point on a set of polylines: { d, x, z, dx, dz } with (dx, dz) the unit direction of that segment. */
function nearestOn(lines, x, z, maxD = 30) {
  let best = { d: maxD, x, z, dx: 1, dz: 0 };
  for (const pts of lines) for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez;
    if (L2 < 1e-6) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2)), px = ax + ex * t, pz = az + ez * t, d = Math.hypot(x - px, z - pz);
    if (d < best.d) { const L = Math.sqrt(L2); best = { d, x: px, z: pz, dx: ex / L, dz: ez / L }; }
  }
  return best;
}

/** A grid of segments for nearestOn queries over many points. */
function segmentGrid(lines, cell = 40) {
  const g = new Map();
  for (const pts of lines) for (let i = 0; i + 1 < pts.length; i++) {
    const seg = [pts[i], pts[i + 1]];
    const x0 = Math.floor(Math.min(seg[0][0], seg[1][0]) / cell), x1 = Math.floor(Math.max(seg[0][0], seg[1][0]) / cell);
    const z0 = Math.floor(Math.min(seg[0][1], seg[1][1]) / cell), z1 = Math.floor(Math.max(seg[0][1], seg[1][1]) / cell);
    for (let a = x0; a <= x1; a++) for (let b = z0; b <= z1; b++) { const k = `${a},${b}`; if (!g.has(k)) g.set(k, []); g.get(k).push(seg); }
  }
  return (x, z, maxD = 30) => {
    const segs = [], cx = Math.floor(x / cell), cz = Math.floor(z / cell);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const s of g.get(`${cx + a},${cz + b}`) || []) segs.push(s);
    return nearestOn(segs, x, z, maxD);
  };
}

/**
 * @param {object} o  { osm (parseOsm result), buildings (with foot and g.ground; no canopies), heightAt, clsAt, underCanopy, CLASSES, WORLD, hash,
 *   holes (where the hand-made models open the ground: the U6 stair pits, as { poly } rectangles) }
 */
export function bakeProps({ osm, buildings, heightAt, clsAt, underCanopy, CLASSES, WORLD, hash, holes = [] }) {
  const inWorld = (x, z) => x > WORLD.x0 && x < WORLD.x1 && z > WORLD.z0 && z < WORLD.z1;
  const nearPath = segmentGrid(osm.roads.filter(r => PATHS.has(r.kind) && !r.tunnel).map(r => r.pts));
  const BUILDING = CLASSES.indexOf('building'), WATER = CLASSES.indexOf('water');
  const points = [], counts = {};
  // a metre round each pit: OSM puts bicycle parking and bins where the stairs go down
  const pits = holes.map(({ poly }) => { const xs = poly.map(p => p[0]), zs = poly.map(p => p[1]); return [Math.min(...xs) - 1, Math.max(...xs) + 1, Math.min(...zs) - 1, Math.max(...zs) + 1]; });
  const add = (kind, x, z, angle) => {
    if (!inWorld(x, z) || pits.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1)) return;
    const c = clsAt(x, z);
    if (c === BUILDING || c === WATER || (kind === 'lamp' && underCanopy(x, z))) return;   // a lamp would go through the roof
    points.push(x, heightAt(x, z), z, angle, KIND[kind]);
    counts[kind] = (counts[kind] || 0) + 1;
  };
  // facing: the angle that turns local +z towards (fx, fz)
  const facing = (fx, fz) => Math.atan2(fx, fz);

  for (const p of osm.points) {
    const t = p.tags;
    if (t.highway === 'street_lamp') {
      const n = nearPath(p.x, p.z, 15);
      add('lamp', p.x, p.z, facing(n.x - p.x, n.z - p.z) || hash(`l${p.osm}`) * 6.28);
    } else if (t.amenity === 'bench') {
      const n = nearPath(p.x, p.z, 12);
      // the seat looks at the path; with no path nearby, along a hashed direction
      add(benchKind(t), p.x, p.z, n.d < 12 && n.d > 0.05 ? facing(n.x - p.x, n.z - p.z) : hash(`b${p.osm}`) * 6.28);
    } else if (t.amenity === 'waste_basket') {
      add('bin', p.x, p.z, hash(`w${p.osm}`) * 6.28);
    } else if (t.amenity === 'bicycle_parking') {
      const n = nearPath(p.x, p.z, 20), cap = Math.min(24, parseInt(t.capacity, 10) || 8);
      const stands = Math.max(2, Math.round(cap / 2)), gap = 0.9;
      for (let i = 0; i < stands; i++) {
        const s = (i - (stands - 1) / 2) * gap;
        // stands stand across the row, so bikes park side by side along the path
        add('bike', p.x + n.dx * s, p.z + n.dz * s, facing(n.dx, n.dz));
      }
    } else if (t.leisure === 'picnic_table') {
      add('picnic', p.x, p.z, hash(`p${p.osm}`) * 6.28);
    }
  }
  // benches and bicycle parking drawn as areas or lines: one bench at the middle, stands along the longest side
  for (const a of osm.areas) {
    const t = a.tags || {};
    if (t.amenity !== 'bicycle_parking' && t.amenity !== 'bench') continue;
    const r = a.rings[0];
    let lx = 0, lz = 0, best = 0, cx = 0, cz = 0;
    for (let i = 0; i + 1 < r.length; i++) { const dx = r[i + 1][0] - r[i][0], dz = r[i + 1][1] - r[i][1], L = Math.hypot(dx, dz); if (L > best) { best = L; lx = dx / L; lz = dz / L; } cx += r[i][0]; cz += r[i][1]; }
    cx /= r.length - 1; cz /= r.length - 1;
    if (t.amenity === 'bench') { add(benchKind(t), cx, cz, facing(-lz, lx)); continue; }
    const stands = Math.max(2, Math.min(30, Math.floor(best / 0.9)));
    for (let i = 0; i < stands; i++) { const s = (i - (stands - 1) / 2) * 0.9; add('bike', cx + lx * s, cz + lz * s, facing(lx, lz)); }
  }

  // hedges and low walls
  const lines = [];
  let hedgeM = 0;
  for (const r of osm.roads) {
    const kind = r.kind === 'barrier_hedge' ? 0 : r.kind === 'barrier_wall' || r.kind === 'barrier_retaining_wall' ? 1 : -1;
    if (kind < 0) continue;
    for (let i = 0; i + 1 < r.pts.length; i++) {
      const [x0, z0] = r.pts[i], [x1, z1] = r.pts[i + 1];
      if (!inWorld(x0, z0) || !inWorld(x1, z1)) continue;
      const L = Math.hypot(x1 - x0, z1 - z0);
      if (L < 0.2) continue;
      const h = kind === 0 ? 1.1 + hash(`h${x0.toFixed(1)}${z0.toFixed(1)}`) * 0.5 : 0.9;
      lines.push(x0, z0, x1, z1, heightAt(x0, z0), heightAt(x1, z1), kind, h);
      if (kind === 0) hedgeM += L;
    }
  }

  // entrances onto the nearest footprint edge
  const edges = [];
  buildings.forEach(b => { for (const poly of b.foot) for (const ring of poly) for (let i = 0; i + 1 < ring.length; i++) edges.push([ring[i], ring[i + 1], b]); });
  const edgeGrid = new Map(), CELL = 30;
  edges.forEach((e, k) => {
    const x0 = Math.floor(Math.min(e[0][0], e[1][0]) / CELL), x1 = Math.floor(Math.max(e[0][0], e[1][0]) / CELL);
    const z0 = Math.floor(Math.min(e[0][1], e[1][1]) / CELL), z1 = Math.floor(Math.max(e[0][1], e[1][1]) / CELL);
    for (let a = x0; a <= x1; a++) for (let b = z0; b <= z1; b++) { const key = `${a},${b}`; if (!edgeGrid.has(key)) edgeGrid.set(key, []); edgeGrid.get(key).push(k); }
  });
  const entrances = [];
  const seen = [];
  let main = 0;
  for (const p of osm.points) {
    const t = p.tags;
    if (!t.entrance || t.entrance === 'no' || t.indoor === 'yes' || (t.level && +t.level < 0)) continue;
    let best = null, bd = 3;
    const cx = Math.floor(p.x / CELL), cz = Math.floor(p.z / CELL);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const k of edgeGrid.get(`${cx + a},${cz + b}`) || []) {
      const [A, B, bld] = edges[k], ex = B[0] - A[0], ez = B[1] - A[1], L2 = ex * ex + ez * ez;
      if (L2 < 2.5 * 2.5) continue;                                     // too short for a door
      const s = Math.max(0.1, Math.min(0.9, ((p.x - A[0]) * ex + (p.z - A[1]) * ez) / L2));
      const px = A[0] + ex * s, pz = A[1] + ez * s, d = Math.hypot(p.x - px, p.z - pz);
      if (d < bd) { bd = d; best = { px, pz, ex, ez, L: Math.sqrt(L2), bld }; }
    }
    if (!best || best.bld.modelled) continue;                          // a hand-made model draws its own doors
    if (seen.some(([x, z]) => Math.hypot(x - best.px, z - best.pz) < 2)) continue;
    seen.push([best.px, best.pz]);
    // outward normal: the side of the edge that is not inside the footprint
    let nx = -best.ez / best.L, nz = best.ex / best.L;
    // (inside the outer ring and not in a courtyard: doors on courtyard walls face into the courtyard)
    const tx = best.px + nx * 0.5, tz = best.pz + nz * 0.5;
    const inside = best.bld.foot.some(poly => pointInRing(poly[0], tx, tz) && !poly.slice(1).some(h => pointInRing(h, tx, tz)));
    if (inside) { nx = -nx; nz = -nz; }
    const isMain = t.entrance === 'main' ? 1 : 0;
    main += isMain;
    const width = isMain ? 2.4 : t.entrance === 'service' ? 2.8 : 1.4;
    entrances.push(best.px, Math.max(best.bld.g.ground, heightAt(best.px + nx, best.pz + nz)), best.pz, facing(nx, nz), isMain, width);
  }

  return {
    arrays: { points: new Float32Array(points), lines: new Float32Array(lines), entrances: new Float32Array(entrances) },
    meta: { points: points.length / 5, lines: lines.length / 8, entrances: entrances.length / 6, kinds: Object.keys(KIND) },
    summary: `${Object.entries(counts).map(([k, n]) => `${n} ${k}`).join(', ')}; ${Math.round(hedgeM)} m of hedge, ${lines.length / 8} line segments; ` +
      `${entrances.length / 6} entrances (${main} main)`,
  };
}

function pointInRing(r, x, z) {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, zi] = r[i], [xj, zj] = r[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
