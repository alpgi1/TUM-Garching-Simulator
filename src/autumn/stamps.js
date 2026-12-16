// Six small souvenir prints. Every stamp is also readable without colour.
const prints = {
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
