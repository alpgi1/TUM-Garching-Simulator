// Small souvenir prints. Every stamp is also readable without colour.
const prints = {
  // Hidden places, a second set of cuts for the two-colour frames.
  beads: [
    '#613723', '#3c716e', '#ffedca',
    `<path fill="#f3c07d" d="M31 27H109V99H31Z"/><path d="M35 31H105V95H35Z"/>
    <path d="M45 31V95M62 31V95M79 31V95M96 31V95" fill="none" stroke="#fddc97" stroke-width="2"/>
    ${[2,1,3,2].map((n,i)=>[0,1,2,3,4].map(j=>`<circle cx="${45+i*17}" cy="${37+j*10+(j>=n?12:0)}" r="5" fill="${j>=n?'#ffcd68':'#ff7242'}"/>`).join('')).join('')}
    <path fill="#ecac5f" d="M31 47H109V50H31Z"/>`,
  ],
  glow: [
    '#213953', '#507287', '#fff1cb',
    `<path d="M29 31H111V99H29Z"/><path stroke="#baddda" stroke-width="4" d="M27 29h86M27 100h86"/>
    ${[26,40,32].map((h,i)=>`<g transform="translate(${37+i*24},0)">
    <path fill="#74a2b3" d="M5 34h8v9l5 4v38q0 7-9 7t-9-7V47l5-4Z"/>
    <rect x="2" y="${90-h}" width="14" height="${h}" rx="4" fill="#ffb843"/>
    <ellipse cx="9" cy="${91-h}" rx="7" ry="3" fill="#fff3a2"/>
    <path stroke="#fff9dd" d="M4 49v35M12 76h6m-4-7h4m-6-7h6m-4-7h4"/></g>`).join('')}`,
  ],
  shade: [
    '#284f4b', '#93cbc6', '#fff4db',
    `<circle cx="92" cy="46" r="18" fill="#fff19c"/>
    <path d="M24 64l20 9 72-13v47H24Z" fill="#689371"/><path d="M24 83h92v24H24Z" fill="#ffc16c"/>
    <ellipse cx="71" cy="96" rx="33" ry="5" fill="#904b37"/>
    <path fill="none" stroke="#8f3824" stroke-width="4" d="M34 70l6 17h15M103 70l-6 17H82M46 86v10m44-10v10"/>
    <path stroke="#183848" stroke-width="4" d="M70 31v64M52 73h36"/>
    <path d="M27 55l43-22 43 22v6H27Z"/><path fill="#f37343" d="M47 61v-6l23-22 23 22v6Z"/>
    <path fill="#fff1cd" d="M27 54h86v3H27Z"/>`,
  ],
  stars: [
    '#183661', '#294a77', '#ffe6ad',
    `<path d="M24 92L70 56 116 92v15H24Z"/>
    <path d="M34 105l25-36h22l25 36Z" fill="#ffb956"/>
    <path d="M44 97h52m-46-8h40m-36-7h32m-28-6h24" stroke="#5d3345" stroke-width="3"/>
    <rect x="59" y="46" width="22" height="17" rx="2" fill="#5aada3"/>
    <path fill="none" stroke="#fff4dd" stroke-width="3" d="M75 51q-10-4-10 4t10 4"/>
    ${[[42,40],[70,32],[99,45],[91,64],[46,64]].map(([x,y])=>`<path transform="translate(${x},${y})" fill="#ffefbe" d="M0-10 2-2 8 0 2 2 0 10-2 2-8 0-2-2Z"/>`).join('')}`,
  ],
  trays: [
    '#8f3628', '#eda94d', '#fff2d6',
    `<rect x="32" y="30" width="76" height="68" rx="6" fill="#bd582f"/>
    <circle cx="63" cy="64" r="26" fill="#fff6da"/><circle cx="63" cy="64" r="20" fill="#f5dbad"/>
    <path stroke="#57837a" stroke-width="4" fill="none" d="M80 54q-7-13-19-9M49 78q10 9 20 4"/>
    <path fill="#f4b15a" d="M50 61l18-9 9 15-16 7Z"/>
    <path stroke="#fff1ca" stroke-width="3" fill="none" d="M96 40v46m-4-46v14h8V40"/>
    <circle cx="58" cy="56" r="4"/><circle cx="67" cy="70" r="3" fill="#ed722f"/>`,
  ],
  prism: [
    '#553164', '#756599', '#ffedda',
    `<path d="M24 86l46-48 46 48v21H24Z"/>
    <path fill="none" stroke-linejoin="round" stroke="#ffcd5c" stroke-width="4" d="M32 43l32 21-32 19Zm76 0L76 64l32 19Z"/>
    <path stroke="#fff2cd" stroke-width="3" d="M70 31v64" stroke-dasharray="4"/>
    <path stroke="#f09769" stroke-width="3" d="M41 88h13m32 0h13M29 97h82"/>
    <circle cx="70" cy="64" r="4" fill="#fb865a"/>`,
  ],

  maple: [
    '#b93721',
    '#ffad35',
    '#ffe9b2',
    `
 <path d="M24 50h92v53H24z" fill="#32637a"/>
 <path d="M30 50h80v55H30zm17 0v52m22-52v55m22-55v55M25 67h91M25 84h91" fill="none" stroke="#ffe5a0" stroke-width="2"/>
 <path fill="#f88528" d="M33 59l9-13 9 1 4-9 13 3 6-7 12 9 9-2 10 14-4 14 7 11-27 4-31-2-21-9z"/>
 <path fill="#b93721" d="M58 69L38 53l17 4-9-18 17 10 9-21 7 22 17-11-7 21 15-6-24 23Z"/>
 <path d="M65 103l2-30-14-14 15 9 4-24 2 24 11-8-10 15 2 28z"/>
 `,
  ],
  rail: [
    '#145c92',
    '#82c7d4',
    '#fff4d7',
    `
 <path fill="#19466e" d="M24 107V72q0-43 46-43t46 43v35Z"/>
 <path stroke="#78b8cf" stroke-width="3" d="M26 78Q70 5 114 78" fill="none"/>
 <path fill="#88cbe0" d="M40 107l18-21h22l22 21h-9L78 91H62l-14 16Z"/>
 <rect x="44" y="46" width="52" height="48" rx="9" fill="#f6e8c1"/>
 <rect x="47" y="53" width="46" height="26" rx="4"/>
 <path stroke="#fff4d7" stroke-width="3" d="M70 52v27"/>
 <path fill="#8bbecb" d="M48 68V56h18zm26 9L90 60v16Z"/>
 <circle cx="53" cy="86" r="3"/><circle cx="87" cy="86" r="3"/>
 <path fill="#ffd069" d="M32 30l2 7 8 2-8 2-2 7-2-7-8-2 8-2zm69-2 2 4 5 1-5 2-2 6-2-6-5-2 5-1Z"/>
 `,
  ],
  lens: [
    '#6d3659',
    '#df8162',
    '#ffe8d6',
    `
 <circle cx="84" cy="50" r="22" fill="#ffce6d"/>
 <path d="M24 83V67l27-23 27 23 38-15v53H24Z" fill="#904863"/>
 <path d="M30 58l16-3 12 1-9 10zM24 96h92v10H24Z" fill="#5b304d"/>
 <path d="M51 58l7-9h22l8 9h11q6 0 6 6v26H35V64q0-6 7-6Z" fill="#ffeed7"/>
 <path d="M35 64h70v19H35Z"/>
 <circle cx="70" cy="73" r="20" fill="#fce8bd"/><circle cx="70" cy="73" r="16"/>
 <circle cx="65" cy="67" r="5" fill="#ffe5cc"/><path fill="#ffdab6" d="M40 32l2 8 7 2-7 2-2 8-2-8-8-2 8-2Z"/>
 `,
  ],
  lunch: [
    '#a93e20',
    '#f7a930',
    '#ffebc4',
    `
 <path d="M24 33l40 23L116 30v79H24Z" fill="#d2692a"/>
 <path d="M29 40l34 19 47-22v14L65 67 29 55Z" fill="#582937"/>
 <path d="M29 96h82v6H29Z"/>
 <path d="M37 69h51q24-9 21 8-3 11-25 12l-6 7H52Q40 93 37 69Z" fill="#fff3cd"/>
 <path d="M91 74q17-6 11 3l-14 7Z"/>
 <ellipse cx="64" cy="70" rx="26" ry="5" fill="#532733"/>
 <path d="M56 59q-8-7 1-14t0-14M72 59q-7-6 0-13t1-12" stroke="#ffedb9" stroke-width="4" fill="none"/>
 `,
  ],
  pedal: [
    '#17595b',
    '#a2c6af',
    '#fff5d5',
    `
 <circle cx="80" cy="51" r="18" fill="#ffbc46"/>
 <path d="M24 60l28-23 28 35 33-24 4 57H24Z" fill="#488581"/>
 <path d="M24 68l24-28 3-4 11 14-13-4-4 9-4-4Z" fill="#fff2cf"/>
 <path fill="#f5ba66" d="M24 76l92-7v37H24Z"/>
 <g fill="none" stroke="#103e4a" stroke-width="4"><circle cx="44" cy="83" r="16"/><circle cx="98" cy="83" r="16"/>
 <path d="M44 83l14-20h27L68 84Zm24 1L53 55h-8 17m36 28L81 53h13"/></g>
 `,
  ],
  chute: [
    '#293e67',
    '#76a8bb',
    '#fff0d6',
    `
 <path d="M24 48l46-22 46 22v57H24Z"/>
 <path d="M29 51l37-17v17zm44-17 37 17H73Z" fill="#f7cc71"/>
 <path fill="#5681a2" d="M26 59h87v8H26zm0 15h87v9H26z"/>
 <path d="M42 54Q46 89 108 98M98 54Q94 89 32 98" fill="none" stroke="#18283c" stroke-width="12"/>
 <path d="M42 54Q46 89 108 98M98 54Q94 89 32 98" fill="none" stroke="#fff1cd" stroke-width="7"/>
 <path fill="#f06834" d="M26 102h25v5H26zm60 0h25v5H86z"/>
 `,
  ],
};

export function printStamp(task) {
  const [ink, sky, paper, scene] = prints[task.id];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 148" aria-hidden="true">
 <g fill="${ink}">
 <path d="M13 10h114v128H13Z" stroke="${paper}" fill="${paper}" stroke-width="8" stroke-dasharray="4.3 4.3"/>
 <path fill="none" stroke="${ink}" stroke-width="2" d="M18 15h104v118H18Z"/>
 <path fill="${sky}" d="M24 21h92v86H24Z"/>
 ${scene}
 <text x="70" y="125" fill="${ink}" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="13" letter-spacing="2">${task.code}</text>
 </g></svg>`;
}

// A self-contained, scalable print for the completed collection. All labels
// come from the six authored targets, never from browser storage.
export function hiddenSheet(targets) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1450" width="1200" height="1450">
  <title>Garching • Hidden places</title>
  <rect width="1200" height="1450" fill="#fff9ec"/>
  <rect x="38" y="38" width="1124" height="1374" rx="14" fill="none" stroke="#ac5531" stroke-width="4"/>
  <g fill="#18384a" font-family="Georgia,serif">
  <text x="95" y="142" font-family="sans-serif" font-size="26" letter-spacing="6">GARCHING   /   CAMPUS PASSPORT</text>
  <text x="88" y="278" font-size="118" letter-spacing="-5">Hidden places.</text>
  <path d="M94 331H1106M94 1288H1106" stroke="#93764d" stroke-width="3" stroke-dasharray="9 8"/>
  ${targets.map((t,i) => {
    const x = 263 + (i % 3) * 337, y = 565 + Math.floor(i / 3) * 448;
    return `<g transform="translate(${x},${y})"><g transform="rotate(${i % 2 ? 5 : -5}) translate(-145 -153)">
    ${printStamp(t).replace('<svg ', '<svg width="290" height="306" ')}
    </g><text text-anchor="middle" y="212" font-size="38">${t.title}</text></g>`;
  }).join('')}
  <text x="95" y="1360" font-family="sans-serif" font-size="24" letter-spacing="4">BETWEEN LECTURES</text>
  <text x="1105" y="1360" font-family="sans-serif" font-size="24" letter-spacing="4" text-anchor="end">06 / 06</text>
  <g transform="translate(980,198) rotate(-12)" fill="#b63f24" stroke="#b63f24">
  <circle r="91" fill="none" stroke-width="4"/><circle r="81" fill="none" stroke-width="2"/>
  <path d="M-70 -12H70M-70 15H70" stroke-width="2"/>
  <g font-size="21" font-family="sans-serif" text-anchor="middle" letter-spacing="2"><text y="-30">TUM</text>
  <text y="8" font-size="16">GARCHING</text><text y="45">2026</text></g></g></g></svg>`;
}
