// sound.js: the sound settings in the full map's footer (batch 4b.3): master, effects, ambience and wind volumes and mute,
// kept in the settings (tgs-settings). The sliders are form fields, which the player's Input ignores, so M and N are
// handled here too, and a slider lets go of the keyboard focus once the mouse is up: the panel's keys keep working.
import { el } from './panel.js';

const SLIDERS = [['master', 'Volume', 'All sounds'], ['effects', 'Effects', 'Footsteps, the bike, the map'], ['ambience', 'Ambience', 'Wind, birds, traffic, the U-Bahn, the Mensa'],
  ['wind', 'Wind', 'Outdoor breeze and rustling leaves']];

/**
 * The controls as one element for the footer.
 * @param {object} o  settings (settings.js), keys: { map (close the map), north (toggle north up) }
 */
export function soundControls({ settings, keys }) {
  const muted = el('input', { type: 'checkbox', checked: settings.get('muted'), onchange: () => settings.set('muted', muted.checked) });
  const sliders = SLIDERS.map(([key, text, title]) => {
    const input = el('input', { type: 'range', min: 0, max: 100, step: 1, value: Math.round(100 * settings.get('volume')[key]), 'aria-label': `${text} volume`,
      oninput: () => settings.set('volume', { ...settings.get('volume'), [key]: input.value / 100 }) });
    return { key, input, label: el('label.vol', { title }, text, input) };
  });
  settings.on(k => {
    if (k === 'muted') muted.checked = settings.get('muted');
    if (k === 'volume') for (const s of sliders) s.input.value = Math.round(100 * settings.get('volume')[s.key]);
  });
  const root = el('span.sound', {}, el('label', { title: 'Turn every sound off' }, muted, 'Mute'), sliders.map(s => s.label));
  // the panel's keys while a control has the focus
  // (a control that kept the focus after the panel closed would keep the player's keys from the Input: let it go first)
  root.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'KeyM') { e.preventDefault(); e.target.blur?.(); keys.map?.(); }
    else if (e.code === 'KeyN') { e.preventDefault(); keys.north?.(); }
    else if (e.code === 'Escape') e.target.blur?.();
  });
  root.addEventListener('pointerup', () => setTimeout(() => document.activeElement?.closest?.('.sound') && document.activeElement.blur(), 0));
  root.addEventListener('change', () => { if (document.activeElement?.type === 'checkbox') document.activeElement.blur(); });
  return root;
}
