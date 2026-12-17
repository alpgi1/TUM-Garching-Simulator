// Canonical race geometry, shared by the browser and the room server.
// Coordinates are metres, angles clockwise from north (-z), in radians.
// Keep this module independent of Three, the DOM and the asset pack.
export const courses = {
  foot: {
    title: 'U6 → MW 2001',
    seconds: 90,
    start: { x: 257, y: 5.09, z: -267.5, yaw: Math.atan2(-13, 2.5) },
    points: [
      { x: 244, y: 5.03, z: -270, r: 4.25, label: 'Cross the plaza' },
      { x: 219, y: 5.97, z: -275, r: 3.65, label: 'MW courtyard' },
      { x: 205, y: 5.85, z: -275.55, r: 2.45, label: 'Open glass doors' },
      { x: 198.4, y: 6.01, z: -275.55, r: 2.15, label: 'Faculty Street' },
      { x: 189.75, y: 6.01, z: -273.05, r: 1.75, label: 'MW 2001 lift' },
    ],
  },
  bike: {
    title: 'Boltzmannstraße sprint',
    seconds: 90,
    start: { x: 258.355, y: 4.93, z: -365.688, yaw: (-171.45 * Math.PI) / 180 },
    points: [
      { x: 253.895, y: 5.14, z: -336.022, r: 3.1, label: 'Southbound · 30 m' },
      { x: 249.435, y: 5.33, z: -306.355, r: 3.1, label: 'On the path · 60 m' },
      { x: 244.975, y: 5.19, z: -276.688, r: 3.1, label: 'U6 plaza · 90 m' },
      { x: 240.515, y: 4.84, z: -247.022, r: 3.1, label: 'Final stretch · 120 m' },
      { x: 236.054, y: 4.95, z: -217.355, r: 3.1, label: 'Finish · 150 m' },
    ],
  },
};

// Alternate sides for the first pair and fill in between for bigger
// groups. Riders are non-solid. Everyone starts level, on the same path.
export function gridSpot(kind, slot = 0) {
  const { x, y, z, yaw } = courses[kind].start;
  const lane = (slot & 7) >> 1;
  const width = kind === 'bike' ? [0.61, 1.21, 0.3, 0.91] : [0.44, 1.25, 2.07, 2.89];
  const d = (slot & 1 ? 1 : -1) * width[lane];
  return { x: x + Math.cos(yaw) * d, y, z: z + Math.sin(yaw) * d, yaw };
}
