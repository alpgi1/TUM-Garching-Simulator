// Original artwork for a short demonstration in geometrical optics.
import * as T from 'three/webgpu';
import { point, random } from './shapes.js';

function artwork(w, h, draw) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d');
  draw(c);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function oakFloor() {
  const rand = random(5510);
  const map = artwork(1024, 512, (c) => {
    c.fillStyle = '#885f3b';
    c.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 16; i++) {
      const offset = rand() * 256;
      for (let j = -1; j < 4; j++) {
        const x = offset + j * 256,
          y = 32 * i;
        const light = 60 + rand() * 12;
        c.fillStyle = 'hsl(' + (29 + rand() * 7) + ', 62%, ' + light + '%)';
        c.fillRect(x + 1, y + 1, 255, 31);
        for (let l = 0; l < 44; l++) {
          const start = x + rand() * 256,
            v = y + rand() * 32;
          c.strokeStyle = rand() < 0.5 ? 'rgba(75,35,12,.106)' : 'rgba(255,235,195,.21)';
          c.lineWidth = 0.2 + rand();
          c.beginPath();
          c.moveTo(start, v);
          c.bezierCurveTo(start + 20, v + 3, start + 50, v - 3, Math.min(x + 255, start + rand() * 200), v);
          c.stroke();
        }
      }
    }
  });
  return new T.MeshStandardNodeMaterial({ map, roughness: 0.5 });
}

function line(c, colour, w, ...path) {
  c.beginPath();
  path.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.strokeStyle = colour;
  c.lineWidth = w;
  c.stroke();
}

function slide(c) {
  const ink = '#0b3056',
    blue = '#005ca6',
    orange = '#d56529',
    teal = '#087d84';
  c.fillStyle = '#f0f3f1';
  c.fillRect(0, 0, 2048, 800);
  c.fillStyle = blue;
  c.fillRect(0, 0, 2048, 17);
  c.font = '600 35px sans-serif';
  c.fillText('TECHNISCHE OPTIK', 94, 99);
  c.fillText('MW 2001', 1782, 99);
  line(c, '#acc4d4', 2, [94, 134], [1954, 134]);
  c.fillStyle = ink;
  c.font = 'bold 80px sans-serif';
  c.fillText('Licht und Geometrie', 89, 257);
  c.font = '43px sans-serif';
  c.fillText('Die dünne Sammellinse', 95, 341);
  // Conjugates at g = 2.5 f and b = 5 f / 3. The image is inverted.
  c.font = 'italic 64px serif';
  ['f', 'g', 'b'].forEach((symbol, i) => {
    const x = 155 + 198 * i;
    c.fillText('1', x - 11, 518);
    line(c, ink, 4, [x - 42, 543], [x + 61, 543]);
    c.fillText(symbol, x - 11, 606);
  });
  c.fillText('=', 244, 561);
  c.fillText('+', 444, 561);
  const x = 1480,
    y = 487,
    g = 450,
    b = 300,
    f = 180;
  line(c, '#919fa8', 3, [884, y], [1963, y]);
  c.fillStyle = '#c2dae8';
  c.strokeStyle = blue;
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(x, y - 209);
  c.bezierCurveTo(x - 71, y - 97, x - 71, y + 97, x, y + 209);
  c.bezierCurveTo(x + 71, y + 97, x + 71, y - 97, x, y - 209);
  c.fill();
  c.stroke();
  c.font = 'italic 34px serif';
  c.fillStyle = ink;
  for (const s of [-1, 1]) {
    const p = x + s * f;
    line(c, ink, 3, [p, y - 13], [p, y + 13]);
    c.fillText(s > 0 ? 'F′' : 'F', p - 13, y + 54);
  }
  line(c, orange, 5, [x - g, y - 150], [x, y - 150], [x + b, y + 100]);
  line(c, blue, 5, [x - g, y - 150], [x + b, y + 100]);
  for (const s of [-1, 1]) {
    const u = s > 0 ? x + b : x - g,
      v = s > 0 ? y + 100 : y - 150;
    line(c, teal, 8, [u, y], [u, v]);
    line(c, teal, 7, [u - 14, v - 22 * s], [u, v], [u + 14, v - 22 * s]);
    c.fillStyle = teal;
    c.font = '36px sans-serif';
    c.fillText(s > 0 ? 'Bild' : 'Objekt', u - 48, v + 52 * s);
  }
  c.fillStyle = ink;
  c.font = '33px sans-serif';
  c.fillText('f   Brennweite         g   Gegenstandsweite         b   Bildweite', 95, 738);
}

function chalk(c, upper) {
  const rand = random(upper ? 41 : 44),
    cream = '#eeeecc',
    ochre = '#f6d69d',
    blue = '#a6d3e2';
  c.fillStyle = '#203c38';
  c.fillRect(0, 0, 2048, 336);
  for (let i = 0; i < 2600; i++) {
    const x = rand() * 2048,
      y = rand() * 336;
    line(c, 'rgba(200,204,182,0.015)', rand() * 13, [x, y], [x + rand() * 176 - 88, y + rand() * 44 - 22]);
  }
  for (const x of [515, 1014, 1513]) line(c, '#53716a', 2, [x, 13], [x, 322]);
  c.lineCap = 'round';
  function note(text, x, y, size, colour = cream) {
    c.save();
    c.translate(x, y);
    c.rotate(rand() * 0.025 - 0.012);
    c.font = 'italic ' + size + 'px serif';
    c.fillStyle = colour;
    c.fillText(text, 0, 0);
    c.restore();
  }
  if (upper) {
    note('I    Brechung', 57, 78, 54, ochre);
    note('n = c₀ / c', 62, 175, 53);
    note('n₁ sin α = n₂ sin β', 65, 263, 43);
    line(c, cream, 3, [573, 151], [950, 153]);
    line(c, cream, 1, [763, 10], [763, 321]);
    line(c, ochre, 4, [626, 26], [763, 152], [838, 298]);
    note('n₁', 897, 128, 39);
    note('n₂', 897, 209, 39);
    note('α', 717, 105, 34);
    note('β', 774, 232, 34);
    note('II   Glas', 1075, 74, 52, blue);
    note('n ≈ 1,50', 1078, 170, 57);
    note('v ≈ 2 · 10⁸ m/s', 1078, 260, 44);
    note('Frequenz konstant', 1570, 81, 44, ochre);
    note('λ = v / ν', 1570, 174, 55);
    note('λ₂ < λ₁    falls n₂ > n₁', 1571, 261, 40);
  } else {
    note('III   Abbildung', 47, 77, 51, ochre);
    note('g = 25 cm', 54, 166, 53);
    note('f = 10 cm', 54, 258, 53);
    note('1 / b = 1 / f − 1 / g', 548, 94, 47);
    note('b = f g / (g − f)', 551, 180, 51);
    note('≈ 16,7 cm', 622, 270, 53, blue);
    note('Maßstab', 1070, 79, 51, ochre);
    note('β = − b / g', 1075, 166, 52);
    note('≈ − 0,67', 1123, 263, 53, blue);
    line(c, cream, 2, [1559, 161], [2003, 163]);
    line(c, cream, 3, [1817, 31], [1818, 298]);
    line(c, blue, 5, [1605, 161], [1605, 72]);
    line(c, ochre, 4, [1605, 72], [1817, 72], [1958, 222], [1605, 72]);
    line(c, blue, 5, [1958, 161], [1958, 222]);
    note('g', 1688, 229, 44);
    note('b', 1901, 130, 44);
  }
  for (let i = 0; i < 23000; i++) {
    c.fillStyle = rand() < 0.5 ? 'rgba(218,231,211,.10)' : 'rgba(23,49,44,.53)';
    c.fillRect(rand() * 2048, rand() * 336, rand() * 3, rand() * 2);
  }
}

export function teachingWall(k, oak) {
  const metal = 0x9c9b95,
    frame = 0x433f3a,
    wood = 0xb47c4d;
  const floor = oak.clone();
  if (oak.map) {
    floor.map = oak.map.clone();
    floor.map.wrapS = floor.map.wrapT = T.RepeatWrapping;
    floor.map.repeat.set(6, 14);
    floor.map.needsUpdate = true;
  }
  k.box(0xf9e8d8, 0, -0.045, 0, 33, 0.09, 33, 0, floor);
  const sheet = (map, y, z, w, h, base) => {
    if (!map) return;
    const material = base
      ? new T.MeshStandardNodeMaterial({ map, roughness: 0.85 })
      : new T.MeshBasicNodeMaterial({ map });
    k.place(new T.PlaneGeometry(), 0xffffff, 0, y, z, w, h, 1, 0, material);
  };
  k.box(0xe4ded3, 0, 5.04, -12.865, 13.61, 10.08, 0.23);
  k.solid(0, -12.823, 13.86, 0.52, -0.1, 10.41);
  k.shadow(0, 0, -12.533, 22, 1.96);
  const screen = artwork(2048, 800, slide);
  sheet(screen, 4.547, -12.733, 9.917, 3.874, false);
  for (const y of [1.414, 7.694]) {
    k.box(frame, 0, y, -12.666, 13.316, 2.273, 0.138);
    k.box(0x243b35, 0, y, -12.585, 13.184, 2.143, 0.035);
    sheet(
      artwork(2048, 336, (c) => chalk(c, y > 4)),
      y,
      -12.561,
      13.138,
      2.133,
      true,
    );
    for (const s of [-1, 1]) k.box(metal, 0, y + 1.123 * s, -12.563, 13.366, 0.046, 0.202);
  }
  for (const s of [-1, 1]) {
    k.box(frame, 6.807 * s, 4.804, -12.687, 0.286, 9.607, 0.384);
    k.box(metal, 6.72 * s, 4.804, -12.48, 0.073, 9.607, 0.038);
    for (const x of [-0.863, 0.863]) {
      const p = 3.963 * s + x;
      k.pole(metal, point(p, 0, -12.142), point(p, 0.944, -12.142), 0.038);
    }
    for (const y of [0.551, 0.727, 0.911]) k.box(metal, 3.963 * s, y, -12.142, 1.817, 0.066, 0.059);
    k.solid(3.963 * s, -12.142, 1.959, 0.13, 0, 0.977);
    k.shadow(3.963 * s, 0, -12.283, 2.69, 0.795);
  }
  k.box(metal, 0, 0.295, -12.435, 13.303, 0.042, 0.193);
  for (const x of [0.358, -0.249, -0.117]) k.box(x > 0 ? 0xf9d9a8 : 0xe9ebe5, x, 0.328, -12.414, 0.082, 0.022, 0.023);
  k.box(0x573932, 0.979, 0.35, -12.422, 0.237, 0.061, 0.116);

  // The lecturer faces the stalls. Notebook, preview monitor, gooseneck mic,
  // paper and cable channel sit on the small table and adjacent rostrum.
  const z = -9.433;
  k.box(0x322c2c, 0.082, 0.053, z, 1.318, 0.106, 0.826);
  k.box(wood, 0.082, 0.593, z, 1.241, 1.019, 0.725, 0, oak);
  k.box(0x60432f, 0.082, 1.098, z, 1.337, 0.065, 0.801);
  k.box(0xd0a76e, 0.082, 1.143, z, 1.337, 0.038, 0.801);
  k.box(0x1d3853, 0.082, 0.841, z + 0.371, 0.348, 0.168, 0.026);
  k.box(0xabafa8, 0.082, 0.846, z + 0.392, 0.246, 0.042, 0.015);
  k.box(0x3e3937, 0.151, 1.185, z - 0.11, 0.47, 0.038, 0.313);
  k.box(
    0x3d4149,
    0.151,
    1.362,
    z + 0.053,
    0.47,
    0.301,
    0.029,
    new T.Quaternion().setFromEuler(new T.Euler(0.164, 0, 0)),
  );
  k.pole(frame, point(-0.32, 1.156, z + 0.175), point(-0.32, 1.498, z - 0.032), 0.012);
  k.pole(0x272324, point(-0.32, 1.498, z - 0.032), point(-0.281, 1.54, z - 0.117), 0.024);
  k.shadow(0.082, 0, z, 2.079, 1.372);
  k.box(0xfff0d7, -2.047, 0.762, z, 2.709, 0.064, 0.884);
  for (const x of [-3.264, -0.838])
    for (const q of [-0.334, 0.334]) {
      k.box(metal, x, 0.366, z + q, 0.054, 0.732, 0.054);
      k.shadow(x, 0, z + q, 0.46, 0.431);
    }
  k.box(frame, -2.047, 0.647, z + 0.29, 2.571, 0.136, 0.07);
  k.box(0xa6a59f, -1.693, 0.842, z, 0.412, 0.092, 0.331);
  k.box(0x24465f, -2.479, 0.813, z, 0.378, 0.035, 0.267);
  k.box(0xf9f0e2, -2.479, 0.84, z, 0.366, 0.022, 0.239);
  k.solid(-1.346, z, 4.182, 0.896, 0, 1.172);
  for (const s of [-1, 1]) {
    k.box(0x292a30, s * 1.315, 9.707, -11.811, 0.367, 0.643, 0.459);
    k.pole(frame, point(s * 1.315, 10.566, -11.811), point(s * 1.315, 9.797, -11.811), 0.039);
  }
  k.box(frame, 0, 10.59, -11.811, 3.371, 0.077, 0.089);

  // Repaint the same slide texture only when the story changes the signal.
  let on = true;
  return working => {
    if (!screen || working === on) return;
    on = working;
    const c = screen.image.getContext('2d');
    c.save();
    if (working) slide(c);
    else {
      c.fillStyle = '#0b2232';
      c.fillRect(0, 0, 2048, 800);
      c.fillStyle = '#7da9ba';
      c.font = '500 29px sans-serif';
      c.fillText('MW 2001    /    TECHNISCHE OPTIK', 96, 95);
      c.fillText('08:00', 1835, 95);
      c.fillStyle = '#ffcb78';
      c.font = 'bold 74px sans-serif';
      c.fillText('Kein Signal', 820, 431);
      line(c, '#ffcb78', 7, [0,400],[596,400],[707,267]);
      line(c, '#6d9db3', 7, [500,321],[691,481]);
      line(c, '#6d9db3', 7, [1450,481],[1640,321]);
      line(c, '#537883', 5, [1545,400],[2048,400]);
      c.font = '40px sans-serif';
      c.fillStyle = '#98c7d1';
      c.fillText('Spiegel ausrichten', 862, 514);
    }
    c.restore();
    screen.needsUpdate = true;
  };
}
