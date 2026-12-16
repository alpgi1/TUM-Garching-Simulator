// A short walk inside one car during the terminal layover. E crosses the
// platform edge only through an open doorway. No track collision is disabled.
import { floorY, stationFrame, openDoor, carDoors } from '../world/platform.js';

export function trainVisit(player) {
  const { body, follow, camera } = player;
  let trip = null;
  // A map jump, guide visit or recovery takes priority over this visit.
  player.onPlace(() => {
    trip = null;
  });
  const door = () => openDoor(body.pos, player.world.lower?.train);
  const allowed = () => !player.free && player.state === 'walk' && !player.input.blocked && !player.slide?.active;
  function place(u, v, yaw) {
    const [x, z] = stationFrame.w(u, v);
    player.safe.clear();
    if (player.free) {
      // Debug flight must release the visitor on the island without taking
      // the camera back from the person operating it.
      trip = null;
      body.place(x, floorY, z, yaw);
    } else player.put({ x, y: floorY, z }, yaw, -0.05);
  }
  function leave() {
    const [, v] = stationFrame.l(body.pos.x, body.pos.z);
    const exit = carDoors.filter(d => d.car === trip.car).reduce((a, b) => (Math.abs(a.v - v) < Math.abs(b.v - v) ? a : b));
    place(2.14, exit.v, (stationFrame.deg * Math.PI) / 180 - Math.PI / 2);
  }
  function interact() {
    if (!allowed()) return false;
    if (trip) {
      leave();
      return true;
    }
    const picked = door();
    if (!picked) return false;
    const id = player.world.lower.train.id;
    place(4.59, picked.v, (stationFrame.deg * Math.PI) / 180 + (picked.v > picked.centre ? 0 : Math.PI));
    trip = { ...picked, id };
    return true;
  }
  function update() {
    const train = player.world.lower?.train;
    if (trip && (player.free || !train?.boarding || train.id !== trip.id)) leave();
    if (!trip) return allowed() && door() ? 'Board U6 · visit until departure' : '';
    // Keep the eye between the door faces and the line of vertical grab
    // poles. Use the existing walking physics and look controller.
    const [u, v] = stationFrame.l(body.pos.x, body.pos.z);
    const [x, z] = stationFrame.w(Math.min(4.88, Math.max(4.32, u)), trip.centre + Math.max(-7.3, Math.min(7.3, v - trip.centre)));
    // Recovery must never replay a position on the far side of the barrier.
    player.safe.clear();
    body.pos.set(x, floorY, z);
    body.prev.copy(body.pos);
    body.shown.copy(body.pos);
    body.vel.y = 0;
    body.grounded = true;
    camera.position.set(x, floorY + 1.654, z);
    camera.rotation.set(follow.pitch, -follow.yaw, 0, 'YXZ');
    if (player.avatar) player.avatar.group.visible = false;
    return allowed() ? 'Return to platform · automatic before departure' : '';
  }
  return { interact, update };
}
