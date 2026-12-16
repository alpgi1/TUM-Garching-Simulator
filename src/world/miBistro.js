// Rounded south-frame controls. The mapped room and gallery edges are documented
// in docs/buildings/mi.md. Door width is a modelling choice for two-way traffic.
export const BISTRO = { west: -0.92, east: 11.6, front: 6.55, back: 11.67, door: 6.33, clear: 1.86, side: 9.63 };
export const SOUTH_BAY = { west: -15, east: 16, rail: 3.67, wall: 6.57 };
export const inBistro = (u, width) => u + width / 2 > BISTRO.west && u - width / 2 < BISTRO.east;
