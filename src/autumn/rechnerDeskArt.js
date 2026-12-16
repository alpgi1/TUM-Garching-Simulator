// Original desktop illustrations. A few occupied seats pick up the window light
// while most of the large displays stay dark, as in the room photograph.
import * as T from 'three/webgpu';
import { random } from './shapes.js';

function ridge(c, seed, dusk) {
  const rand = random(seed),
    sky = c.createLinearGradient(0, 0, 0, 230);
  sky.addColorStop(0, dusk ? '#303159' : '#085f89');
  sky.addColorStop(0.63, dusk ? '#f3a981' : '#b0e2e8');
  sky.addColorStop(1, '#194559');
  c.fillStyle = sky;
  c.fillRect(0, 0, 500, 244);
  for (let i = 0; i < 4; i++) {
    c.fillStyle = ['#7b9ba8', '#447590', '#1a5063', '#103447'][i];
    c.beginPath();
    c.moveTo(-2, 245);
    for (let j = 0; j <= 32; j++) {
      const x = j * 16,
        y = 116 + i * 25 + Math.sin(j * 0.55 + i) * 16 - rand() * 25;
      c.lineTo(x, y);
    }
    c.lineTo(512, 245);
    c.fill();
  }
  c.fillStyle = '#cedfe8';
  c.beginPath();
  c.moveTo(55, 146);
  c.lineTo(124, 67);
  c.lineTo(156, 96);
  c.lineTo(190, 72);
  c.lineTo(292, 166);
  c.fill();
  c.fillStyle = '#829ea9';
  c.beginPath();
  c.moveTo(124, 67);
  c.lineTo(144, 153);
  c.lineTo(105, 151);
  c.fill();
  c.fillStyle = '#285874';
  c.beginPath();
  c.moveTo(30, 183);
  c.lineTo(109, 104);
  c.lineTo(135, 148);
  c.lineTo(189, 77);
  c.lineTo(263, 192);
  c.fill();
  c.fillStyle = '#103746';
  c.beginPath();
  c.moveTo(-4, 120);
  c.lineTo(213, 199);
  c.lineTo(434, 135);
  c.lineTo(510, 170);
  c.lineTo(510, 250);
  c.lineTo(-4, 250);
  c.fill();
  for (let i = 0; i < 210; i++) {
    c.fillStyle = 'rgba(179,231,247,' + rand() * 0.29 + ')';
    c.fillRect(69 + rand() * 248, 201 + rand() * 46, 3 + rand() * 28, 1);
  }
  c.fillStyle = '#102236';
  c.fillRect(0, 0, 500, 9);
  c.fillStyle = '#b4cfe4';
  for (let i = 0; i < 4; i++) c.fillRect(475 + i * 6, 3, 4, 3);
}

export const workstationPrints = [
  ['poolDay', '#0e4560', c => ridge(c, 71, false)],
  ['poolEvening', '#333c59', c => ridge(c, 126, true)],
  [
    'poolGraph',
    '#f4f3ec',
    (c, t) => {
      c.fillStyle = '#005293';
      c.fillRect(0, 0, 500, 24);
      t('ANALYSIS    /    Näherung', 14, 12, 12);
      t('f(x) = sin(x)', 21, 54, 19, '#193043');
      for (let i = 0; i < 8; i++) {
        c.fillStyle = '#d2dce4';
        c.fillRect(20, 82 + i * 19, 458, 1);
        c.fillRect(53 + i * 58, 72, 1, 153);
      }
      for (const [dy, col] of [
        [0, '#0069af'],
        [1, '#e57432'],
      ]) {
        c.strokeStyle = col;
        c.lineWidth = 3;
        c.beginPath();
        for (let x = 0; x < 440; x += dy ? 44 : 1) c.lineTo(30 + x, 143 - Math.sin(x / 35) * 51);
        c.stroke();
      }
    },
  ],
  [
    'poolEditor',
    '#152535',
    (c, t) => {
      const rand = random(480);
      c.fillStyle = '#0f1e2c';
      c.fillRect(0, 0, 97, 244);
      c.fillStyle = '#15659a';
      c.fillRect(0, 233, 500, 11);
      t('PROJEKT', 9, 14, 10);
      for (let i = 0; i < 12; i++) {
        c.fillStyle = i === 3 ? '#3f698f' : '#708397';
        c.fillRect(16, 28 + 12 * i, 23 + rand() * 44, 4);
      }
      t('Kurve.java', 113, 11, 11, '#ebc982');
      for (let i = 0; i < 20; i++) {
        t(String(i + 1), 108, 31 + 10 * i, 7, '#718fa8');
        let left = 135 + (i % 6) * 12;
        for (let j = 0; j < 2 + rand() * 5; j++) {
          c.fillStyle = ['#e6ae84', '#77d3c8', '#8eafda', '#c48ac8', '#dbe7ea'][j % 5];
          const w = 12 + rand() * 36;
          c.fillRect(left, 29 + i * 10, w, 4);
          left += w + 5;
        }
      }
    },
  ],
];

// One material for all keycaps, workstation labels and the angled laptop panel.
// These are separate from printShop because the keyboard planes face upward.
function keyboard(c) {
  c.fillStyle = '#15171b';
  c.fillRect(0, 0, 1000, 329);
  const rows = [
    'Esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12',
    '^ 1 2 3 4 5 6 7 8 9 0 ß ´ ←',
    'Tab Q W E R T Z U I O P Ü +',
    '⇧ A S D F G H J K L Ö Ä # ↵',
    '⇧ < Y X C V B N M , . - ⇧',
    'Strg ◆ Alt SPACE AltGr ◆ ▤ Strg',
  ];
  function key(x, y, w, s, h = 42) {
    c.fillStyle = '#41454b';
    c.fillRect(x, y, w, h);
    c.fillStyle = '#25282d';
    c.fillRect(x + 1, y + 1, w - 2, h - 3);
    c.fillStyle = '#d7dce0';
    if (s !== 'SPACE') c.fillText(s, x + 7, y + 24);
  }
  c.font = '500 14px sans-serif';
  c.textBaseline = 'middle';
  rows.forEach((row, i) => {
    const keys = row.split(' ');
    let x = 9;
    for (const [j, s] of keys.entries()) {
      const w = s === 'SPACE' ? 266 : j === keys.length - 1 ? 696 - x : i === 5 ? 61 : i === 0 ? 53 : 49;
      key(x, 8 + i * 54, w - 4, s);
      x += w;
    }
  });
  const num = ['Num / * −', '7 8 9 +', '4 5 6', '1 2 3 ↵', '0 _ ,'];
  num.forEach((row, i) =>
    row.split(' ').forEach((s, j) => {
      if (s !== '_') key(826 + j * 42, 62 + i * 54, s === '0' ? 81 : 39, s, s === '+' || s === '↵' ? 96 : 42);
    }),
  );
  for (const [x, y, s] of [
    [1, 4, '↑'],
    [1, 5, '↓'],
    [0, 5, '←'],
    [2, 5, '→'],
  ])
    key(702 + x * 38, 8 + y * 54, 35, s);
  c.fillStyle = '#81bd7c';
  c.fillRect(918, 19, 17, 5);
}

function exam(c) {
  c.fillStyle = '#0c2438';
  c.fillRect(0, 0, 1000, 625);
  c.fillStyle = '#e6edf2';
  c.fillRect(0, 0, 1000, 102);
  c.textBaseline = 'middle';
  const label = (s, x, y, px, col = '#e8f4ff', font = 'sans-serif') => {
    c.font = '600 ' + px + 'px ' + font;
    c.fillStyle = col;
    c.fillText(s, x, y);
  };
  label('PGdP', 39, 52, 54, '#005293');
  label('Java   /   Probeklausur', 239, 56, 33, '#153e62');
  label('RECHNERHALLE', 750, 53, 24, '#436c87');
  c.fillStyle = '#183f5c';
  c.fillRect(0, 102, 1000, 64);
  c.fillStyle = '#538fbb';
  c.fillRect(0, 159, 309, 7);
  label('◇   Aufgabe.java', 34, 133, 26, '#dfeeff', 'monospace');
  const code = [
    'public class Aufgabe {',
    '  static int freeSeats(int seats,',
    '                       int students) {',
    '    return seats - students;',
    '  }',
    '}',
  ];
  code.forEach((line, i) => {
    label(String(i + 1), 36, 205 + i * 45, 26, '#7896aa', 'monospace');
    label(line, 96, 205 + i * 45, 34, ['#c8dffc', '#9fe3d2', '#9fe3d2', '#e1b466', '#9fe3d2', '#c8dffc'][i], 'monospace');
  });
  c.fillStyle = '#005293';
  c.fillRect(0, 482, 1000, 143);
  label('Klausur starten   →', 318, 556, 40);
}

function deskAtlas() {
  const paper = document.createElement('canvas');
  paper.width = 1024;
  paper.height = 1280;
  const c = paper.getContext('2d');
  keyboard(c);
  c.save();
  c.translate(0, 352);
  for (let r = 0; r < 6; r++)
    for (let j = 0; j < 8; j++) {
      c.fillStyle = '#eee9da';
      c.fillRect(j * 128, r * 44, 128, 44);
      c.fillStyle = '#13202a';
      c.font = 'bold 34px sans-serif';
      c.fillText('1-' + (r + 1) + '-' + (j + 1), j * 128 + 24, r * 44 + 22);
    }
  c.restore();
  c.translate(0, 640);
  exam(c);
  const map = new T.CanvasTexture(paper);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshBasicNodeMaterial({ map });
}
export function desktopPrinting(k) {
  if (typeof document === 'undefined') return null;
  const verts = [],
    uv = [],
    indices = [];
  function panel(rect, centre, side, width, height, lean = 0) {
    const [x0, y0, w, h] = rect,
      offset = verts.length / 3;
    for (let i = 0; i < 4; i++) {
      const s = i % 2,
        t = i >> 1,
        dy = (t - 0.5) * height;
      verts.push(centre.x - side * dy * Math.sin(lean), centre.y + dy * Math.cos(lean), centre.z - side * (s - 0.5) * width);
      uv.push((x0 + s * w) / 1024, 1 - (y0 + (1 - t) * h) / 1280);
    }
    indices.push(offset, offset + 1, offset + 2, offset + 2, offset + 1, offset + 3);
  }
  return {
    keys(centre, side, w, d) {
      panel([1, 1, 998, 327], centre, side, w, d, Math.PI / 2);
    },
    badge(centre, side, row, slot) {
      panel([slot * 128 + 3, 355 + row * 44, 122, 38], centre, side, 0.121, 0.038);
    },
    display(centre, side, lean) {
      panel([2, 642, 996, 621], centre, side, 0.354, 0.221, lean);
    },
    finish() {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.setIndex(indices);
      g.computeVertexNormals();
      const mesh = new T.Mesh(g, deskAtlas());
      mesh.name = 'Rechnerhalle • keycaps, number strips and sample exam';
      k.group.add(mesh);
    },
  };
}
