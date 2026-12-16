import { fabrics } from '../autumn/outfits.js';

// Each layer has its own inks in shade, sunlight and reflected light.
// Keep the original edition's colours for each default garment.
function tint(base, light, share) {
  return (
    '#' +
    [0, 2, 4]
      .map(i => {
        const a = Number.parseInt(base.slice(i, i + 2), 16),
          b = Number.parseInt(light.slice(i, i + 2), 16);
        return Math.round(a + (b - a) * share)
          .toString(16)
          .padStart(2, '0');
      })
      .join('')
  );
}
function dyes(style, key, defaults, weights) {
  if (!style[key]) return defaults;
  return weights.map(w => tint(fabrics[key][style[key]], w < 0 ? '0e2032' : 'ffdf92', Math.abs(w)));
}
export function traveller(style, repeat, rnd) {
  const coat = dyes(
    style,
    'coat',
    ['#0d283b', '#23506b', '#377690', '#0e2b40', '#183c55', '#295774'],
    [-0.65, -0.08, 0.32, -0.7, -0.31, 0.1],
  );
  const bag = dyes(
    style,
    'bag',
    ['#ffb332', '#9c481c', '#ea8c20', '#ffbf3e', '#ffd974', '#90441d', '#ffaf2b', '#ac431e', '#803517'],
    [0.11, -0.41, -0.09, 0.18, 0.52, -0.58, 0.04, -0.35, -0.67],
  );
  const scarf = dyes(style, 'scarf', ['#ac301f', '#eb5222', '#aa2c1b', '#f25723'], [-0.25, 0.04, -0.14, 0.2]);
  const hair = dyes(style, 'hair', ['#3c2226', '#221e27'], [0.11, -0.32]);
  const skin = style.skin ? '#' + fabrics.skin[style.skin] : '#c7784d';
  const glasses = [1, 2].includes(style.gear)
    ? `
    <g fill="none" stroke="#181f2d" stroke-width="7">
     <path d="M985 424l49 7"/><path d="M1022 425q22-7 14 21l-5 5q-12 0-9-26"/>
    </g><path fill="#fff2b0" d="M1028 431l6-1-5 12z"/>`
    : '';
  const hat =
    style.head === 1
      ? `
   <circle cx="934" cy="301" r="31" fill="${scarf[3]}"/>
   <path fill="${scarf[0]}" d="M854 415Q838 301 939 296Q1022 293 1039 384Z"/>
   <path fill="${scarf[1]}" d="M880 386Q880 302 958 297Q1022 297 1039 380Z"/>
   <path fill="${scarf[3]}" d="M851 388q77-41 190-24l8 40q-98-13-191 26Z"/>
   <path fill="none" stroke="${scarf[0]}" stroke-width="4" opacity=".58" d="M865 388l6 34m9-39 6 34m9-39 6 34m9-39 6 34m9-36 6 32m9-35 6 31m10-34 5 31m10-31 6 29m9-29 5 29m10-29 5 31m10-29 6 30m9-31 5 32"/>
   <path fill="#fff1ce" d="M1009 364h23l6 24h-24z"/><path fill="#71341e" d="M1016 379l5-10 3 6 3-4 4 8z"/>`
      : style.head === 2
        ? `
   <path fill="${coat[0]}" d="M853 413q-4-97 87-105 85-10 100 82Z"/>
   <path fill="${coat[1]}" d="M911 390q-1-68 49-82 68 0 80 82Z"/>
   <path fill="${coat[2]}" d="M959 309q62 2 81 81l-23-3q-11-60-58-78Z"/>
   <path fill="${coat[4]}" d="M984 393q93-33 132 14-50-14-87 6z"/>
   <path fill="#ffca78" d="M1000 384l12-24 8 15 7-10 6 17z"/>`
        : '';
  const braid =
    style.head === 3
      ? `
   <path fill="${hair[0]}" d="M910 441q-63 2-68 69-22 8-14 40-23 27-9 49-1 27-21 45 63-3 61-52 36-13 18-51 49-11 38-79Z"/>
   <path fill="${hair[1]}" d="M905 453q-92 35-30 78zm-26 77q-44 0-41 43zm-21 43-34 44q41-19 34-44"/>
   <path fill="${scarf[1]}" d="M809 602l43 17 6-14-43-14z"/>`
      : '';
  const summit = style.trim
    ? `
   <g transform="translate(769 568) rotate(3)">
    <rect x="0" y="0" width="297" height="96" rx="33" fill="#163340"/>
    <path d="M46 0h210q33 0 36 44L66 48Z" fill="#286054"/>
    <path fill="#db9140" d="M89 0h18v96H89zM236 0h18v96h-18Z"/>
    <path fill="#ffdd89" d="M89 3h7v44h-7zM236 3h7v44h-7Z"/>
    <ellipse cx="39" cy="48" rx="39" ry="48" fill="#f3b359"/>
    <path fill="none" stroke="#254346" stroke-width="8" d="M60 11C0-16-13 94 43 90c44-4 34-76-3-69-30 4-24 58-1 53 24-4 12-46-2-29l1 14"/>
   </g>
   ${repeat(6, i => '<circle cx="' + (920 + (i % 3) * 24) + '" cy="' + (851 + Math.floor(i / 3) * 26) + '" r="10" stroke="#ffedb9" stroke-width="3" fill="' + ['#f37c35', '#215877', '#80334a', '#a9472a', '#2e7160', '#233141'][i] + '"/>')}`
    : '';

  return `
 <path fill="${coat[0]}" d="M825 1064L800 810 773 1035l-93-17 53-343q9-76 85-105l96-39 95 18q113 18 123 70l45 226-12 189-68-5 11 35Z"/>
 <path fill="${coat[1]}" d="M794 592q-54 21-56 99l-22 174 47 12 42-177 29-121zM1069 571l22 212 43 40 28-11-36-183q-8-42-57-58Z"/>
 <path fill="${coat[2]}" d="M791 595l-32 82-6 62-29 19 11-95q9-47 56-68Z"/>
 <path fill="${coat[3]}" d="M720 790l49 26-48-10zM736 699l32 21-38-7zM1120 681l20-13 6 5zM1112 757l40-19 4 9z"/>
 <path fill="${coat[4]}" d="M715 866l49 11-2 79-74 29zm393-15 61-28-15 166-45 16z"/>
 <path fill="${coat[5]}" d="M1127 819l33-6-4 60-27 11zM709 883l46 17-44-35z"/>
 <path fill="${skin}" d="M917 503l-6-83 110-18-1 35 14 29-16 5-6 35-30 3-9 32Z"/>
 <path fill="${hair[0]}" d="M880 451q-31-30-7-43-9-33 12-38-4-23 23-20 21-34 46-13 27-25 40 4 37-6 33 20 31 16 6 36l-11 38-17-18-5 32-26 17-11 34-71 2Z"/>
 <g fill="${hair[1]}">${repeat(27, i => '<circle cx="' + (889 + (i % 7) * 17) + '" cy="' + (386 + Math.floor(i / 7) * 28 + rnd() * 17) + '" r="' + (18 + 10 * rnd()) + '"/>')}</g>
 ${hat}${glasses}
 ${
   [0, 2].includes(style.gear)
     ? `
 <path fill="#1d2731"  d="M866 442q-2-93 65-101 72-11 74 81l-11 5q-5-83-60-77-50 13-54 88Z"/>
 <path fill="none" stroke="#fdac49" stroke-width="4" d="M868 410q22-88 88-65"/>
 <ellipse fill="#101d2b" cx="991" cy="434" rx="33" ry="43"/>
 <ellipse fill="#52606a" cx="999" cy="434" rx="26" ry="38"/>
 <ellipse fill="#f3a133" cx="1003" cy="434" rx="21" ry="30"/>
 <ellipse fill="#723724" cx="1010" cy="434" rx="10" ry="21"/>
`
     : ''
 }
 <g class="scarf-tail"><path fill="${scarf[0]}" d="M857 513q-173 27-205 9-60-42-126-5 44-1 78 30 30 31 90 23 84-10 150 6z"/>
 <path fill="${scarf[1]}" d="M863 519q-104 18-174 18-41 0-73-20 35 56 124 35l121 5z"/>
 </g><path fill="${scarf[2]}" d="M827 568l25-48 18-25c8-6 53-18 77-11l66 10 19 46-5 38-125 24z"/>
 <path fill="${scarf[3]}" d="M842 531l22-41q68-19 110 0l44 9-88 11-28 17 111 2-59 20z"/>
 ${braid}
 <path fill="${bag[0]}" d="M784 617q24-60 61-56l192 13 16 50-28 8-12-36-155-4-33 41Z"/>
 <path fill="none" stroke="#41252b" stroke-width="17" d="M891 608q21-80 69 1"/>
 <path fill="${bag[1]}" d="M812 642q2-52 62-51l148 6q57 5 56 59l-6 265-37 53-235-20z"/>
 <path fill="${bag[2]}" d="M774 628q9-43 68-40l146 7q40 2 44 38l4 274q0 48-40 50l-211-6q-42 0-32-66z"/>
 <path fill="${bag[3]}" d="M777 621q4-34 64-34l149 7q38 5 39 48l-4 82-239-4-21-19Z"/>
 <path fill="${bag[4]}" d="M773 630q1-45 75-42l76 6-108 10-35 42-15 58z"/>
 <path fill="#68321e" d="M804 590l25-3-7 157-22-1zm162 3 24 2-1 154-20-1zM867 646l68 2v38l-70-2z"/>
 <path fill="#ffda86" d="M879 657h44v13h-44zM794 692l32 1v18l-32-1zM966 694h28v18h-28z"/>
 <path fill="${bag[5]}" d="M797 699h22v6h-22zM969 700h22v6h-22zM771 789q0-30 35-30l168 6q35 3 36 34v91q0 32-28 32H796q-40 0-34-43Z"/>
 <path fill="${bag[6]}" d="M765 796q3-31 31-31l166 5q27 1 32 25l2 91q0 27-25 27l-182-2q-35-1-32-39Z"/>
 <path fill="#492627" d="M776 789l202 6 1 7-203-6zM951 797h11v31h-11z"/>
 <circle cx="850" cy="853" r="44" fill="#ffe59a"/><circle cx="850" cy="853" r="37" fill="#1a4958"/>
 <path fill="#ffe59a" d="M821 866l20-38 11 22 13-16 16 32Z"/>
 <path fill="${bag[7]}" d="M753 927l283 3-5 42-26 11-232-10z"/>
 <path fill="${bag[8]}" d="M1036 744l44-3v146l-48 13z"/>
 <path fill="#f15129" d="M1080 778l24-4-2 64-21 3z"/>
 ${summit}
`;
}
