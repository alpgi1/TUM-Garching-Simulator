// settings.js: what the player chose, kept in one localStorage key. The sound fields are here for batch 4b.3.
import { WIND_VOLUME } from '../audio/breeze.js';

const KEY = 'tgs-settings';
const DEFAULTS = { minimap: true, north: false, volume: { master: 0.8, effects: 1, ambience: 0.7, wind: WIND_VOLUME }, muted: false };

export class Settings {
  constructor() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* private mode or a broken value: defaults */ }
    this.values = { ...DEFAULTS, ...saved, volume: { ...DEFAULTS.volume, ...saved.volume } };
    this.listeners = [];
  }

  get(key) { return this.values[key]; }

  set(key, value) {
    this.values[key] = value;
    try { localStorage.setItem(KEY, JSON.stringify(this.values)); } catch { /* not kept, but still used */ }
    for (const fn of this.listeners) fn(key, value);
  }

  /** fn(key, value) after every change. */
  on(fn) { this.listeners.push(fn); }
}
