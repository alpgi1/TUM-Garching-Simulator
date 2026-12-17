// Share exact building frames between the scene, simulation and room server.
const deg = -81.58,
  c = Math.cos((deg * Math.PI) / 180),
  s = Math.sin((deg * Math.PI) / 180);
export const galFrame = {
  deg,
  w: (u, v) => [270.9 + u * c - v * s, -156.1 + u * s + v * c],
  l: (x, z) => [c * (x - 270.9) + s * (z + 156.1), -s * (x - 270.9) + c * (z + 156.1)],
};

export const floorY = -1.94;
export const theta = Math.atan2(29.56, 134.78);
const cx = Math.cos(theta), sx = Math.sin(theta);
export const stationFrame = {
  deg: (theta * 180) / Math.PI,
  w: (x, z) => [258.325 + x * cx - z * sx, -237.53 + x * sx + z * cx],
  l: (x, z) => [cx * (x - 258.325) + sx * (z + 237.53), cx * (z + 237.53) - sx * (x - 258.325)],
};
