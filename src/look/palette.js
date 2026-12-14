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
  lawn: '#86a94f',
  foliage: '#4e6e3c',
  paving: '#cfcac0',
  asphalt: '#8e9196',
  terracotta: '#c2553b',
  tumBlue: '#3070b3',
  signYellow: '#f2c230',
};

// Ground-cover classes, in the order tools/bake/ground.mjs writes them.
export const GROUND = [
  ['field', '#a5a467'], ['lawn', PALETTE.lawn], ['meadow', '#97ab5c'], ['wood', '#4c6638'],
  ['paving', PALETTE.paving], ['asphalt', PALETTE.asphalt], ['path', '#c6beaf'], ['parking', '#9c9ea2'],
  ['pitch', '#6f9c47'], ['water', '#5b87a6'], ['gravel', '#cbc1aa'], ['building', '#b7b2a8'],
  ['rail', '#8b8276'], ['tartan', PALETTE.terracotta], ['dirt', '#a28c6b'], ['scrub', '#5f7b44'],
];

// Facade base colours, picked per building by style and a hash.
export const WALLS = ['#ddd8ce', '#e9e5dc', '#c9c4ba', '#b8bfc5', '#d8cdb8', '#a9aeb2', '#e4ddd0', '#8f969c'];

export const color = hex => new THREE.Color(hex);
export const colors = list => list.map(h => new THREE.Color(h));
