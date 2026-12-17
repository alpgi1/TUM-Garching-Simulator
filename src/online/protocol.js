// The only messages visible to other guests. No uploaded strings, usernames or media.
export const signals = ['Hi!', 'Follow me', 'Meet at U6', 'Coffee at MI?', 'Lunch?', 'Nice race!'];
export const roomCode = /^[A-Za-z0-9_-]{16}$/;
const modes = ['idle', 'walk', 'run', 'bike', 'swing', 'slide', 'sit'];
const metric = (n) => Number.isFinite(n) && Math.abs(n) < 4000;
const rounded = (n) => Math.round(n * 1000) / 1000;
export function cleanPose(p) {
  if (
    !p ||
    ![p.x, p.y, p.z, p.yaw].every(metric) ||
    p.y < -100 ||
    p.y > 500 ||
    ![0, 1, 2].includes(p.layer) ||
    !modes.includes(p.mode)
  )
    return null;
  const { mode, layer } = p;
  const pose = { x: rounded(p.x), y: rounded(p.y), z: rounded(p.z), yaw: rounded(p.yaw), mode, layer };
  if (
    mode === 'swing' &&
    Array.isArray(p.anchor) &&
    p.anchor.length === 3 &&
    p.anchor.every(metric) &&
    Math.hypot(p.x - p.anchor[0], p.y - p.anchor[1], p.z - p.anchor[2]) < 160
  )
    pose.anchor = p.anchor.map(rounded);
  return pose;
}
