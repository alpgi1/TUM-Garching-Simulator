import { startMetrics } from './metrics.js';

// Keep phones on the illustrated cover until the visitor opts into the 3D scene.
// This module runs before Three, including in embedded browsers without WebGL.
export function start(load) {
  const touch = matchMedia('(pointer: coarse)').matches ||
    (navigator.maxTouchPoints > 0 && /Android|iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent));
  try { startMetrics(touch); } catch { /* Optional, including on older browsers. */ }
  if (!touch) return load();

  const root = document.documentElement;
  root.classList.add('touch-play');
  const landscape = matchMedia('(orientation: landscape)');
  const cover = document.querySelector('#loading');
  const boarding = cover.querySelector('.boarding');
  const gate = document.createElement('section');
  gate.id = 'phone-entry';
  gate.innerHTML = `
    <strong role="status"></strong>
    <p></p>
    <button type="button" class="play">Play in landscape <span aria-hidden="true">→</span></button>
    <button type="button" class="copy">Copy game link</button>
    <input hidden aria-label="Game link" readonly>`;
  boarding.before(gate);
  const title = gate.querySelector('strong'), detail = gate.querySelector('p');
  const play = gate.querySelector('.play'), copy = gate.querySelector('.copy');
  const address = gate.querySelector('input');
  address.value = location.origin + location.pathname;
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(address.value);
      copy.textContent = 'Link copied ✓';
    } catch {
      address.hidden = false;
      address.select();
      address.setSelectionRange(0, address.value.length);
    }
  };

  let state = 'waiting';
  function screen() {
    const portrait = !landscape.matches;
    const failed = state === 'failed';
    gate.hidden = !failed && !portrait && state !== 'waiting';
    boarding.hidden = state !== 'loading' || portrait;
    play.hidden = portrait || state !== 'waiting';
    title.textContent = failed ? '3D unavailable in this browser' :
      portrait ? 'Turn your phone sideways' : 'Touch controls';
    detail.textContent = failed ? 'Try Safari or Chrome, or open the link on a computer.' :
      portrait ? 'Rotate to play, or copy the link for desktop.' :
      'Move with the left stick. Drag to look. Hold Swing to fly.';
  }
  function fail(event) {
    if (state === 'failed') return;
    state = 'failed';
    if (!event) dispatchEvent(new Event('campus-failed'));
    root.classList.add('phone-failed');
    if (!cover.isConnected || cover.inert) document.body.append(gate);
    screen();
  }
  function loaded() {
    if (state !== 'loading') return;
    state = 'playing';
    document.body.append(gate);
    screen();
  }
  // The fallback also works after the original loading element has been removed.
  addEventListener('campus-failed', fail);
  addEventListener('campus-ready', loaded, { once: true });
  if (landscape.addEventListener) landscape.addEventListener('change', screen);
  else landscape.addListener(screen);
  if (!window.WebGL2RenderingContext || !window.DecompressionStream || !window.createImageBitmap ||
      !window.OffscreenCanvas || !window.PointerEvent) return fail();
  screen();
  play.onclick = async () => {
    if (!landscape.matches || state !== 'waiting') return;
    state = 'loading';
    address.hidden = true;
    screen();
    try {
      await load();
    } catch (error) {
      console.error(error);
      fail();
    }
  };
}
