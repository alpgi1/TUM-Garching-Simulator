// sun.js: where the sun is over Garching at a given moment.
//
// Low-precision solar position (the usual almanac formulas; good to a fraction of a degree, plenty for lighting).
// Returns the direction towards the sun in world axes (+x east, +y up, +z south).
const RAD = Math.PI / 180;
export const CAMPUS = { lat: 48.2655, lon: 11.6705 };

export function sunPosition(date, lat = CAMPUS.lat, lon = CAMPUS.lon) {
  const d = date.valueOf() / 86400000 - 0.5 + 2440588 - 2451545; // days since J2000.0
  const M = RAD * (357.5291 + 0.98560028 * d); // mean anomaly
  const C = RAD * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  const L = M + C + RAD * 102.9372 + Math.PI; // ecliptic longitude
  const e = RAD * 23.4397; // obliquity
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const ra = Math.atan2(Math.sin(L) * Math.cos(e), Math.cos(L));
  const H = RAD * (280.16 + 360.9856235 * d) + RAD * lon - ra; // hour angle
  const phi = RAD * lat;
  const altitude = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
  const azimuth = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)); // from south, + west
  const c = Math.cos(altitude);
  return { altitude, azimuth, dir: [-Math.sin(azimuth) * c, Math.sin(altitude), Math.cos(azimuth) * c] };
}

/** A Date for a Munich wall-clock time ("2026-10-15", "14:30"), handling summer time. */
export function munichTime(day, hhmm) {
  const [y, m, dd] = day.split('-').map(Number), [h, mi] = hhmm.split(':').map(Number);
  // CET is UTC+1; CEST (last Sunday of March to last Sunday of October) is UTC+2
  const lastSunday = month => { const t = new Date(Date.UTC(y, month + 1, 0)); return t.getUTCDate() - t.getUTCDay(); };
  const ms = Date.UTC(y, m - 1, dd, h, mi);
  const start = Date.UTC(y, 2, lastSunday(2), 1), end = Date.UTC(y, 9, lastSunday(9), 1);
  const offset = ms - 3600e3 >= start && ms - 7200e3 < end ? 2 : 1;
  return new Date(ms - offset * 3600e3);
}
