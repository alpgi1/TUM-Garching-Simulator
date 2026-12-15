// voices.js: the voice limit (docs/plans/4b.md 5.1). At most 24 sounds play at once. Beds (wind, birds, a train) are
// few and always admitted, in the place of the quietest one-shot when the pool is full; a one-shot past the limit takes
// the place of the quietest one-shot playing, or is dropped itself when it is the quietest. Pure: the engine hands in
// voices with a stop() and gets told what to stop.

export const MAX_VOICES = 24;

export class VoicePool {
  constructor(max = MAX_VOICES) { this.max = max; this.voices = new Set(); this.dropped = 0; this.peak = 0; }

  /** Forget voices that have ended by the audio time t. */
  sweep(t) { for (const v of this.voices) if (v.ends <= t) this.voices.delete(v); }

  /**
   * Ask for a place for a new voice { level, ends, bed, stop }. Returns true when it may play (a quieter one-shot may
   * have been stopped for it), false when it is dropped.
   */
  admit(voice, t) {
    this.sweep(t);
    if (this.voices.size >= this.max) {
      let quiet = null;
      for (const v of this.voices) if (!v.bed && (!quiet || v.level < quiet.level)) quiet = v;
      if (!voice.bed && (!quiet || quiet.level > voice.level)) { this.dropped++; return false; }
      if (!quiet) { this.voices.add(voice); this.peak = Math.max(this.peak, this.voices.size); return true; }   // beds only
      this.voices.delete(quiet);
      quiet.stop?.();
      this.dropped++;
    }
    this.voices.add(voice);
    this.peak = Math.max(this.peak, this.voices.size);
    return true;
  }

  release(voice) { this.voices.delete(voice); }
  get size() { return this.voices.size; }
}
