// The sound desk uses the same measured path and slide dynamics as the ride.
// With an irregular browser frame rate, integrate at 120 Hz and retain every
// one-shot even if two transitions fall within one frame.
import { SlideRide } from '../player/slide.js';
import { slidePath } from '../world/magistrale.js';
import { SlideInput, SlideLogic } from './slide.js';

export function slidePreview(index, fast = false) {
  const sound = new SlideInput(),
    mix = new SlideLogic();
  const ride = new SlideRide(slidePath(index));
  const dt = 1 / 120;
  let remainder = 0;
  ride.push(fast);
  sound.push();
  return {
    tick(seconds) {
      if (ride.phase === 'stop') return null;
      remainder += seconds;
      while (remainder >= dt && ride.phase !== 'stop') {
        const previous = ride.phase;
        ride.step(dt, { back: fast });
        if (previous !== 'floor' && ride.phase === 'floor') sound.land(ride.v);
        remainder -= dt;
      }
      const frame = { events: [], beds: {}, reverb: ride.phase === 'tube' ? 0.4 : 0.18 };
      const state = { speed: ride.v, inTube: ride.phase === 'tube', braking: ride.braking, phase: ride.phase, g: ride.g };
      mix.update(seconds, state, sound.take(), frame);
      return frame;
    },
  };
}
