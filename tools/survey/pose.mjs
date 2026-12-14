// pose.mjs: where a photo was taken from, solved from points whose world position is known (a corner measured in the
// laser data) and their pixel in the photo. With the pose, pixels become world positions again: that is how window
// rows, the lettering and the truss heights of the mechanical engineering building were read (docs/buildings/mw.md).
//
//   const { p, rms } = solve([x, y, z, yaw, shift, f], [[[X, Y, Z], [px, py], weight], ...], cx, cy)
//   project(p, [X, Y, Z], cx, cy)           -> [px, py, distance]
//   onCyl / onY / onWall(p, [px, py], ...)  -> where that pixel lies on a round wall, a floor or a flat wall
//
// p = [x, y, z, yaw, pitch, f]; world +x east, +z south, yaw 0 = north (-z), clockwise
export const project = (p, w, cx, cy) => { const [X, Y, Z, yaw, sh, f] = p, pit = 0, dx = w[0] - X, dy = w[1] - Y, dz = w[2] - Z;
  const sy = Math.sin(yaw), cyw = Math.cos(yaw), sp = Math.sin(pit), cp = Math.cos(pit);
  const r = dx * cyw + dz * sy, h = dx * sy - dz * cyw, d = h * cp + dy * sp, u = dy * cp - h * sp; return [cx + f * r / d, cy + sh * 1000 - f * u / d, d]; };
export const ray = (p, [px, py], cx, cy) => { const [, , , yaw, sh, f] = p, pit = 0, a = (px - cx) / f, b = (cy + sh * 1000 - py) / f, sy = Math.sin(yaw), cyw = Math.cos(yaw), sp = Math.sin(pit), cp = Math.cos(pit);
  const h = cp - b * sp, v = sp + b * cp; return [a * cyw + h * sy, v, a * sy - h * cyw]; };
export function solve(p0, pairs, cx, cy, fix = {}, extra = () => []) {
  let p = [...p0]; for (const k in fix) p[k] = fix[k]; const err = q => [...pairs.flatMap(([w, i, k = 1]) => { const a = project(q, w, cx, cy); return a[2] < 0.5 ? [1e4, 1e4] : [(a[0] - i[0]) * k, (a[1] - i[1]) * k]; }), ...extra(q), ...Object.entries(fix).map(([k, v]) => (q[k] - v) * 1e3)];
  let lam = 1, e = err(p), c = e.reduce((s, v) => s + v * v, 0); const st = [0.01, 0.01, 0.01, 1e-4, 1e-4, 0.1];
  for (let it = 0; it < 400; it++) { const J = p.map((_, j) => { const q = [...p]; q[j] += st[j]; const d = err(q); return d.map((v, i) => (v - e[i]) / st[j]); });
    const n = p.length, A = Array.from({ length: n }, (_, i) => Array.from({ length: n + 1 }, (_, j) => j < n ? J[i].reduce((s, v, k) => s + v * J[j][k], 0) : -J[i].reduce((s, v, k) => s + v * e[k], 0)));
    for (let i = 0; i < n; i++) A[i][i] *= 1 + lam; for (let i = 0; i < n; i++) { let q = i; for (let k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[q][i])) q = k; [A[i], A[q]] = [A[q], A[i]]; for (let k = 0; k < n; k++) if (k !== i) { const m = A[k][i] / A[i][i]; for (let j = i; j <= n; j++) A[k][j] -= m * A[i][j]; } }
    const q = p.map((v, i) => v + A[i][n] / A[i][i]), ee = err(q), cc = ee.reduce((s, v) => s + v * v, 0); if (cc < c) { p = q; e = ee; c = cc; lam = Math.max(lam / 4, 1e-7); } else lam *= 5; if (lam > 1e9) break; }
  return { p, rms: Math.sqrt(c / pairs.length) }; }
/** where a pixel's ray meets the vertical cylinder (nearest) */
export const onCyl = (p, px, cx, cy, C, R) => { const d = ray(p, px, cx, cy), ox = p[0] - C[0], oz = p[2] - C[1], a = d[0] ** 2 + d[2] ** 2, b = ox * d[0] + oz * d[2], c = ox * ox + oz * oz - R * R, D = b * b - a * c; if (D < 0) return null; const t = (-b - Math.sqrt(D)) / a; const x = p[0] + d[0] * t, z = p[2] + d[2] * t; return { x, z, y: p[1] + d[1] * t, deg: (Math.atan2(x - C[0], -(z - C[1])) * 180 / Math.PI + 360) % 360, t }; };
export const onY = (p, px, cx, cy, y) => { const d = ray(p, px, cx, cy), t = (y - p[1]) / d[1]; return [p[0] + d[0] * t, p[2] + d[2] * t]; };
/** where a pixel's ray meets the vertical plane through a, b: distance along a->b and height */
export const onWall = (p, px, cx, cy, a, b) => { const d = ray(p, px, cx, cy), L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = -uz, nz = ux; const t = ((a[0] - p[0]) * nx + (a[1] - p[2]) * nz) / (d[0] * nx + d[2] * nz); return [((p[0] + d[0] * t - a[0]) * ux + (p[2] + d[2] * t - a[1]) * uz), p[1] + d[1] * t]; };
