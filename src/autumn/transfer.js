import { below, gates, destination, lowerLanding, passage } from '../world/platform.js';
import { trainVisit } from './trainVisit.js';
import { el } from '../ui/panel.js';

export function transfers(player) {
  const coach = trainVisit(player);
  const hint = el('div#platform-note.card', { role: 'status' });
  document.body.append(hint);
  hint.hidden = true;
  function nearby() {
    if (player.free || player.state !== 'walk' || player.slide?.active || player.input.blocked) return null;
    return passage(player.body.pos);
  }
  function enter(spot) {
    player.safe.clear();
    player.put(spot, spot.yaw, spot.pitch);
  }
  function underground() {
    const { x, y, z } = player.body.pos;
    return below(x, y, z);
  }
  function interact() {
    if (coach.interact()) return 'station';
    const go = nearby();
    if (go) {
      enter(underground() ? destination(go, false) : lowerLanding(go));
      player.station?.onTransfer?.();
      return 'station';
    }
    if (underground()) return 'platform';
    return null;
  }
  function update() {
    const trainHint = coach.update();
    const go = nearby();
    hint.hidden = !go && !trainHint;
    if (!hint.hidden) {
      const label = trainHint || (underground() ? 'Up to exit ' + go.id : 'Down to the U6 platform');
      if (hint.dataset.label !== label) {
        hint.replaceChildren(el('kbd', {}, player.input.touch ? 'Use' : 'E'), ' ' + label);
        hint.dataset.label = label;
      }
    }
  }
  return { underground, interact, update, arrive: () => enter(destination(gates[0], true)) };
}
