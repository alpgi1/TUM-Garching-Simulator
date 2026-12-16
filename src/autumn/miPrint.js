import { workstationPrints } from './rechnerDesks.js';
import { doorPrints } from './rechnerDoors.js';
import { coffeePrints } from './miCoffee.js';
import { foyerPrints } from './miFoyer.js';
import { exhibitPrint } from './ixQuadrat.js';
import { printShop } from './fittings.js';
import { random } from './shapes.js';

const blue = '#005293',
  graphite = '#293946';
const colours = ['#d98139', '#4e8799', '#184669', '#b1493b', '#fbfaf0', '#5b846c', '#7e644a'];
// Original illustrations. These are campus subjects, without dates, logos or personal notices.
function notices(i) {
  return [
    'news' + i,
    '#cdccc0',
    (c, label) => {
      const rng = random(i + 1);
      for (let k = 0; k < 12; k++) {
        const col = colours[Math.floor(rng() * 7)];
        c.save();
        c.translate(10 + (k % 6) * 81, 9 + Math.floor(k / 6) * 115);
        c.rotate((rng() - 0.5) * 0.064);
        c.fillStyle = '#888780';
        c.fillRect(2, 3, 73, 104);
        c.fillStyle = '#fffdf1';
        c.fillRect(0, 0, 73, 104);
        c.fillStyle = col;
        c.fillRect(0, 0, 73, 30 + 20 * (k % 2));
        if (k % 2) {
          c.strokeStyle = '#fff';
          c.lineWidth = 1.5;
          for (let j = 0; j < 6; j++) {
            c.beginPath();
            c.ellipse(37, 25, 24, 11, j * 0.54, 0, Math.PI * 2);
            c.stroke();
          }
        } else label(['π', 'Σ', '∫', 'λ'][(i + k / 2) % 4], 26, 14, 24);
        c.fillStyle = graphite;
        for (let j = 0; j < 7; j++) c.fillRect(6, (k % 2 ? 59 : 39) + j * 6, j === 0 ? 54 : 15 + 44 * rng(), j === 0 ? 4 : 2);
        c.fillStyle = col;
        c.fillRect(6, 94, 23, 4);
        c.restore();
      }
    },
  ];
}

export function miPrint() {
  const designs = [
    exhibitPrint,
    ...foyerPrints,
    ...coffeePrints,
    ...doorPrints,
    ...workstationPrints,
    [
      'cafeteria',
      '#21414a',
      (c, t) => {
        c.save();
        c.scale(1, 3.1);
        t('FMI Bistro', 24, 39, 43, '#fff6dd');
        t('00.10.021', 323, 39, 24, '#ebbb7e');
        c.restore();
      },
    ],
    [
      'cafePlate',
      blue,
      (_, t) => {
        t('00.10.021', 18, 98, 80);
        t('Cafeteria', 20, 178, 42);
      },
    ],
    [
      'scripts',
      blue,
      (_, t) => {
        t('06    →', 21, 49, 71);
        t('Skriptenverkauf', 23, 137, 47);
        t('00.06.039    MPIC', 23, 203, 33);
      },
    ],
    notices(0),
    notices(1),
    notices(2),
    [
      'miInfo',
      blue,
      (_, t) => {
        t('Information', 26, 106, 82);
        t('00.10.013', 28, 181, 38, '#d4ebfb', 400);
      },
    ],
    [
      'study',
      graphite,
      (c, t) => {
        t('LERNRAUM', 25, 54, 49);
        for (let j = 0; j < 7; j++) {
          c.strokeStyle = colours[j];
          c.lineWidth = 6;
          c.beginPath();
          c.moveTo(0, 230 - j * 9);
          c.quadraticCurveTo(235, 24 + j * 13, 500, 237 - j * 22);
          c.stroke();
        }
      },
    ],
    [
      'exit',
      '#097956',
      (_, t) => {
        t('↑', 25, 113, 168);
        t('Ausgang', 145, 126, 69);
      },
    ],
    [
      'hs1',
      blue,
      (_, t) => {
        t('MI  HS 1', 23, 72, 93);
        t('Friedrich L. Bauer', 24, 153, 43);
        t('Hörsaal', 24, 199, 39, '#c7e1fa', 400);
      },
    ],
    [
      'board',
      '#183339',
      (c, t) => {
        t('f (x) = ax² + bx + c', 27, 53, 43, '#f4ebc9', 400);
        for (let i = 0; i < 4; i++) {
          c.strokeStyle = i === 1 ? '#e09565' : '#c3dacc';
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(60 + i * 24, 84);
          c.quadraticCurveTo(200, 340 - i * 24, 440 - i * 14, 81);
          c.stroke();
        }
      },
    ],
  ];
  for (let i = 5; i <= 12; i++)
    designs.push(['bay' + i, i % 3 === 0 ? '#dda927' : blue, (_, t) => t('' + i, i > 9 ? 42 : 135, 122, 208, '#fff', 400)]);
  return printShop(designs);
}
