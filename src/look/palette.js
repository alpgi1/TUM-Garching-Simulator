// palette.js: the "Föhn day" colours. One place to tune the look.
// Hex values are sRGB; THREE.Color converts them to linear when they are set.
import * as THREE from 'three';

export const PALETTE = {
  skyZenith: '#3f7fc4',
  skyHorizon: '#d6e6ef',
  alps: '#9fb3c8',
  concrete: '#ddd8ce',
  aluminium: '#b8bfc5',
  glass: '#3b5368',
  lawn: '#8ba359',
  foliage: '#4e6e3c',
  paving: '#cfcac0',
  asphalt: '#9f9d98',
  terracotta: '#c2553b',
  tumBlue: '#3070b3',
  signYellow: '#f2c230',
};

// Ground-cover classes, in the order tools/bake/ground.mjs writes them.
export const GROUND = [
  ['field', '#a5a467'], ['lawn', PALETTE.lawn], ['meadow', '#97ab5c'], ['wood', '#4c6638'],
  ['paving', PALETTE.paving], ['asphalt', PALETTE.asphalt], ['path', '#bdb9b0'], ['parking', '#a6a49e'],
  ['pitch', '#6f9c47'], ['water', '#5b87a6'], ['gravel', '#cbc1aa'], ['building', '#b7b2a8'],
  ['rail', '#8b8276'], ['tartan', PALETTE.terracotta], ['dirt', '#a28c6b'], ['scrub', '#5f7b44'],
  ['sett', '#a8a6a0'], ['slab', '#cdc9c0'], ['redpaver', '#b4705a'], ['darkpaver', '#8b7f7d'],
  // appended: new classes go at the end, so packs baked before them stay valid
  ['darksett', '#636462'], ['greypaver', '#acaaa4'],
];

// Facade base colours, picked per building by style and a hash.
export const WALLS = ['#ddd8ce', '#e9e5dc', '#c9c4ba', '#b8bfc5', '#d8cdb8', '#a9aeb2', '#e4ddd0', '#8f969c'];

export const color = hex => new THREE.Color(hex);
export const colors = list => list.map(h => new THREE.Color(h));

// ---------------------------------------------------------------- look A (?look=maket): tone families (backlog L3)
//
// Every colour of a surface is pulled towards the hue and saturation of the family it belongs to, keeping its own
// lightness, so the ~300 hand-picked colours of the models, the wall colours and the ground read as a few designed
// tones: warm concrete and render, cool aluminium and glass, the TUM blue, two greens, the red of tiles and brick, and
// weathered timber. Strong signal colours (yellow, orange) and near-blacks keep their own.
export const FAMILIES = {
  warm: '#d6cfc2',        // concrete, render, plaster, stone, gravel, paving
  cool: '#a9b3bc',        // aluminium, steel, glass frames, grey panels
  blue: '#3070b3',        // TUM blue
  green: '#8fa46f',       // lawns, meadows, sedum roofs
  darkGreen: '#566f45',   // woods, scrub, hedges
  red: '#bf5b42',         // terracotta, brick, tartan, the red of Buren's bars
  timber: '#b09a7e',      // weathered wood
};

const _hsl = {}, _f = {};
const familyOf = (h, s, l) => {
  const deg = h * 360;
  if (l < 0.1 || l > 0.97) return null;                                     // near-black and near-white keep their own
  if (s < 0.2) return deg > 160 && deg < 265 && s > 0.04 ? 'cool' : 'warm';
  if (deg >= 185 && deg < 250) return 'blue';
  if (deg >= 65 && deg < 170) return l > 0.36 ? 'green' : 'darkGreen';
  if (deg < 22 || deg >= 335) return 'red';
  if (deg >= 22 && deg < 48 && s < 0.45) return 'timber';
  return null;                                                              // yellows, oranges, purples: signals
};

/** A colour pulled towards its tone family (pull 0 = itself, 1 = the family's hue and saturation). */
export function familyColor(hex, pull = 0.6) {
  const c = new THREE.Color(hex);
  c.getHSL(_hsl, THREE.SRGBColorSpace);
  const fam = familyOf(_hsl.h, _hsl.s, _hsl.l);
  if (!fam) return c;
  new THREE.Color(FAMILIES[fam]).getHSL(_f, THREE.SRGBColorSpace);
  let dh = _f.h - _hsl.h;
  if (dh > 0.5) dh -= 1; else if (dh < -0.5) dh += 1;
  // a grey's own hue means nothing (and swings wildly): it takes the family's hue and only a hint of its colour
  const grey = _hsl.s < 0.08;
  const h = grey ? _f.h : (_hsl.h + dh * pull + 1) % 1, s = _hsl.s + (_f.s - _hsl.s) * pull * (grey ? 0.5 : 1);
  // lightness keeps its own value; mid tones are drawn a little to the family's, so its members stay related
  const mid = Math.min(Math.max((_hsl.l - 0.25) / 0.15, 0), 1) * Math.min(Math.max((0.92 - _hsl.l) / 0.1, 0), 1);
  const l = _hsl.l + (_f.l - _hsl.l) * pull * 0.2 * mid;
  return c.setHSL(h, s, l, THREE.SRGBColorSpace);
}
