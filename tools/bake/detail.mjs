// detail.mjs: the small things on the ground (batch 6), placed by the rules in tools/sites/ground-detail.mjs.
//
// Works on the baked packs (ground raster, terrain, kerbs, trees, furniture, places) and the cached OpenStreetMap
// answer, so it runs in a second or two after any bake (tools/bake-detail.mjs) and at the end of the full bake.
//
// Output (one pack, src/world/decals.js and src/look/grounddetail.js read it):
//   decals   9 numbers per decal: x, z, angle (radians about +y; the decal's u axis is (cos a, -sin a) in x, z),
//            length along u, width along v (metres; negative = mirrored), tile (index into meta.tiles), opacity,
//            repeats of the tile along u (slot drains and sealed cracks), 1 if it stays in view far away (else 0)
//   leaves   one byte per cell over meta.mask (x0, z0, res, nx, nz, rows from z0): how many October leaves have
//            landed here (0..255)
//   wear     the same for the wear of the grass (0..255); kept apart from the leaves, so each packs well
import * as R from '../sites/ground-detail.mjs';
import { VEHICLE } from './ground.mjs';

const PATHWAYS = new Set(['footway', 'path', 'pedestrian', 'cycleway', 'living_street', 'service', 'steps', 'track', 'bridleway']);

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (e0, e1, x) => { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

/** Distance from (x, z) to a polyline. */
function distLine(pts, x, z) {
  let d = Infinity;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1e-9;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
    d = Math.min(d, Math.hypot(ax + dx * t - x, az + dz * t - z));
  }
  return d;
}
/** Points every `step` metres along a polyline, with the unit direction there. */
function along(pts, step) {
  const out = [];
  let carry = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az);
    if (L < 1e-6) continue;
    const ux = (bx - ax) / L, uz = (bz - az) / L;
    for (let s = carry; s < L; s += step) out.push({ x: ax + ux * s, z: az + uz * s, ux, uz });
    carry = (carry - L) % step; if (carry < 0) carry += step;
  }
  return out;
}

/**
 * @param {object} o
 *   ground   the ground pack ({ meta: { x0, z0, res, nx, nz, edgeQ, classes }, arrays: { cls, edge } })
 *   terrain  a Terrain (src/world/terrain.js) with heightAt
 *   street   the street pack (kerbs)
 *   trees    the trees pack
 *   props    the props pack (points, lines, entrances)
 *   manifest the manifest (places, campus box)
 *   osm      parseOsm() of the cached OSM answer (roads, points)
 *   holes    stair pits [{ x0, x1, z0, z1 }]
 *   tiles    the atlas's tile names (assets/textures/decals.json), to check the rules against
 */
export function bakeDetail({ ground, terrain, street, trees, props, manifest, osm, holes = [], tiles }) {
  const G = ground.meta, cls = ground.arrays.cls, edgeB = ground.arrays.edge, CL = Object.fromEntries(G.classes.map((n, i) => [n, i]));
  const set = names => new Set(names.filter(n => n in CL).map(n => CL[n]));
  const S = Object.fromEntries(Object.entries(R.SURFACES).map(([k, v]) => [k, set(v)]));
  const BUILDING = CL.building, WATER = CL.water;
  const cell = (x, z) => { const i = Math.floor((x - G.x0) / G.res), j = Math.floor((z - G.z0) / G.res); return Math.min(G.nz - 1, Math.max(0, j)) * G.nx + Math.min(G.nx - 1, Math.max(0, i)); };
  const classAt = (x, z) => cls[cell(x, z)];
  const edgeAt = (x, z) => edgeB[cell(x, z)] / G.edgeQ;
  // behind every kerb stone the ground is lifted by a ramp (src/world/street.js, 0.75 m deep): decals there would lie
  // under it, so its cells are marked and kept clear
  const ramp = new Uint8Array(G.nx * G.nz);
  {
    const { kerbs, kerbLens } = street.arrays;
    let at = 0;
    for (const n of kerbLens) {
      for (let i = 1; i < n; i++) {
        const o = (at + i) * 3, ax = kerbs[o - 3], az = kerbs[o - 2], bx = kerbs[o], bz = kerbs[o + 1], L = Math.hypot(bx - ax, bz - az);
        if (L < 1e-6) continue;
        const ox = (bz - az) / L, oz = -(bx - ax) / L;
        for (let s = 0; s <= L; s += G.res / 2) for (let t = -0.05; t <= 0.9; t += G.res / 2) ramp[cell(ax + (bx - ax) * s / L + ox * t, az + (bz - az) * s / L + oz * t)] = 1;
      }
      at += n;
    }
  }
  /** Whether a decal of half size (hl, hw) at x, z turned by a lies wholly on the given classes. */
  const fits = (x, z, a, hl, hw, ok) => {
    const ux = Math.cos(a), uz = -Math.sin(a), vx = Math.sin(a), vz = Math.cos(a);
    for (const [s, t] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const px = x + ux * hl * s + vx * hw * t, pz = z + uz * hl * s + vz * hw * t;
      if (!ok.has(classAt(px, pz)) || ramp[cell(px, pz)]) return false;
      if (holes.some(h => px > h.x0 - 0.3 && px < h.x1 + 0.3 && pz > h.z0 - 0.3 && pz < h.z1 + 0.3)) return false;
    }
    // and keep off the foot of walls
    const cw = R.RULES.clearWall + Math.min(hl, hw);
    for (const [s, t] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (classAt(x + s * cw, z + t * cw) === BUILDING) return false;
    return true;
  };
  const calm = (x, z) => R.CALM.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r);
  const C = manifest.campus, inCampus = (x, z) => x > C.x0 && x < C.x1 && z > C.z0 && z < C.z1;
  const ringOf = (x, z) => { const d = distLine(R.LINE, x, z); return d < R.RING.a ? 'a' : d < R.RING.b ? 'b' : 'c'; };
  const density = (x, z) => R.RING.density[ringOf(x, z)];

  // ------------------------------------------------------------ decals
  const tileIndex = new Map((tiles ?? []).map((t, i) => [t, i])), out = [], counts = {}, used = new Set();
  const tileOf = name => { if (!tileIndex.has(name)) throw new Error(`detail: no atlas tile ${name} (run npm run decals)`); used.add(name); return tileIndex.get(name); };
  // covers and drains keep apart from each other; everything else keeps off them
  const solid = new Map(), SC = 4, key = (x, z) => `${Math.floor(x / SC)},${Math.floor(z / SC)}`;
  const clearOf = (x, z, r) => {
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of solid.get(`${Math.floor(x / SC) + a},${Math.floor(z / SC) + b}`) ?? []) if (Math.hypot(q[0] - x, q[1] - z) < r + q[2]) return false;
    return true;
  };
  const block = (x, z, r) => { const k = key(x, z); if (!solid.has(k)) solid.set(k, []); solid.get(k).push([x, z, r]); };
  const pickTile = (r, weights) => { const e = Object.entries(weights), sum = e.reduce((s, [, w]) => s + w, 0); let v = r() * sum; for (const [k, w] of e) { v -= w; if (v <= 0) return k; } return e[0][0]; };
  /** Add one decal; flips mirror it, `rep` repeats the tile along its length. */
  const add = (kind, tile, x, z, a, L, W, alpha, { flipU = false, flipV = false, rep = 1 } = {}) => {
    out.push(x, z, a, flipU ? -L : L, flipV ? -W : W, tileOf(tile), alpha, rep, K[kind].far ? 1 : 0);
    counts[kind] = (counts[kind] || 0) + 1;
  };
  const K = R.KINDS;
  const scaled = (r, k) => lerp(K[k].scale[0], K[k].scale[1], r());
  const alphaOf = (r, k) => lerp(K[k].alpha[0], K[k].alpha[1], r());

  // hand-placed first, so the rules leave room round them
  const ON = { manhole: 'road', patch: 'road', trench: 'road', gully: 'road', telecom: 'footway', square: 'footway', cap: 'footway', slot: 'hard' };
  for (const p of R.PLACED) {
    const [L, W] = p.size ?? K[p.kind].size, on = p.on ?? ON[p.kind] ?? 'hard';
    if (!fits(p.at[0], p.at[1], p.angle ?? 0, L / 2, W / 2, S[on])) { console.warn(`detail: placed ${p.kind} at ${p.at} is not on ${on}, left out`); continue; }
    add(p.kind, p.tile, p.at[0], p.at[1], p.angle ?? 0, L, W, p.alpha ?? 1);
    if (p.kind !== 'patch') block(p.at[0], p.at[1], Math.max(L, W) / 2);
  }

  const roads = osm.roads.filter(r => !r.tunnel && !r.bridge && VEHICLE.has(r.kind));
  const paths = osm.roads.filter(r => !r.tunnel && !r.bridge && PATHWAYS.has(r.kind) && !VEHICLE.has(r.kind));

  // manhole covers on roads: dart throwing along the centrelines, a lane offset, sometimes a square patch round them
  {
    const r = rng(R.RULES.seed ^ hashStr('manhole')), M = R.RULES.manhole.road, cand = [];
    // not near the ends of a way, where it meets another (junctions are drawn by the ground, not the centreline)
    const ends = roads.flatMap(rd => [rd.pts[0], rd.pts[rd.pts.length - 1]]), E = R.RULES.manhole.keepFromEnds;
    for (const road of roads) for (const p of along(road.pts, 1)) if (inCampus(p.x, p.z) && !ends.some(([ex, ez]) => Math.hypot(ex - p.x, ez - p.z) < E)) cand.push({ ...p, w: road.w });
    for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
    const taken = [], gap = M.every[0], far = M.every[1];
    for (const p of cand) {
      if (taken.some(q => Math.hypot(q.x - p.x, q.z - p.z) < gap + (far - gap) * q.k)) continue;
      const off = Math.max(-p.w / 2 + 1.2, Math.min(p.w / 2 - 1.2, lerp(M.laneOffset[0], M.laneOffset[1], r())));
      const x = p.x - p.uz * off, z = p.z + p.ux * off, a = Math.atan2(-p.uz, p.ux), sz = K.manhole.size[0] * scaled(r, 'manhole');
      if (!fits(x, z, a, sz / 2 + 0.25, sz / 2 + 0.25, S.road) || edgeAt(x, z) < 0.6 || !clearOf(x, z, sz / 2 + 0.3)) continue;
      taken.push({ x, z, k: r() });
      add('manhole', pickTile(r, K.manhole.tiles), x, z, r() * Math.PI * 2, sz, sz, 1);
      block(x, z, sz / 2);
      if (r() < M.patchChance) { const ps = K.patch.size[0] * scaled(r, 'patch'); add('patch', 'patchSquare', x, z, a + (r() - 0.5) * 0.08, ps, ps, alphaOf(r, 'patch'), { flipU: r() < 0.5, flipV: r() < 0.5 }); }
    }
  }
  // covers on footways and squares: telecom pits, square utility covers, the odd round one
  {
    const r = rng(R.RULES.seed ^ hashStr('footcover')), M = R.RULES.manhole.footway, cand = [];
    for (const way of paths) for (const p of along(way.pts, 1)) if (inCampus(p.x, p.z)) cand.push({ ...p, w: way.w });
    for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
    const taken = [];
    for (const p of cand) {
      if (taken.some(q => Math.hypot(q.x - p.x, q.z - p.z) < M.every[0] + (M.every[1] - M.every[0]) * q.k)) continue;
      const kind = pickTile(r, M.kinds), [L0, W0] = K[kind].size, sc = scaled(r, kind), L = L0 * sc, W = W0 * sc;
      const off = (r() - 0.5) * Math.max(0, p.w - W - 0.6), x = p.x - p.uz * off, z = p.z + p.ux * off, a = Math.atan2(-p.uz, p.ux) + (r() < 0.5 ? 0 : Math.PI);
      if (!fits(x, z, a, L / 2 + 0.15, W / 2 + 0.15, S.footway) || !clearOf(x, z, Math.max(L, W) / 2 + 0.3)) continue;
      taken.push({ x, z, k: r() });
      add(kind, pickTile(r, K[kind].tiles), x, z, kind === 'manhole' ? r() * Math.PI * 2 : a, L, W, 1);
      block(x, z, Math.max(L, W) / 2);
    }
  }

  // valve caps: small, along the footways, a little off their middle
  {
    const r = rng(R.RULES.seed ^ hashStr('caps')), M = R.RULES.manhole.caps, cand = [];
    for (const way of paths) for (const p of along(way.pts, 1)) if (inCampus(p.x, p.z)) cand.push({ ...p, w: way.w });
    for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
    const taken = [];
    for (const p of cand) {
      if (taken.some(q => Math.hypot(q.x - p.x, q.z - p.z) < M.every[0] + (M.every[1] - M.every[0]) * q.k)) continue;
      const L = K.cap.size[0] * scaled(r, 'cap'), off = (r() < 0.5 ? -1 : 1) * (0.25 + r() * 0.3) * Math.max(0, p.w / 2 - 0.3);
      const x = p.x - p.uz * off, z = p.z + p.ux * off;
      if (!fits(x, z, 0, L / 2 + 0.1, L / 2 + 0.1, S.footway) || !clearOf(x, z, 0.5)) continue;
      taken.push({ x, z, k: r() });
      add('cap', pickTile(r, K.cap.tiles), x, z, r() * Math.PI * 2, L, L, 1);
      block(x, z, L / 2);
    }
  }

  // gully grates in the gutter: at the low points of each kerb, then filling gaps longer than the spacing
  let kerbM = 0;
  {
    const r = rng(R.RULES.seed ^ hashStr('gully')), M = R.RULES.gully, { kerbs, kerbLens } = street.arrays;
    const [gl, gw] = K.gully.size;
    let at = 0;
    for (const n of kerbLens) {
      const P = [];
      for (let i = 0; i < n; i++) P.push([kerbs[(at + i) * 3], kerbs[(at + i) * 3 + 1]]);
      at += n;
      const pts = along(P, 1);
      if (pts.length < 4) continue;
      // which side the road is on: the stone faces -o (src/world/street.js), check the classes there
      const road = q => { const ox = q.uz, oz = -q.ux; return [S.road, S.parking].some(s => s.has(classAt(q.x - ox * 0.6, q.z - oz * 0.6))); };
      const share = pts.filter(road).length / pts.length;
      if (share < 0.6 || !inCampus(pts[0].x, pts[0].z)) continue;
      kerbM += pts.length;
      const hs = pts.map(q => terrain.heightAt(q.x, q.z)), chosen = [];
      // low points: lower than everything within the window by at least `depth`
      for (let i = 0; i < pts.length; i++) {
        let low = true, rise = 0;
        for (let j = Math.max(0, i - M.lowPoint.window); j <= Math.min(pts.length - 1, i + M.lowPoint.window); j++) { if (hs[j] < hs[i]) { low = false; break; } rise = Math.max(rise, hs[j] - hs[i]); }
        if (low && rise >= M.lowPoint.depth) chosen.push(i);
      }
      // then along the kerb at the spacing, from a random start
      let last = -Infinity, next = Math.floor(lerp(M.every[0], M.every[1], r()) * r());
      const sorted = [...chosen];
      for (let i = 0; i < pts.length; i++) {
        if (chosen.includes(i)) { last = i; next = i + Math.round(lerp(M.every[0], M.every[1], r())); continue; }
        if (i >= next && i - last >= M.minGap && !chosen.some(c => Math.abs(c - i) < M.minGap)) { sorted.push(i); last = i; next = i + Math.round(lerp(M.every[0], M.every[1], r())); }
      }
      for (const i of sorted) {
        const q = pts[i];
        if (!road(q)) continue;
        const ox = q.uz, oz = -q.ux, d = M.fromKerb + gw / 2 - 0.12, x = q.x - ox * d, z = q.z - oz * d, a = Math.atan2(-q.uz, q.ux);
        if (!clearOf(x, z, gl / 2 + 0.2) || !inCampus(x, z)) continue;
        add('gully', 'gully', x, z, a, gl, gw, 1, { flipU: r() < 0.5 });
        block(x, z, gl / 2);
      }
    }
  }

  // slot drains across the doors of LoD2 buildings on paved ground
  {
    const r = rng(R.RULES.seed ^ hashStr('slot')), M = R.RULES.slot, E = props.arrays.entrances;
    for (let i = 0; i < props.meta.entrances; i++) {
      const [x0, , z0, a0, , w] = E.subarray(i * 6, i * 6 + 6);
      if (r() > M.entranceChance) continue;
      const nx = Math.sin(a0), nz = Math.cos(a0), x = x0 + nx * M.before, z = z0 + nz * M.before, L = w + M.extra;
      const a = Math.atan2(nx, nz);                                  // u along the wall: (cos a, -sin a) = (nz, -nx)
      if (!fits(x, z, a, L / 2, K.slot.size[1], S.hard) || !clearOf(x, z, L / 2)) continue;
      const rep = Math.max(1, Math.round(L / K.slot.size[0]));
      add('slot', 'slot', x, z, a, rep * K.slot.size[0], K.slot.size[1], 1, { rep });
      block(x, z, 0.3);
    }
  }

  // scattered marks on a 4 m grid: cracks, sealed cracks, trench patches, gum, oil, tyre marks
  {
    const r = rng(R.RULES.seed ^ hashStr('scatter')), Q = 4, Rc = R.RULES.crack;
    const cracks = (x, z, k, d) => {
      const kind = k, [L0, W0] = K[kind].size, sc = scaled(r, kind), L = L0 * sc, W = W0 * sc;
      // along the road edge near a kerb, otherwise any way round
      let a = r() * Math.PI * 2;
      const s = edgeAt(x, z);
      if (kind === 'crack' && s < 0.9 && r() < Rc.road.edgeShare) {
        const gx = edgeAt(x + 0.5, z) - edgeAt(x - 0.5, z), gz = edgeAt(x, z + 0.5) - edgeAt(x, z - 0.5);
        if (Math.hypot(gx, gz) > 0.05) a = Math.atan2(gx, gz) + (r() - 0.5) * 0.3;     // u along the edge, across the gradient
      }
      const ok = kind === 'slabCrack' ? S.laid : S.hard;
      if (!fits(x, z, a, L / 2, W / 2, ok) || !clearOf(x, z, Math.max(L, W) / 2 * 0.6)) return;
      const tile = pickTile(r, K[kind].tiles);
      add(kind, tile, x, z, a, L, W, alphaOf(r, kind) * d, { flipU: r() < 0.5, flipV: r() < 0.5 });
    };
    for (let gz = C.z0; gz < C.z1; gz += Q) for (let gx = C.x0; gx < C.x1; gx += Q) {
      const cx = gx + Q / 2, cz = gz + Q / 2, c = classAt(cx, cz), d = density(cx, cz), area = Q * Q;
      const roll = rate => { let n = 0, e = rate * area * d; while (e > 0) { if (r() < Math.min(1, e)) n++; e -= 1; } return n; };
      const spot = () => [gx + r() * Q, gz + r() * Q];
      if (calm(cx, cz)) continue;
      if (S.road.has(c) || S.parking.has(c)) {
        for (let k = roll(Rc.road.perM2); k-- > 0;) cracks(...spot(), 'crack', 1);
      } else if (c === CL.path) {
        for (let k = roll(Rc.footway.perM2); k-- > 0;) cracks(...spot(), 'crack', 0.85);
      } else if (S.laid.has(c)) {
        for (let k = roll(Rc.laid.perM2); k-- > 0;) cracks(...spot(), 'slabCrack', 1);
      }
      if (S.parking.has(c)) {
        for (let k = roll(R.RULES.oil.perM2); k-- > 0;) {
          const [x, z] = spot(), sc = scaled(r, 'oil'), L = K.oil.size[0] * sc;
          if (edgeAt(x, z) < R.RULES.oil.edgeClear || !fits(x, z, 0, L / 2, L / 2, S.parking) || !clearOf(x, z, L / 2)) continue;
          add('oil', r() < 0.6 ? 'oil' : 'oilSmall', x, z, r() * Math.PI * 2, L, L * (0.7 + r() * 0.4), alphaOf(r, 'oil'));
        }
        for (let k = roll(R.RULES.tyre.perM2); k-- > 0;) {
          const [x, z] = spot(), sc = scaled(r, 'tyre'), L = K.tyre.size[0] * sc, W = K.tyre.size[1];
          const a = r() * Math.PI * 2;
          if (!fits(x, z, a, L / 2, W / 2, S.parking)) continue;
          add('tyre', 'tyre', x, z, a, L, W, alphaOf(r, 'tyre'), { flipV: r() < 0.5 });
        }
      }
      if (S.footway.has(c) || S.laid.has(c)) {
        for (let k = roll(R.RULES.gum.perM2); k-- > 0;) {
          const [x, z] = spot(), L = K.gum.size[0] * scaled(r, 'gum');
          if (fits(x, z, 0, L * 0.35, L * 0.35, S.hard)) add('gum', 'gum', x, z, r() * Math.PI * 2, L, L, alphaOf(r, 'gum') * 0.7);
        }
      }
    }
    // sealed cracks and trench patches along the roads
    for (const road of roads) {
      const pts = along(road.pts, 2);
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        if (!inCampus(p.x, p.z)) continue;
        const d = density(p.x, p.z);
        if (r() < Rc.road.sealedPerM * 2 * d) {
          // a run of sealed crack 6-24 m long, near the centreline or along one edge, following the road
          // the crack wanders a little: a polyline through offset points every 2 m, one tile per piece, so the pieces
          // meet end to end
          const run = 3 + Math.floor(r() * 9), side = r() < 0.5 ? (r() - 0.5) * 0.6 : (r() < 0.5 ? -1 : 1) * (road.w / 2 - 0.6 - r() * 0.4);
          let wob = (r() - 0.5) * 0.2;
          const P = [];
          for (let k = 0; k <= run && i + k < pts.length; k++) {
            const q = pts[i + k], off = side + wob;
            P.push([q.x - q.uz * off, q.z + q.ux * off]);
            wob = Math.max(-0.4, Math.min(0.4, wob + (r() - 0.5) * 0.16));
          }
          // pieces that fit, then the first and last drawn as end pieces that taper off
          const pieces = [];
          for (let k = 0; k + 1 < P.length; k++) {
            const [ax, az] = P[k], [bx, bz] = P[k + 1], L = Math.hypot(bx - ax, bz - az), x = (ax + bx) / 2, z = (az + bz) / 2;
            if (L < 0.5 || L > 3) break;
            const a = Math.atan2(-(bz - az), bx - ax);
            if (!fits(x, z, a, L / 2, 0.08, S.road) || !clearOf(x, z, 0.5)) break;
            pieces.push([x, z, a, L]);
          }
          const alpha = alphaOf(r, 'sealed');
          pieces.forEach(([x, z, a, L], k) => {
            const last = k === pieces.length - 1, first = k === 0 && pieces.length > 1;
            add('sealed', first || last ? 'sealedEnd' : 'sealed', x, z, a, L + 0.02, K.sealed.size[1], alpha, { flipU: first });
          });
          i += run;
        } else if (r() < Rc.trenchPerM * 2 * d) {
          const L = Math.max(2, road.w - 0.4) * (0.6 + r() * 0.4), W = K.trench.size[1] * scaled(r, 'trench'), a = Math.atan2(-p.uz, p.ux) + Math.PI / 2 + (r() - 0.5) * 0.15;
          const off = (r() - 0.5) * Math.max(0, road.w - L), x = p.x - p.uz * off, z = p.z + p.ux * off;
          if (fits(x, z, a, L / 2 - 0.1, W / 2, S.road)) add('trench', 'patchLong', x, z, a, L, W, alphaOf(r, 'trench'), { flipU: r() < 0.5, flipV: r() < 0.5 });
        }
      }
    }
  }

  // chewing gum where people wait and walk in: U6 exits, doors, benches, bins, bus stops
  {
    const r = rng(R.RULES.seed ^ hashStr('gum')), M = R.RULES.gum, spots = [];
    for (const p of manifest.places) if (/^u6-/.test(p.id)) { spots.push(['u6', p.x, p.z]); if (p.door) spots.push(['u6', p.door[0], p.door[1]]); }
    for (const p of manifest.places) if (p.door && !/^u6/.test(p.id) && p.building) spots.push([p.tier <= 1 ? 'mainEntrance' : 'entrance', p.door[0], p.door[1]]);
    const E = props.arrays.entrances;
    for (let i = 0; i < props.meta.entrances; i++) spots.push([E[i * 6 + 4] ? 'mainEntrance' : 'entrance', E[i * 6] + Math.sin(E[i * 6 + 3]) * 2, E[i * 6 + 2] + Math.cos(E[i * 6 + 3]) * 2]);
    const P = props.arrays.points;
    for (let i = 0; i < props.meta.points; i++) { const k = P[i * 5 + 4]; if (k === 1 || k === 6 || k === 7) spots.push(['bench', P[i * 5], P[i * 5 + 2]]); else if (k === 2) spots.push(['bin', P[i * 5], P[i * 5 + 2]]); }
    for (const p of osm.points) if (p.tags.highway === 'bus_stop') spots.push(['bus', p.x, p.z]);
    for (const [type, sx, sz] of spots) {
      if (!inCampus(sx, sz)) continue;
      const [n0, n1] = M.hotspots[type], d = density(sx, sz), n = Math.round(lerp(n0, n1, r()) * d), rad = M.radius[type];
      for (let k = 0; k < n; k++) {
        const ang = r() * Math.PI * 2, dist = rad * Math.sqrt(r()), x = sx + Math.cos(ang) * dist, z = sz + Math.sin(ang) * dist, L = K.gum.size[0] * scaled(r, 'gum');
        if (calm(x, z) || !fits(x, z, 0, L * 0.3, L * 0.3, S.hard) || !clearOf(x, z, 0.2)) continue;
        add('gum', 'gum', x, z, r() * Math.PI * 2, L, L, alphaOf(r, 'gum'), { flipU: r() < 0.5 });
      }
    }
  }

  // ------------------------------------------------------------ masks: leaves and wear, over the campus
  const MR = R.LEAVES.res, mx0 = Math.floor(C.x0) - 20, mz0 = Math.floor(C.z0) - 20, mnx = Math.ceil((C.x1 - C.x0 + 40) / MR), mnz = Math.ceil((C.z1 - C.z0 + 40) / MR);
  const supply = new Float32Array(mnx * mnz), wear = new Float32Array(mnx * mnz);
  const mi = (x, z) => { const i = Math.floor((x - mx0) / MR), j = Math.floor((z - mz0) / MR); return i < 0 || j < 0 || i >= mnx || j >= mnz ? -1 : j * mnx + i; };
  const Lv = R.LEAVES, [wx, wz] = Lv.wind, wl = Math.hypot(wx, wz), ux = wx / wl, uz = wz / wl;
  let fell = 0;
  const thin = new Float32Array(mnx * mnz);
  {
    const { xyz, h, kind } = trees.arrays;
    for (let t = 0; t < trees.meta.count; t++) {
      const k = kind[t];
      if (k === 1 && !Lv.conifer) continue;
      const share = k === 2 ? Lv.column : 1, Rr = Math.max(Lv.minR, Math.min(Lv.maxR, h[t] * Lv.crown)), tx = xyz[t * 3], tz = xyz[t * 3 + 2];
      if (tx < mx0 - 20 || tz < mz0 - 20 || tx > mx0 + mnx * MR + 20 || tz > mz0 + mnz * MR + 20) continue;
      fell++;
      const cx = tx + ux * Lv.push * Rr, cz = tz + uz * Lv.push * Rr, reach = Rr * Math.max(Lv.spread, Lv.tail) + 1;
      for (let z = cz - reach; z <= cz + reach; z += MR) for (let x = cx - reach; x <= cx + reach; x += MR) {
        const i = mi(x, z);
        if (i < 0) continue;
        const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
        let v = 1 - smooth(Rr * 0.35, Rr * Lv.spread, d);
        // the tail: downwind of the crown, narrowing
        const a = dx * ux + dz * uz, b = Math.abs(-dx * uz + dz * ux);
        if (a > 0) v = Math.max(v, 0.35 * (1 - smooth(0, Rr * Lv.tail, a)) * (1 - smooth(Rr * 0.4, Rr * 0.9, b)));
        supply[i] += v * share;
      }
      // the thin scatter: a wide disc pushed downwind, its level per tree
      const Sc = Lv.scatter, sx = tx + ux * Sc.reach * 0.35, sz = tz + uz * Sc.reach * 0.35;
      for (let z = sz - Sc.reach; z <= sz + Sc.reach; z += MR) for (let x = sx - Sc.reach; x <= sx + Sc.reach; x += MR) {
        const i = mi(x, z);
        if (i < 0) continue;
        thin[i] += Sc.level * share * (1 - smooth(Sc.reach * 0.3, Sc.reach, Math.hypot(x - sx, z - sz)));
      }
    }
    for (let i = 0; i < supply.length; i++) supply[i] += Math.min(thin[i], Lv.scatter.level * 2.5);
    for (let i = 0; i < supply.length; i++) supply[i] = 1 - Math.exp(-supply[i] * Lv.fallen * 2.2);
    // drift: part of what lies on hard ground blows downwind until something stops it (a wall, a hedge, grass, a kerb)
    const D = Lv.drift, moved = new Float32Array(supply.length), hedges = new Set();
    const Ln = props.arrays.lines;
    for (let i = 0; i < props.meta.lines; i++) {
      const [x0, z0, x1, z1] = Ln.subarray(i * 8, i * 8 + 4), L = Math.hypot(x1 - x0, z1 - z0);
      for (let s = 0; s <= L; s += MR * 0.5) { const j = mi(lerp(x0, x1, s / L), lerp(z0, z1, s / L)); if (j >= 0) hedges.add(j); }
    }
    const cAt = new Uint8Array(supply.length);
    for (let j = 0; j < mnz; j++) for (let i = 0; i < mnx; i++) cAt[j * mnx + i] = classAt(mx0 + (i + 0.5) * MR, mz0 + (j + 0.5) * MR);
    const stops = c => c === BUILDING || S.green.has(c) || c === WATER || !S.hard.has(c);
    for (let j = 0; j < mnz; j++) for (let i = 0; i < mnx; i++) {
      const s = j * mnx + i, c = cAt[s];
      if (!S.hard.has(c) || supply[s] < 0.01) continue;
      const take = supply[s] * D.share;
      let x = mx0 + (i + 0.5) * MR, z = mz0 + (j + 0.5) * MR, last = s, hit = false;
      for (let k = 0; k < D.reach / MR; k++) {
        x += ux * MR; z += uz * MR;
        const q = mi(x, z);
        if (q < 0) break;
        const c2 = cAt[q];
        // stopped: deposit in the last hard cell before the obstacle; a kerb (road to footway) stops it too
        if (stops(c2) || hedges.has(q) || (S.road.has(c) !== S.road.has(c2))) { hit = true; break; }
        last = q;
      }
      if (!hit) continue;
      supply[s] -= take;
      moved[last] += take;
    }
    for (let i = 0; i < supply.length; i++) supply[i] = Math.min(1, supply[i] + moved[i] * 0.9);
    for (let i = 0; i < supply.length; i++) if (cAt[i] === WATER || cAt[i] === BUILDING) supply[i] = 0;
    // none in the stair pits and their first metre (swept; the leaf cards would float over the steps)
    for (const h of holes) for (let z = h.z0 - 1; z <= h.z1 + 1; z += MR / 2) for (let x = h.x0 - 1; x <= h.x1 + 1; x += MR / 2) { const i = mi(x, z); if (i >= 0) supply[i] = 0; }
  }
  // wear: desire lines, benches and stands on grass
  {
    const paint = (x, z, rad, v) => {
      for (let b = z - rad - 1; b <= z + rad + 1; b += MR) for (let a = x - rad - 1; a <= x + rad + 1; a += MR) {
        const i = mi(a, b); if (i < 0) continue;
        const f = v * (1 - smooth(rad * 0.5, rad, Math.hypot(a - x, b - z)));
        wear[i] = Math.max(wear[i], f);
      }
    };
    for (const d of R.DESIRE) {
      const on = along(d.pts, 0.5), green = on.filter(q => S.green.has(classAt(q.x, q.z))).length;
      if (green < on.length / 2) console.warn(`detail: desire line from ${d.pts[0]} runs mostly over paving`);
      const xs = d.pts.map(p => p[0]), zs = d.pts.map(p => p[1]), pad = d.w + 1;
      for (let z = Math.min(...zs) - pad; z <= Math.max(...zs) + pad; z += MR) for (let x = Math.min(...xs) - pad; x <= Math.max(...xs) + pad; x += MR) {
        const i = mi(x, z); if (i < 0) continue;
        wear[i] = Math.max(wear[i], d.strength * (1 - smooth(d.w * 0.25, d.w * 0.6, distLine(d.pts, x, z))));
      }
    }
    const P = props.arrays.points;
    for (let i = 0; i < props.meta.points; i++) {
      const k = P[i * 5 + 4], x = P[i * 5], z = P[i * 5 + 2], a = P[i * 5 + 3];
      if (!S.green.has(classAt(x, z))) continue;
      if (k === 1 || k === 6 || k === 7) paint(x + Math.sin(a) * 0.9, z + Math.cos(a) * 0.9, R.WEAR.bench.r, R.WEAR.bench.strength);
      else if (k === 3) paint(x, z, R.WEAR.bike.r, R.WEAR.bike.strength);
    }
  }
  const leaves = new Uint8Array(mnx * mnz), worn = new Uint8Array(mnx * mnz);
  // 32 levels are plenty under the shader's patchy noise, and pack to half the size of 256
  for (let i = 0; i < mnx * mnz; i++) { leaves[i] = Math.round(Math.round(Math.min(1, supply[i]) * 31) * 255 / 31); worn[i] = Math.round(Math.min(1, wear[i]) * 255); }

  const decals = Float32Array.from(out), n = decals.length / 9;
  return {
    arrays: { decals, leaves, wear: worn },
    meta: {
      count: n, tiles: tiles ?? [], mask: { x0: mx0, z0: mz0, res: MR, nx: mnx, nz: mnz, channels: ['leaves', 'wear'] },
      runtime: R.RUNTIME, counts, line: R.LINE,
    },
    summary: `${n} decals (${Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(', ')}), ${Math.round(kerbM)} m of road kerb, ` +
      `leaves from ${fell} trees, mask ${mnx}x${mnz} at ${MR} m`,
  };
}

/**
 * Bake the detail pack from the packs already in `outDir` and add it to the manifest there. Used by the full bake (at
 * its end) and by tools/bake-detail.mjs. `osmRaw` is the Overpass answer (data/cache/osm.json); without it the road
 * covers and gum at bus stops are left out.
 */
export async function writeDetail(outDir, osmRaw, { wearOnly = false } = {}) {
  const { readFileSync, writeFileSync, existsSync } = await import('node:fs');
  const { gunzipSync } = await import('node:zlib');
  const { join, dirname } = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const { decodePack } = await import('../../src/data/pack.js');
  const { Terrain } = await import('../../src/world/terrain.js');
  const { parseOsm } = await import('./osm.mjs');
  const { encodePack, writeGz } = await import('./pack.mjs');
  const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
  const load = f => decodePack(new Uint8Array(gunzipSync(readFileSync(join(outDir, f)))).buffer);
  const path = join(outDir, 'manifest.json'), manifest = JSON.parse(readFileSync(path, 'utf8'));
  const atlasPath = join(ROOT, 'assets', 'textures', 'decals.json');
  if (!existsSync(atlasPath)) { console.warn('detail: no decal atlas (npm run decals), skipped'); return null; }
  const atlas = JSON.parse(readFileSync(atlasPath, 'utf8'));
  const terrain = new Terrain(load(manifest.terrain)), models = load(manifest.models), holes = [];
  for (const m of models.meta.models) for (const h of m.holes) { const xs = h.poly.map(p => p[0]), zs = h.poly.map(p => p[1]); holes.push({ x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), floor: h.floor }); }
  terrain.meshStep = 2; terrain.holes = holes;
  const osm = osmRaw ? parseOsm(osmRaw) : { roads: [], points: [] };
  const d = bakeDetail({ ground: load(manifest.ground), terrain, street: load(manifest.street), trees: load(manifest.trees), props: load(manifest.props),
    manifest, osm, holes, tiles: Object.keys(atlas.tiles) });
  // A checkout without the original Overpass cache can still adjust desire
  // lines without deleting road covers or moving unrelated decals.
  if (wearOnly) {
    const old = load(manifest.detail);
    for (const key of ['x0','z0','nx','nz','res']) {
      if (old.meta.mask[key] !== d.meta.mask[key]) throw Error('Ground extent changed. Run a full detail bake.');
    }
    d.arrays = { ...old.arrays, wear: d.arrays.wear };
    d.meta = old.meta;
    d.summary = 'updated grass wear only';
  }
  const name = 'detail.bin.gz', bytes = writeGz(join(outDir, name), encodePack(d.arrays, d.meta));
  manifest.detail = name;
  manifest.files = manifest.files.filter(f => f.path !== name).concat({ path: name, bytes });
  writeFileSync(path, JSON.stringify(manifest, null, 1));
  return { ...d, bytes };
}
