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
