import { printShop } from './fittings.js';

// Independent diagrams and labels to occupy the measured picture panels.
// Original profiles of the 26 scientists are not reproduced.
export function platformPrint() {
  const items = [];
  const labels = ['Wellen', 'Mathematik', 'Optik', 'Geometrie', 'Schwingung', 'Astronomie', 'Teilchen', 'Strömung'];
  for (let i = 0; i < 8; i++)
    items.push([
      'poster' + i,
      ['#c7863c', '#4b9fab', '#dda84c', '#5c9a9e'][i % 4],
      (ctx, t) => {
        const ink = '#243849';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.75;
        ctx.save();
        ctx.scale(0.695, 1);
        for (let j = 0; j < 3; j++) {
          ctx.beginPath();
          if (i % 3 === 0)
            for (let k = 0; k < 660; k++) ctx.lineTo(30 + k, 124 + 58 * Math.sin(0.018 * k + i + j * 0.3) * Math.cos(k / 92));
          else if (i % 3 === 1) {
            ctx.ellipse(351, 121, 204 - j * 29, 59, (j - 1) * 0.42, 0, 2 * Math.PI);
          } else {
            for (let k = 0; k < 24; k++)
              ctx.lineTo(395 + 128 * Math.cos(k * 1.73 + j * 0.58), 122 + 79 * Math.sin(k * 1.73 + j * 0.58));
          }
          ctx.stroke();
        }
        ctx.restore();
        t(labels[i], 18, 22, 17, ink, 600);
        t('FORSCHUNGSZENTRUM   /   GARCHING', 18, 221, 10, ink, 500);
        ctx.fillStyle = '#192b41';
        for (let j = 1; j < 4; j++) ctx.fillRect(125 * j, 0, 1, 244);
      },
    ]);
  items.push(
    ['sos', '#eeeae0', (_, t) => t('SOS', 18, 130, 183, '#c5262b')],
    [
      'name',
      '#242e39',
      (c, t) => {
        // March 2024 photos 1–3 show a white directory with a dark name strip.
        c.fillStyle = '#e9e9dc';
        c.fillRect(0, 0, 500, 164);
        c.scale(1, 1.91);
        t('U6', 12, 20, 24, '#135992');
        t('Technische Universität München', 75, 19, 21, '#282d30');
        t('Maschinenwesen    •    Mathematik', 75, 45, 19, '#282d30', 400);
        t('Informatik     •     Mensa     •     Bus', 75, 67, 19, '#282d30', 400);
        t('Garching-Forschungszentrum', 12, 107, 33);
      },
    ],
    [
      'info',
      '#141c26',
      (ctx, t) => {
        ctx.fillStyle = '#203c91';
        ctx.fillRect(131, 20, 349, 201);
        ctx.fillStyle = '#fcf6de';
        ctx.beginPath();
        ctx.arc(65, 121, 51, 0, 2 * Math.PI);
        ctx.fill();
        ctx.strokeStyle = '#162238';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(47, 101);
        ctx.lineTo(65, 121);
        ctx.lineTo(99, 114);
        ctx.stroke();
        t('U6', 147, 68, 49, '#a5e1ff');
        t('Klinikum', 232, 73, 43);
        t('Großhadern', 231, 142, 42);
        t('über Marienplatz', 153, 188, 26, '#e4ebfc', 400);
      },
    ],
    [
      'cab',
      '#141f26',
      (_, t) => {
        t('U6  Klinikum Großhadern', 10, 119, 58, '#ffae46');
      },
    ],
    [
      'go',
      '#202631',
      (_, t) => {
        t('↑  Ausgang', 21, 82, 67, '#ffe880');
        t('MW  ·  Mensa  ·  Bus', 23, 163, 41);
      },
    ],
    [
      'network',
      '#eeeede',
      (ctx, t) => {
        t('München', 16, 27, 23, '#193651');
        for (let i = 0; i < 8; i++) {
          ctx.lineWidth = 4;
          ctx.strokeStyle = ['#007653', '#da493d', '#4487c4', '#953362'][i % 4];
          ctx.beginPath();
          ctx.moveTo(i * 46 + 64, 47);
          for (let j = 0; j < 6; j++) ctx.lineTo(83 + i * 48 + 72 * Math.sin(i + j * 0.74), 50 + j * 32);
          ctx.stroke();
        }
      },
    ],
    [
      'pay',
      '#165388',
      (_, t) => {
        t('MVV', 18, 55, 53);
        t('Fahrkarten', 17, 160, 63);
      },
    ],
    [
      'lift',
      '#274a61',
      (_, t) => {
        t('↑ ↓', 38, 114, 159);
        t('Lift', 264, 113, 118);
      },
    ],
  );
  return printShop(items);
}
