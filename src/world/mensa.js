// Both the pack and the people use the measured table and stair positions.
export const O = [242.522, -603.863],
  deg = 8,
  A = (deg * Math.PI) / 180,
  C = Math.cos(A),
  S = Math.sin(A);
export const W = (u, v) => [O[0] + u * C - v * S, O[1] + u * S + v * C];
export const canteen = { deg, w: W, l: (x, z) => [(x - O[0]) * C + (z - O[1]) * S, -(x - O[0]) * S + (z - O[1]) * C] };
export const floor = 4.8,
  upper = 8.15,
  bay = 75.6 / 29;
export const flight = { west: 47.08, east: 52.14, foot: 52.1, top: 33.9, n: 22 };
export const ROUND = [
  [22.7, 54.0, 4.52],
  [24.9, 49.9, 4.48],
  [23.7, 44.2, 4.51],
  [28.2, 51.6, 4.5],
  [32.4, 49.6, 4.51],
  [34.8, 44.3, 4.59],
  [36.7, 37.0, 4.66],
  [36.2, 53.7, 4.63],
  [29.4, 41.4, 4.55],
  [28.6, 55.4, 4.5],
  [32.4, 54.6, 4.5],
  [36.6, 47.8, 4.61],
  [25.4, 57.6, 4.53],
];
export const LONG = [
  [55.1, 4.69],
  [53.1, 4.7],
  [51.1, 4.7],
  [48.6, 4.7],
  [46.6, 4.71],
  [44.2, 4.73],
  [42.2, 4.74],
  [39.8, 4.73],
  [37.8, 4.71],
  [35.4, 4.74],
];
