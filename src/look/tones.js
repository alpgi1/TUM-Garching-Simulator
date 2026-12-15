// tones.js: look A's palette presets (?look=maket&tone=sunny|clean). One place for every colour decision of the look,
// read once at load: the light (ramp and ambient), the tone families, the sky and the grade.
//
//   sunny  (default) a warm sun against cool, luminous shade: sunlit faces clean warm white to light cream, shade a
//          light saturated sky blue, fresh saturated greens, a deep clear blue sky; brighter and more colourful than
//          today's look
//   clean  the same light, calmer: whiter sun, softer blue shade, colours pulled further to a few tones
//
// All colours are linear (as the light works in them) except the families, which are sRGB hex like the palette.
const q = new URLSearchParams(globalThis.location?.search ?? '');

export const TONES = {
  sunny: {
    // ramp stops [x, [r, g, b]]: x = half-Lambert times shadow (0.5 side-on); a warm terminator, a cream lit side
    ramp: [
      [0.00, [0, 0, 0]], [0.40, [0, 0, 0]], [0.46, [0.10, 0.05, 0.02]], [0.52, [0.42, 0.26, 0.13]],
      [0.60, [0.72, 0.60, 0.45]], [0.72, [0.92, 0.86, 0.75]], [0.85, [1.03, 0.98, 0.89]], [1.00, [1.10, 1.05, 0.96]],
    ],
    banded: [
      [0.00, [0, 0, 0]], [0.43, [0, 0, 0]], [0.47, [0.50, 0.38, 0.26]], [0.64, [0.58, 0.47, 0.35]],
      [0.68, [1.03, 0.98, 0.89]], [1.00, [1.09, 1.04, 0.95]],
    ],
    ambTop: [0.58, 0.76, 1.08], ambSide: [0.48, 0.66, 1.02], ambGround: [0.44, 0.40, 0.30],
    sunSide: 0.12, shadeSat: 1.3, shadeShift: 0.0,
    family: 0.3, groundFamily: 0.45,
    families: {
      warm: '#ebe4d8', cool: '#b9cad8', blue: '#2f73c4', green: '#6caa4e', darkGreen: '#3f7d39', red: '#d4583b',
      timber: '#c49a69',
    },
    sky: {
      zenith: [0.05, 0.20, 0.62], mid: [0.20, 0.45, 0.90], horizon: [0.62, 0.80, 0.96], haze: [0.74, 0.84, 0.96],
      ground: [0.24, 0.28, 0.30], hazeShape: 1.0, hazeGain: 0.75,
      cloudLit: [1.16, 1.12, 1.04], cloudShade: [0.62, 0.74, 0.96],
    },
    water: [0.07, 0.22, 0.30],
    grade: { saturation: 1.05, vignette: 0.1 },
  },
  clean: {
    ramp: [
      [0.00, [0, 0, 0]], [0.40, [0, 0, 0]], [0.46, [0.08, 0.05, 0.03]], [0.52, [0.36, 0.28, 0.20]],
      [0.60, [0.66, 0.60, 0.52]], [0.72, [0.88, 0.85, 0.80]], [0.85, [1.0, 0.98, 0.94]], [1.00, [1.08, 1.06, 1.02]],
    ],
    banded: [
      [0.00, [0, 0, 0]], [0.43, [0, 0, 0]], [0.47, [0.46, 0.40, 0.33]], [0.64, [0.54, 0.48, 0.41]],
      [0.68, [1.0, 0.98, 0.94]], [1.00, [1.06, 1.04, 1.0]],
    ],
    ambTop: [0.58, 0.70, 0.90], ambSide: [0.52, 0.63, 0.84], ambGround: [0.42, 0.40, 0.34],
    sunSide: 0.12, shadeSat: 1.1, shadeShift: 0.0,
    family: 0.5, groundFamily: 0.6,
    families: {
      warm: '#ece6da', cool: '#bfc9d2', blue: '#3070b3', green: '#86b35a', darkGreen: '#4a7b43', red: '#c95a40',
      timber: '#bfa27f',
    },
    sky: {
      zenith: [0.09, 0.27, 0.66], mid: [0.27, 0.50, 0.86], horizon: [0.68, 0.82, 0.94], haze: [0.78, 0.86, 0.94],
      ground: [0.26, 0.29, 0.31], hazeShape: 1.0, hazeGain: 0.8,
      cloudLit: [1.1, 1.08, 1.04], cloudShade: [0.68, 0.76, 0.9],
    },
    water: [0.09, 0.2, 0.26],
    grade: { saturation: 1.02, vignette: 0.08 },
  },
};

/** The preset in use. */
export const TONE_NAME = TONES[q.get('tone')] ? q.get('tone') : 'sunny';
export const TONE = TONES[TONE_NAME];
