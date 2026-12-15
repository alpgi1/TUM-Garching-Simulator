// fakeaudio.mjs: just enough of an AudioContext for src/audio/engine.js to run in Node (tools/check/sounds.mjs). Nothing
// is heard: nodes remember their settings, sources end when the fake clock passes their end, decodeAudioData uses the
// sound tool's MP3 decoder. advance(seconds) moves the clock.
import { decode } from '../sounds/decode.mjs';

class Param {
  constructor(v) { this.value = v; this.events = 0; }
  setValueAtTime(v) { this.value = v; this.events++; return this; }
  linearRampToValueAtTime(v) { this.value = v; this.events++; return this; }
  setTargetAtTime(v) { this.value = v; this.events++; return this; }
  cancelScheduledValues() { return this; }
}

class Node {
  constructor(ctx) { this.ctx = ctx; this.outputs = []; ctx.nodes++; }
  connect(n) { this.outputs.push(n); return n; }
  disconnect() { this.outputs = []; }
}

class Buffer {
  constructor(channels, length, sampleRate) {
    this.numberOfChannels = channels; this.length = length; this.sampleRate = sampleRate; this.duration = length / sampleRate;
    this.data = Array.from({ length: channels }, () => new Float32Array(length));
  }
  getChannelData(i) { return this.data[i]; }
  copyToChannel(x, i) { this.data[i].set(x.subarray(0, this.length)); }
}

class Source extends Node {
  constructor(ctx) { super(ctx); this.playbackRate = new Param(1); this.loop = false; this.loopStart = 0; this.loopEnd = 0; this.onended = null; this.end = Infinity; }
  start(when = 0, offset = 0, duration) {
    this.started = Math.max(when, this.ctx.currentTime); this.offset = offset;
    const len = duration ?? (this.buffer.duration - offset);
    this.end = this.loop ? Infinity : this.started + len / this.playbackRate.value;
    this.ctx.sources.add(this);
  }
  stop(when = this.ctx.currentTime) { if (this.started == null) throw new Error('not started'); this.end = Math.min(this.end, when); }
}

class Oscillator extends Node {
  constructor(ctx) { super(ctx); this.frequency = new Param(440); this.end = Infinity; }
  start() { this.ctx.sources.add(this); }
  stop(when = this.ctx.currentTime) { this.end = when; }
}

export class FakeAudioContext {
  constructor({ sampleRate = 48000 } = {}) {
    this.sampleRate = sampleRate; this.currentTime = 0; this.state = 'running'; this.nodes = 0;
    this.sources = new Set();
    this.destination = new Node(this);
    const p = () => new Param(0);
    this.listener = { positionX: p(), positionY: p(), positionZ: p(), forwardX: p(), forwardY: p(), forwardZ: p(), upX: p(), upY: p(), upZ: p() };
  }
  createGain() { return Object.assign(new Node(this), { gain: new Param(1) }); }
  createBiquadFilter() { return Object.assign(new Node(this), { type: 'lowpass', frequency: new Param(350), Q: new Param(1) }); }
  createPanner() { return Object.assign(new Node(this), { positionX: new Param(0), positionY: new Param(0), positionZ: new Param(0) }); }
  createStereoPanner() { return Object.assign(new Node(this), { pan: new Param(0) }); }
  createConvolver() { return Object.assign(new Node(this), { buffer: null }); }
  createDynamicsCompressor() {
    const n = new Node(this);
    for (const k of ['threshold', 'knee', 'ratio', 'attack', 'release']) n[k] = new Param(0);
    return n;
  }
  createBufferSource() { return new Source(this); }
  createOscillator() { return new Oscillator(this); }
  createBuffer(ch, length, sr) { return new Buffer(ch, length, sr); }
  async decodeAudioData(bytes) {
    const { sampleRate, channels } = await decode(new Uint8Array(bytes));
    const b = new Buffer(channels.length, channels[0].length, sampleRate);
    channels.forEach((c, i) => b.copyToChannel(c, i));
    return b;
  }
  resume() { this.state = 'running'; return Promise.resolve(); }
  suspend() { this.state = 'suspended'; return Promise.resolve(); }

  /** Move the clock; sources whose end has passed end (and say so). */
  advance(dt) {
    this.currentTime += dt;
    for (const s of this.sources) if (s.end <= this.currentTime) { this.sources.delete(s); s.onended?.(); }
  }
  /** Sources playing now (started, not ended). */
  get playing() { return [...this.sources].filter(s => s.started == null || s.started <= this.currentTime).length; }
}
