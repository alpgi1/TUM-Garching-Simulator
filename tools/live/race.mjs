import { courses, gridSpot } from '../../src/online/courses.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const finished = (runner) => runner.ms != null || runner.out;
const valid = (pose, kind) =>
  pose?.layer === 0 && (kind === 'bike' ? pose.mode === 'bike' : ['idle', 'walk', 'run'].includes(pose.mode));

// All deadlines and timings use the same monotonic clock. The client can report
// motion but cannot set its progress, time, place, opponent or final result.
export class Race {
  constructor(kind, player, now, id) {
    this.kind = kind;
    this.id = id;
    this.phase = 'open';
    this.until = now + 90000;
    this.runners = [];
    this.join(player);
  }
  join({ id, name }) {
    if (this.phase !== 'open' || this.runners.length >= 8 || this.find(id)) return;
    this.runners.push({ id, name, next: 0, out: '', ms: null, staged: false });
  }
  find(id) {
    return this.runners.find((r) => r.id === id);
  }
  drop(id) {
    const runner = this.find(id);
    if (!runner || finished(runner)) return;
    if (this.phase === 'open') this.runners.splice(this.runners.indexOf(runner), 1);
    else runner.out = 'Left';
  }
  start(id, now) {
    if (this.phase !== 'open' || this.runners[0]?.id !== id || this.runners.length < 2) return;
    this.phase = 'stage';
    this.until = now + 18000;
  }
  sample(id, pose, now, ready) {
    const r = this.find(id);
    if (!r || finished(r) || !['stage', 'count', 'go'].includes(this.phase)) return;
    const ok = valid(pose, this.kind);
    const start = gridSpot(this.kind, this.runners.indexOf(r));
    if (this.phase !== 'go') {
      if (!r.staged && !ready) return;
      if (!ok || distance(start, pose) > 2 || Math.abs(start.y - pose.y) > 1.8) {
        if (r.staged) r.out = 'False start';
        return;
      }
      r.staged = true;
      r.last = pose;
      return;
    }
    if (!ok) {
      r.out = 'Changed transport';
      return;
    }
    // A small distance reserve absorbs jitter without adding one free jump per packet.
    const top = this.kind === 'bike' ? 10.5 : 6.4;
    r.credit = Math.min(3 + 1.7 * top, r.credit + ((now - r.at) * top) / 1000) - distance(r.last, pose);
    if (r.credit < -0.02) {
      r.out = 'Left course';
      return;
    }
    r.at = now;
    r.last = pose;
    const points = courses[this.kind].points;
    const goal = points[r.next];
    if (distance(pose, goal) <= goal.r && Math.abs(pose.y - goal.y) < 1.7) {
      r.next++;
      if (r.next === points.length) r.ms = Math.round(now - this.started);
    }
  }
  tick(now) {
    if (!this.runners.length) return false;
    const live = this.runners.filter((r) => !finished(r));
    if (this.phase === 'open' || this.phase === 'done') return now < this.until;
    if (this.phase === 'stage') {
      if (now >= this.until) {
        for (const r of live) if (!r.staged) r.out = 'Not ready';
      }
      if (live.every((r) => r.staged || r.out)) {
        this.phase = 'count';
        this.until = now + 3200;
      }
    }
    if (this.phase === 'count') {
      if (this.runners.filter((r) => !finished(r)).length < 2) {
        for (const r of live) r.out ||= 'Need two players';
      } else if (now >= this.until) {
        this.phase = 'go';
        this.started = now;
        this.until = now + courses[this.kind].seconds * 1000;
        for (const r of live) {
          r.at = now;
          r.credit = 2;
        }
      }
    }
    if (this.phase === 'go' && now >= this.until) {
      for (const r of live) r.out = 'Time up';
    }
    if (this.runners.every(finished)) {
      this.phase = 'done';
      this.until = now + 45000;
    }
    return true;
  }
  snapshot() {
    const { id, kind, phase, until, started } = this;
    return {
      id,
      kind,
      phase,
      until,
      started,
      runners: this.runners.map(({ id, name, next, out, ms, staged }) => ({ id, name, next, out, ms, staged })),
    };
  }
}
