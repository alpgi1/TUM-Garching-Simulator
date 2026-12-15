// map.mjs: checks the in-app map in Node, without a browser, on the baked packs.
//
//   node tools/check/map.mjs [paint] [labels] [places] [teleport] [unstuck] [share] [--debug] [--runs 500] [--seed 1]
//
//   paint      the campus at 1 px/m, the U6 forecourt at 3 px/m and the minimap at the spawn (180 m) as .snaps/map-*.png,
//              painted by the same code as the browser (src/ui/map/paint.js, vectors.js; the vectors as SVG through sharp).
//              --debug adds the place zones, door spots and label boxes.
//   labels     places labels and street names at 1, 2 and 4 px/m over the whole campus: none may overlap, and at 1 px/m
//              no tier-1 place may be left out
//   places     every place has a zone that holds its point; a place's buildings are no canopies unless a canopy is its only
//              building; the Atom-Ei has exactly one building; at every door spot the place card names its place
//   teleport   the spot of every place: free, within 40 m of its door spot, not indoors, not in a stair pit, and the walker
//              can walk away from it
//   unstuck    the walker dropped at bad spots (inside buildings, in stair pits, in water) gets out with unstuck()
//   share      share links: written and read back for random positions, within 0.1 m and 1 degree
import { mkdirSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { decodePack } from '../../src/data/pack.js';
import { createPainter } from '../../src/ui/map/paint.js';
import { MapData, MapView, drawVectors, placeLabels, placeStreets, symbolsIn, drawArrow, BLUE } from '../../src/ui/map/vectors.js';
import { SvgContext, parseFont } from '../../src/ui/map/svg.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), PACK = join(ROOT, 'data', 'pack'), SNAPS = join(ROOT, '.snaps');
const sharp = createRequire(import.meta.url)('sharp');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : +args[i + 1]; };
const tests = args.filter((a, i) => !a.startsWith('--') && !(i && args[i - 1].startsWith('--') && !['--debug'].includes(args[i - 1])));
const want = t => !tests.length || tests.includes(t);
const debug = args.includes('--debug');
const fails = [];
const fail = (test, what) => { fails.push(`${test}: ${what}`); };

const load = f => decodePack(new Uint8Array(gunzipSync(readFileSync(join(PACK, f)))).buffer);
const json = f => JSON.parse(gunzipSync(readFileSync(join(PACK, f))).toString());
const manifest = JSON.parse(readFileSync(join(PACK, 'manifest.json'), 'utf8'));
if (!manifest.map) throw new Error('no map.json.gz in the pack: run npm run bake');
const info = json(manifest.buildings.info), mapJson = json(manifest.map);
const data = new MapData({ manifest, buildings: info.buildings, map: mapJson });

// ------------------------------------------------------------------ text widths, measured with the font the SVG uses

const FAMILY = 'Inter';
const widths = new Map();
async function premeasure(texts) {
  for (const [text, css] of texts) {
    const key = `${css}|${text}`;
    if (widths.has(key)) continue;
    const f = parseFont(css), markup = `<span font_family="${FAMILY}" weight="${f.weight}" style="${f.style}" size="${Math.round(f.size * 1024)}">${text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span>`;
    const { info: i } = await sharp({ text: { text: markup, dpi: 72, rgba: true } }).png().toBuffer({ resolveWithObject: true });
    widths.set(key, i.width);
  }
}
/** measure() for the placer: the widths measured above; a text it has not seen is measured on the next pass. */
const missing = [];
const measure = (text, css) => { const w = widths.get(`${css}|${text}`); if (w === undefined) { missing.push([text, css]); return text.length * parseFont(css).size * 0.6; } return w; };
/** Run fn until it asks for no new widths (it is called again once the missing ones are measured). */
async function measured(fn) {
  for (let pass = 0; pass < 4; pass++) {
    missing.length = 0;
    const out = fn();
    if (!missing.length) return out;
    await premeasure(missing.splice(0));
  }
  return fn();
}

// ------------------------------------------------------------------ paint

const painter = createPainter(load(manifest.ground), load(manifest.trees));

/** A north-up view as a PNG: the base, the vectors, a player arrow, and with --debug the zones, doors and label boxes. */
async function render(name, view, { player = null, circle = false } = {}) {
  const t0 = performance.now();
  const [x0, z0] = view.toWorld(0, 0);
  const base = painter.paint(x0, z0, view.w, view.h, view.ppm);
  const t1 = performance.now();
  const inside = circle ? b => [[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1]].every(([x, y]) => Math.hypot(x - view.w / 2, y - view.h / 2) < view.w / 2 - 3)
    : b => b.x0 > 2 && b.y0 > 2 && b.x1 < view.w - 2 && b.y1 < view.h - 2;
  const obstacles = player ? [{ x0: view.w / 2 - 10, y0: view.h / 2 - 10, x1: view.w / 2 + 10, y1: view.h / 2 + 10 }] : [];
  const out = await measured(() => {
    const ctx = new SvgContext(view.w, view.h, { measure, family: FAMILY });
    const res = drawVectors(ctx, view, data, { family: FAMILY, measure, obstacles, inside });
    return { ctx, res };
  });
  const { ctx, res } = out;
  if (player) drawArrow(ctx, view.sx(player.x, player.z), view.sy(player.x, player.z), player.yaw);
  if (debug) {
    ctx.lineWidth = 1.2;
    for (const p of data.places) {
      ctx.strokeStyle = p.tier === 1 ? '#c0392b' : '#8e44ad'; ctx.globalAlpha = 0.8;
      ctx.beginPath(); for (const r of p.zone.rings) { r.forEach(([x, z], i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, view.sx(x, z), view.sy(x, z))); ctx.closePath(); } ctx.stroke();
      if (p.door) {
        const [x, z, yaw] = p.door, sx = view.sx(x, z), sy = view.sy(x, z);
        ctx.fillStyle = '#e67e22'; ctx.beginPath(); ctx.arc(sx, sy, 3, 0, Math.PI * 2); ctx.fill();
        if (yaw !== null) { ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.sin(yaw * Math.PI / 180) * 10, sy - Math.cos(yaw * Math.PI / 180) * 10); ctx.strokeStyle = '#e67e22'; ctx.stroke(); }
      }
    }
    ctx.globalAlpha = 1;
  }
  const svg = ctx.toString(), t2 = performance.now();
  let img = sharp(Buffer.from(base.buffer), { raw: { width: view.w, height: view.h, channels: 4 } }).composite([{ input: Buffer.from(svg) }]);
  if (circle) {
    const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${view.w}" height="${view.h}"><circle cx="${view.w / 2}" cy="${view.h / 2}" r="${view.w / 2}" fill="#fff"/></svg>`);
    img = sharp(await img.png().toBuffer()).composite([{ input: mask, blend: 'dest-in' }]);
  }
  mkdirSync(SNAPS, { recursive: true });
  await img.png().toFile(join(SNAPS, `${name}.png`));
  console.log(`${name}: ${view.w}x${view.h} px at ${+view.ppm.toFixed(2)} px/m, base ${(t1 - t0).toFixed(0)} ms, vectors ${(t2 - t1).toFixed(0)} ms, ${res.placed.length} labels (${res.dropped.length} left out: ${res.dropped.map(p => p.id).join(' ') || '-'}), ${res.streets.length} street names`);
  return res;
}

if (want('paint')) {
  const b = data.box, c = manifest.campus;
  // the campus with a little of its surroundings, as the full map shows it zoomed out
  await render('map-campus', new MapView({ cx: (c.x0 + c.x1) / 2, cz: (c.z0 + c.z1) / 2, ppm: 1, w: Math.round(c.x1 - c.x0 + 80), h: Math.round(c.z1 - c.z0 + 80) }));
  await render('map-u6-forecourt', new MapView({ cx: 240, cz: -270, ppm: 3, w: 1080, h: 900 }));
  const s = manifest.spawn.at;
  await render('map-minimap-spawn', new MapView({ cx: s[0], cz: s[1], ppm: 352 / 180, w: 352, h: 352 }), { player: { x: s[0], z: s[1], yaw: manifest.spawn.yaw * Math.PI / 180 }, circle: true });
  if (debug) await render('map-whole', new MapView({ cx: (b.x0 + b.x1) / 2, cz: (b.z0 + b.z1) / 2, ppm: 1, w: Math.round(b.x1 - b.x0), h: Math.round(b.z1 - b.z0) }));
}

// ------------------------------------------------------------------ labels

if (want('labels')) {
  const c = manifest.campus;
  const check = (name, view) => {
    const inside = b => b.x0 > 2 && b.y0 > 2 && b.x1 < view.w - 2 && b.y1 < view.h - 2;
    const symbols = symbolsIn(view, data), blocks = symbols.map(s => s.box);
    const { placed, dropped } = placeLabels(view, data, measure, { family: FAMILY, obstacles: blocks, inside });
    const streets = view.ppm >= 1.5 ? placeStreets(view, data, measure, { family: FAMILY, taken: [...blocks, ...placed.map(l => l.box)], inside }) : [];
    // checked again here, independently of the placer: label boxes against each other, the symbols and the street names
    const overlap = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) if (overlap(placed[i].box, placed[j].box)) fail('labels', `${name}: ${placed[i].id} overlaps ${placed[j].id}`);
      for (const s of symbols) if (overlap(placed[i].box, s.box)) fail('labels', `${name}: ${placed[i].id} covers a ${s.kind} symbol`);
      for (const s of streets) {
        const xs = s.poly.map(p => p[0]), ys = s.poly.map(p => p[1]);
        if (overlap(placed[i].box, { x0: Math.min(...xs) + 3, y0: Math.min(...ys) + 3, x1: Math.max(...xs) - 3, y1: Math.max(...ys) - 3 }) && sat(placed[i].box, s.poly)) fail('labels', `${name}: ${placed[i].id} overlaps ${s.name}`);
      }
    }
    for (let i = 0; i < streets.length; i++) for (let j = i + 1; j < streets.length; j++) if (satPolys(shrink(streets[i].poly), shrink(streets[j].poly))) fail('labels', `${name}: ${streets[i].name} overlaps ${streets[j].name}`);
    return { placed, dropped, streets };
  };
  const shrink = P => { const cx = P.reduce((a, p) => a + p[0], 0) / 4, cy = P.reduce((a, p) => a + p[1], 0) / 4; return P.map(([x, y]) => [x + Math.sign(cx - x) * 2.9, y + Math.sign(cy - y) * 2.9]); };
  const satPolys = (P, Q) => {
    for (const poly of [P, Q]) for (let i = 0; i < poly.length; i++) {
      const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length], nx = ay - by, ny = bx - ax;
      const pr = R => R.map(([x, y]) => x * nx + y * ny);
      if (Math.max(...pr(P)) <= Math.min(...pr(Q)) || Math.max(...pr(Q)) <= Math.min(...pr(P))) return false;
    }
    return true;
  };
  const sat = (b, P) => satPolys([[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]], shrink(P));
  for (const ppm of [1, 2, 4]) {
    let n = 0, labels = 0, streets = 0;
    const W = 1600, H = 1000;
    // at 1 px/m the whole campus in one view (the full map zoomed out on a large screen); closer, screens side by side
    const views = ppm === 1 ? [new MapView({ cx: (c.x0 + c.x1) / 2, cz: (c.z0 + c.z1) / 2, ppm, w: Math.round(c.x1 - c.x0 + 80), h: Math.round(c.z1 - c.z0 + 80) })] : [];
    if (ppm > 1) for (let x = c.x0 + W / ppm / 2; x < c.x1 + W / ppm / 2; x += W / ppm * 0.8) for (let z = c.z0 + H / ppm / 2; z < c.z1 + H / ppm / 2; z += H / ppm * 0.8) views.push(new MapView({ cx: x, cz: z, ppm, w: W, h: H }));
    for (const v of views) {
      const r = await measured(() => { const f = fails.length; const out = check(`${ppm} px/m at ${v.cx.toFixed(0)},${v.cz.toFixed(0)}`, v); if (missing.length) fails.length = f; return out; });
      n++; labels += r.placed.length; streets += r.streets.length;
      if (ppm === 1) for (const p of r.dropped.filter(p => p.tier === 1)) fail('labels', `tier-1 place ${p.id} left out at 1 px/m`);
      if (ppm === 1) console.log(`labels at 1 px/m: ${r.placed.length} placed, left out: ${r.dropped.map(p => `${p.id} (tier ${p.tier})`).join(', ') || 'none'}`);
    }
    console.log(`labels at ${ppm} px/m: ${n} views, ${labels} labels, ${streets} street names`);
  }
}

// ------------------------------------------------------------------ places

if (want('places')) {
  const inRing = (r, x, z) => { let k = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) k = !k; } return k; };
  for (const p of manifest.places) {
    const z = mapJson.zones[p.id];
    if (!z?.rings.length) { fail('places', `${p.id} has no zone`); continue; }
    if (!z.rings.some(r => inRing(r, p.x, p.z))) fail('places', `${p.id}: its point is outside its zone`);
    const bs = p.bids.map(i => info.buildings[i]), canopies = bs.filter(b => b.canopy);
    if (canopies.length && bs.length > 1) fail('places', `${p.id} spreads over ${canopies.length} canopies`);
    if (!p.door) fail('places', `${p.id} has no door spot`);
    // the place card at the teleport spot names the place (the U6 station's spot is exit B's)
    const here = p.door && data.placeAt(p.door[0], p.door[1]);
    if (p.door && here?.id !== p.id && !(p.id === 'u6' && here?.id === 'u6-b')) fail('places', `${p.id}: its door spot reads as ${here?.id ?? 'nowhere'}`);
  }
  const egg = manifest.places.find(p => p.id === 'atom-ei');
  if (egg.bids.length !== 1) fail('places', `atom-ei has ${egg.bids.length} buildings`);
  const named = info.buildings.filter(b => b.name && /Atom-Ei/.test(b.name));
  if (named.length !== 1) fail('places', `${named.length} buildings are called Atom-Ei`);
  console.log(`places: ${manifest.places.length} zones, atom-ei: ${egg.bids.length} building (${(info.buildings[egg.bids[0]].height - info.buildings[egg.bids[0]].ground).toFixed(1)} m, ${info.buildings[egg.bids[0]].area} m²)`);
}

// ------------------------------------------------------------------ the walker: teleport and unstuck

if (want('teleport') || want('unstuck')) {
  const { loadWorld } = await import('./world.mjs');
  const { Body } = await import('../../src/player/body.js');
  const { SafeTrail, wrongSpot, inPit } = await import('../../src/player/safe.js');
  const { world, terrain, holes } = loadWorld();
  const inHole = (x, z) => holes.some(o => x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1);
  /** Whether the body can walk away: eight directions for a second each (as in walk.mjs). */
  const free = b => {
    const keep = b.pos.clone(), yaw = b.yaw;
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2;
      b.place(keep.x, keep.y, keep.z, yaw);
      for (let i = 0; i < 60; i++) b.update(1 / 60, { x: Math.sin(a), z: -Math.cos(a), run: false, jump: false });
      if (Math.hypot(b.pos.x - keep.x, b.pos.z - keep.z) > 0.3) { b.place(keep.x, keep.y, keep.z, yaw); return true; }
    }
    b.place(keep.x, keep.y, keep.z, yaw);
    return false;
  };

  if (want('teleport')) {
    // as Player.place does it: the nearest free spot that is not in a stair pit
    const spotAt = (x, z) => world.freeSpot(x, z, 0.3, 1.8, (px, py, pz) => !inPit(world, px, pz));
    const test = (what, x, z, far) => {
      const s = spotAt(x, z), d = Math.hypot(s.x - x, s.z - z), b = new Body(world);
      b.place(s.x, world.support(s.x, s.z, s.y + 0.4), s.z);
      const bad = d > far ? `${d.toFixed(1)} m away` : world.indoors(s.x, s.y + 0.9, s.z) ? 'indoors' : inHole(s.x, s.z) ? 'in a stair pit' : wrongSpot(world, b) ?? (free(b) ? null : 'cannot walk away');
      if (bad) fail('teleport', `${what}: ${bad} at (${s.x.toFixed(1)}, ${s.z.toFixed(1)})`);
      return d;
    };
    let worst = 0;
    for (const p of manifest.places) {
      const [dx, dz] = p.door ?? [p.x, p.z];
      worst = Math.max(worst, test(p.id, dx, dz, 40));
    }
    // spots clicked anywhere on the campus map (roofs, water, pits included)
    let rand = 7;
    const random = () => ((rand = (rand * 1664525 + 1013904223) >>> 0) / 2 ** 32);
    const c = manifest.campus, clicks = opt('--clicks', 300);
    let far = 0;
    for (let k = 0; k < clicks; k++) {
      const x = c.x0 + random() * (c.x1 - c.x0), z = c.z0 + random() * (c.z1 - c.z0);
      far = Math.max(far, test(`a click at (${x.toFixed(1)}, ${z.toFixed(1)})`, x, z, 120));
    }
    console.log(`teleport: ${manifest.places.length} places, the farthest free spot ${worst.toFixed(1)} m from its door spot; ${clicks} clicks on the map, the farthest ${far.toFixed(1)} m away`);
  }

  if (want('unstuck')) {
    let rand = opt('--seed', 1) >>> 0 || 1;
    const random = () => ((rand = (rand * 1664525 + 1013904223) >>> 0) / 2 ** 32);
    const runs = opt('--runs', 500);
    // bad spots: inside buildings (a point in a footprint), in stair pits, in water
    const solid = info.buildings.filter(b => !b.canopy && b.foot.length && b.area > 60);
    const c = manifest.campus;
    const waterAt = () => { for (let k = 0; k < 2000; k++) { const x = c.x0 + random() * (c.x1 - c.x0), z = c.z0 + random() * (c.z1 - c.z0); if (world.isWater(x, z)) return [x, z]; } return null; };
    let n = 0, ms = 0, viaTrail = 0;
    const kinds = { building: 0, pit: 0, water: 0 };
    for (let r = 0; r < runs; r++) {
      const kind = r % 5 < 3 ? 'building' : r % 5 === 3 ? 'pit' : 'water';
      let x, z;
      if (kind === 'building') {
        const b = solid[Math.floor(random() * solid.length)], ring = b.foot[0][0];
        const xs = ring.map(q => q[0]), zs = ring.map(q => q[1]);
        for (let k = 0; k < 50; k++) { x = Math.min(...xs) + random() * (Math.max(...xs) - Math.min(...xs)); z = Math.min(...zs) + random() * (Math.max(...zs) - Math.min(...zs)); if (world.isInside(x, z)) break; }
      } else if (kind === 'pit') {
        const h = holes[Math.floor(random() * holes.length)];
        x = h.x0 + random() * (h.x1 - h.x0); z = h.z0 + random() * (h.z1 - h.z0);
      } else { const w = waterAt(); if (!w) continue; [x, z] = w; }
      kinds[kind]++;
      // half of the runs have walked about first, so unstuck has a trail of safe spots to go back to
      const b = new Body(world), trail = new SafeTrail(world, holes);
      if (r % 2) {
        const s = world.freeSpot(x + (random() - 0.5) * 60, z + (random() - 0.5) * 60);
        b.place(s.x, s.y, s.z, random() * 6.28);
        let a = random() * 6.28;
        for (let t = 0; t < 8; t += 1 / 60) { if (Math.round(t * 60) % 90 === 0) a += (random() - 0.5) * 2; b.update(1 / 60, { x: Math.sin(a), z: -Math.cos(a), run: true, jump: false }); trail.update(1 / 60, b); }
      }
      b.place(x, kind === 'pit' ? terrain.surfaceAt(x, z) : world.support(x, z, terrain.surfaceAt(x, z) + 0.3), z, 0);
      const t0 = performance.now(), spot = trail.unstuck(b);
      ms += performance.now() - t0;
      if (spot.from === 'trail') viaTrail++;
      b.place(spot.x, spot.y, spot.z, spot.yaw ?? b.yaw);
      const bad = wrongSpot(world, b) ?? (inHole(b.pos.x, b.pos.z) ? 'in a stair pit' : null) ?? (free(b) ? null : 'cannot walk away');
      if (bad) fail('unstuck', `from ${kind} at (${x.toFixed(1)}, ${z.toFixed(1)}): ${bad} at (${b.pos.x.toFixed(1)}, ${b.pos.z.toFixed(1)})`);
      n++;
    }
    console.log(`unstuck: ${n} bad spots (${Object.entries(kinds).map(([k, v]) => `${v} ${k}`).join(', ')}), ${viaTrail} back along the trail, the rest by freeSpot; ${(ms / n).toFixed(1)} ms each`);
  }
}

// ------------------------------------------------------------------ share links

if (want('share')) {
  const { shareLink, readLink } = await import('../../src/ui/share.js');
  let rand = 7;
  const random = () => ((rand = (rand * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const c = manifest.campus;
  let worstD = 0, worstA = 0;
  for (let i = 0; i < 1000; i++) {
    const at = { x: c.x0 + random() * (c.x1 - c.x0), z: c.z0 + random() * (c.z1 - c.z0), yaw: (random() - 0.5) * 720, pitch: (random() - 0.5) * 80 };
    const extra = i % 3 ? {} : { t: '14:30', d: '2026-06-21' };
    const url = shareLink('https://example.org/sim/?debug&quality=fixed', { at, ...extra });
    const back = readLink(new URL(url).searchParams);
    const da = Math.abs(((back.at.yaw - at.yaw) % 360 + 540) % 360 - 180);
    worstD = Math.max(worstD, Math.hypot(back.at.x - at.x, back.at.z - at.z)); worstA = Math.max(worstA, da, Math.abs(back.at.pitch - at.pitch));
    if (extra.t && (back.t !== extra.t || back.d !== extra.d)) fail('share', `time lost in ${url}`);
    if (new URL(url).searchParams.has('debug')) fail('share', 'debug options kept in a share link');
  }
  const p = readLink(new URL(shareLink('https://example.org/', { place: 'mensa' })).searchParams);
  if (p.place !== 'mensa') fail('share', 'place link does not round-trip');
  if (worstD > 0.0501 * Math.SQRT2 + 1e-9 || worstA > 0.5 + 1e-9) fail('share', `round trip off by ${worstD.toFixed(3)} m, ${worstA.toFixed(2)} degrees`);
  console.log(`share: 1000 links, off by at most ${worstD.toFixed(3)} m and ${worstA.toFixed(2)} degrees; ?p=mensa round-trips`);
}

console.log(fails.length ? `\n${fails.length} problems:\n${fails.slice(0, 60).join('\n')}` : '\nno problems');
process.exitCode = fails.length ? 1 : 0;
