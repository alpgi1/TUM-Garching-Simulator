// Two diffuse stereo beds, submixed into ambience. No independent oscillator or random events.
// Filter fast ripples from the same wind field the renderer samples. A lull lingers longer than a gust.
export const WIND_VOLUME = 0.6;

export function smoothGust(previous, target, dt) {
  const gust = Math.max(0, Math.min(1, target));
  if (previous == null) return gust;
  return previous + (gust - previous) * -Math.expm1(-dt / (gust > previous ? 0.65 : 1.65));
}

export function breeze(gust, { openness = 1, trees = 0, roof = false, inPit = false } = {}, strength = 1) {
  const exposure = roof ? 0 : inPit ? 0.14 : 1;
  const level = Math.max(0, Math.min(1.5, strength)) * exposure;
  const field = 0.42 + 0.58 * openness;
  const sway = Math.max(0, (gust - 0.22) / 0.78);
  return {
    wind: {
      sound: 'amb.breeze', bus: 'wind', gain: level * field * (0.036 + 0.245 * gust),
      lowpass: 950 + 1650 * gust, fade: 0.36,
    },
    leaves: {
      sound: 'amb.canopy', bus: 'wind', gain: level * trees * 0.175 * sway * sway,
      lowpass: 1850 + 2250 * sway, fade: 0.48,
    },
  };
}
