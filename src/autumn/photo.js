// Freeze the game at the current camera. The frame contains only the renderer
// canvas. Composition marks and controls are DOM elements above it.
import { Euler, MathUtils } from 'three/webgpu';
import { postcard } from './postcard.js';
import { el } from '../ui/panel.js';

export function photoMode(app) {
  const { player, camera, renderer, avatar } = app;
  const { panels } = app.ui;
  const view = el('div.finder', { tabIndex: 0, 'aria-label': 'Drag or use arrow keys to look around. Scroll to zoom.' });
  const info = el('span', { role: 'status' });
  const out = el('button', { onclick: () => zoom(5), 'aria-label': 'Zoom out' }, '−');
  const lens = el('output');
  const closer = el('button', { onclick: () => zoom(-5), 'aria-label': 'Zoom in' }, '+');
  const grid = el('button', { onclick: toggleGrid, 'aria-pressed': 'false' }, 'Grid');
  const person = el('button', { onclick: toggleBody, 'aria-pressed': 'true' }, 'Student');
  const reset = el('button', { onclick: restore }, 'Reset');
  const print = el('button.card-action', { onclick: () => shoot(true) }, 'Postcard');
  const save = el('button.take', { onclick: () => shoot() }, 'Save PNG');
  const exit = el('button', { onclick: () => panel.close(), 'aria-label': 'Leave photo mode' }, '×');
  const toolbar = el('div.photo-tools', {}, el('div.lens', {}, out, lens, closer), grid, person, reset, print, save, exit);
  const heading = el('header', {}, el('strong', {}, 'Photo mode'), info);
  const pose = new Euler(0, 0, 0, 'YXZ');
  let original,
    drag = null,
    frames = 0,
    pending = false,
    session = 0;
  const panel = panels.create({
    id: 'photo',
    pause: true,
    content: el('div.photo-stage', {}, view, heading, toolbar),
    onOpen() {
      document.body.classList.add('photograph');
      panel.root.inert = false;
      session++;
      original = { rotation: camera.quaternion.clone(), fov: camera.fov, visible: avatar.group.visible };
      person.hidden = player.state !== 'walk' || !original.visible;
      view.focus();
      restore();
    },
    onClose() {
      session++;
      resetCamera();
      document.body.classList.remove('photograph');
      panel.root.inert = true;
      drag = null;
      pending = false;
      save.disabled = print.disabled = false;
      frames = 0;
    },
  });
  const shop = postcard(app);
  panel.root.setAttribute('aria-label', 'Photo mode');
  panel.root.inert = true;
  function resetCamera() {
    camera.quaternion.copy(original.rotation);
    camera.fov = original.fov;
    avatar.group.visible = original.visible;
    camera.updateProjectionMatrix();
  }
  function refresh() {
    lens.textContent = Math.round(camera.fov) + '°';
    frames = app.post?.nodes?.traa ? 8 : 1;
    info.textContent = 'Drag to frame · Scroll to zoom · Esc to return';
  }
  function restore() {
    resetCamera();
    pose.setFromQuaternion(camera.quaternion, 'YXZ');
    person.setAttribute('aria-pressed', String(avatar.group.visible));
    refresh();
  }
  function pan(x, y) {
    pose.y -= (x * camera.fov) / 30000;
    pose.x = MathUtils.clamp(pose.x - (y * camera.fov) / 30000, -1.48, 1.48);
    camera.quaternion.setFromEuler(pose);
    refresh();
  }
  function zoom(delta) {
    const before = camera.fov;
    camera.fov = MathUtils.clamp(camera.fov + delta, 23, Math.max(68, original.fov));
    if (camera.fov !== before) app.passport?.book.frame();
    camera.updateProjectionMatrix();
    refresh();
  }
  function toggleBody() {
    if (person.hidden) return;
    avatar.group.visible = !avatar.group.visible;
    person.setAttribute('aria-pressed', String(avatar.group.visible));
    refresh();
  }
  function toggleGrid() {
    grid.setAttribute('aria-pressed', String(view.classList.toggle('grid')));
  }
  view.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    view.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY];
  });
  view.addEventListener('pointermove', e => {
    if (!drag || !view.hasPointerCapture(e.pointerId)) return;
    pan(e.clientX - drag[0], e.clientY - drag[1]);
    drag = [e.clientX, e.clientY];
  });
  view.addEventListener('lostpointercapture', () => {
    drag = null;
  });
  view.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      zoom(Math.sign(e.deltaY) * 3);
    },
    { passive: false },
  );
  function open() {
    if (player.free || player.input.blocked || player.slide?.active || document.body.classList.contains('guided')) return;
    panel.open();
  }
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input,textarea,[contenteditable]')) return;
    if (e.code === 'KeyC' && !e.repeat) {
      if (shop.panel.isOpen) return shop.panel.close();
      if (panel.isOpen) return panel.close();
      open();
      return;
    }
    if (panels.top !== panel) return;
    if (e.code === 'Tab') {
      e.preventDefault();
      const options = [view, out, closer, grid, person, reset, print, save, exit].filter(o => !o.disabled && !o.hidden);
      const i = options.indexOf(document.activeElement);
      options[(i + options.length + (e.shiftKey ? -1 : 1)) % options.length].focus();
      return;
    }
    const step = e.shiftKey ? 36 : 12;
    const action = {
      ArrowLeft: () => pan(-step, 0),
      ArrowRight: () => pan(step, 0),
      ArrowUp: () => pan(0, -step),
      ArrowDown: () => pan(0, step),
      Minus: () => zoom(3),
      Equal: () => zoom(-3),
      Digit0: restore,
      Enter: e.target === view ? shoot : null,
    }[e.code];
    if (action) {
      e.preventDefault();
      action();
    }
  });
  addEventListener('resize', () => {
    if (panel.isOpen) refresh();
  });
  function shoot(asCard = false) {
    if (save.disabled) return;
    pending = asCard ? 'card' : 'photo';
    save.disabled = print.disabled = true;
    info.textContent = asCard ? 'Preparing print…' : 'Preparing PNG…';
    frames = Math.max(frames, 1);
  }
  function exportFrame(mode) {
    const mark = session;
    const canvas = renderer.domElement;
    const fail = () => {
      if (mark !== session) return;
      info.textContent = 'Could not capture this frame. Try again.';
      save.disabled = print.disabled = false;
    };
    // Read in the same task as the draw, including on a WebGPU canvas.
    try {
      canvas.toBlob(async blob => {
        if (mark !== session) return;
        if (!blob) return fail();
        if (mode === 'card') {
          try {
            const bitmap = await createImageBitmap(blob);
            if (mark !== session) {
              bitmap.close();
              return;
            }
            shop.show(bitmap);
            save.disabled = print.disabled = false;
            info.textContent = 'Drag to frame · Scroll to zoom · Esc to return';
          } catch {
            fail();
          }
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = el('a', { download: 'Garching-' + new Date().toISOString().replace(/[:.]/g, '-') + '.png', href: url });
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
        info.textContent = 'PNG ready · ' + canvas.width + ' × ' + canvas.height;
        save.disabled = print.disabled = false;
      }, 'image/png');
    } catch {
      fail();
    }
  }
  return {
    open,
    panel,
    frame() {
      if (panels.top !== panel || !frames) return;
      app.render();
      if (--frames === 0 && pending) {
        const mode = pending;
        pending = false;
        exportFrame(mode);
      }
    },
  };
}
