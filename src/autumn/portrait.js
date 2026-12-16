import * as T from 'three/webgpu';
import { student, refit } from './students.js';

// A dedicated, small canvas lets the main renderer retain its paused frame,
// post pipeline and shadows. No drawing or extra GL context until K opens.
export function portrait(pack, canvas, notice) {
  const lights = new T.Group();
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 12);
  const body = { speed: 0, turn: 0, grounded: true, pos: new T.Vector3(), shown: new T.Vector3(), yaw: Math.PI };
  let renderer,
    ready,
    model,
    dirty,
    close = false,
    turn = 0.43,
    drag;
  function light(color, power, x, y, z) {
    const sun = new T.DirectionalLight(color, power);
    sun.position.set(x, y, z);
    lights.add(sun);
  }
  scene.add(lights, new T.HemisphereLight(0xfff8eb, 0xd4aa93, 1.58));
  light(0xffebce, 2.1, 4, 5, 4);
  light(0xffdeb3, 3.8, -3, 3, -4);
  light(0xbde7ff, 1.22, -4, 1, 2);
  async function init() {
    renderer = new T.WebGPURenderer({ canvas, alpha: true, antialias: true, forceWebGL: true });
    await renderer.init();
    renderer.setClearColor(0, 0);
    renderer.setPixelRatio(Math.max(1.35, Math.min(2, devicePixelRatio)));
    ready = true;
    draw();
    notice.hidden = true;
  }
  // The cut, the pose and the new view can all change on a single click.
  // Submit one frame after those changes and keep the skeleton stationary.
  let queued = false;
  function draw() {
    if (!queued) requestAnimationFrame(render);
    queued = true;
  }
  function render() {
    queued = false;
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h || !model || !ready || !canvas.closest('.open')) return;
    if (dirty) {
      refit(model, pack, dirty);
      dirty = null;
    }
    const a = w / h,
      half = Math.max(close ? 0.5 : 1.16, (close ? 0.39 : 0.49) / a);
    const y = close ? 1.52 : 1.03;
    camera.left = -half * a;
    camera.right = half * a;
    camera.top = half;
    camera.bottom = -half;
    camera.position.set(-5 * Math.sin(turn), y + (close ? 0.16 : 0.52), 5 * Math.cos(turn));
    camera.lookAt(0, y, 0);
    camera.updateProjectionMatrix();
    lights.rotation.y = -turn;
    const size = renderer.getSize(new T.Vector2());
    if (size.x !== w || size.y !== h) renderer.setSize(w, h, false);
    renderer.render(scene, camera);
  }
  new ResizeObserver(draw).observe(canvas);
  function rotate(amount) {
    turn += amount;
    draw();
  }
  canvas.onpointerdown = e => {
    drag = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onlostpointercapture = () => (drag = undefined);
  canvas.onpointermove = e => {
    if (drag !== undefined) {
      rotate((e.clientX - drag) * 0.018);
      drag = e.clientX;
    }
  };
  return {
    show(style) {
      if (!model) {
        model = student(pack, 0, style).avatar;
        model.mesh.material = model.mesh.material.clone();
        model.time = 1.6;
        model.update(0, body, { support: () => 0 });
        model.spine.head.rotateY(-0.1);
        scene.add(model.group);
        init().catch(() => {
          notice.textContent = 'Preview unavailable. You can still wear this outfit.';
        });
      } else {
        dirty = style;
        draw();
      }
    },
    rotate,
    view(zoom, back = false) {
      close = zoom;
      turn = back ? Math.PI + 0.38 : 0.43;
      canvas.parentElement.classList.toggle('zoom', close);
      draw();
    },
  };
}
