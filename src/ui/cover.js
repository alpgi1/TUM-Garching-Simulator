// A four-plane travel poster. Run before the 3D bundle so the cover can
// appear even while models are still loading. All coordinates in print units.
(() => {
  const root = document.querySelector('#loading .print');
  let seed = 29;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
  const scale = (x, y, s, art) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + art + '</g>';
  const leaf = (x, y, s, angle, color) =>
    '<use href="#print-leaf" transform="translate(' +
    Math.round(x) +
    ' ' +
    Math.round(y) +
    ') rotate(' +
    angle +
    ') scale(' +
    s +
    ')" fill="' +
    color +
    '"/>';
  const leaves = (x, y, w, h, n, palette) =>
    repeat(n, () => {
      const a = rnd() * Math.PI * 2,
        r = Math.sqrt(rnd());
      return leaf(
        x + w * Math.sin(a) * r,
        y + h * Math.cos(a) * r,
        (0.4 + rnd()).toFixed(2),
        Math.floor(rnd() * 360),
        palette[Math.floor(rnd() * palette.length)],
      );
    });
  const warm = ['#b23723', '#ed5727', '#cc4324', '#ff9834', '#ffb737'];
  const amber = ['#d44c21', '#f27926', '#ffb82e', '#ffd761'];
  function tree(x, y, s, colors) {
    return scale(
      x,
      y,
      s,
      `
  <path fill="${colors[1]}" d="M-23-315l44 3 19 24 31 5 38 36 8 48 10 15-25 34-30-8-27 21-55-1-24-17-37 14-50-24 9-27-15-19 25-42 23-5 24-37z"/>
  <path fill="${colors[2]}" d="M-110-211l46-39-19-4 42-46 61-12 11 22 40 6-24 29-20-6-38 36-32 7-5-13z"/>
  <path fill="#482c2a" d="M-10 1l5-90-4-50-43-48-36-14 40 9-20-43 30 55 31 24 1-52-23-44 24 33 12-60-6 79 8 61 24-26 8-54-16-29 20 24 22-38-21 52-5 33 54-45-59 70-26 40 6 113z"/>
  ${leaves(0, -242, 138, 88, 125, colors)}
  ${leaves(0, -168, 137, 37, 42, colors)}
 `,
    );
  }
  const student = `
 <path fill="#0d283b" d="M825 1064L800 810 773 1035l-93-17 53-343q9-76 85-105l96-39 95 18q113 18 123 70l45 226-12 189-68-5 11 35Z"/>
 <path fill="#23506b" d="M794 592q-54 21-56 99l-22 174 47 12 42-177 29-121zM1069 571l22 212 43 40 28-11-36-183q-8-42-57-58Z"/>
 <path fill="#377690" d="M791 595l-32 82-6 62-29 19 11-95q9-47 56-68Z"/>
 <path fill="#0e2b40" d="M720 790l49 26-48-10zM736 699l32 21-38-7zM1120 681l20-13 6 5zM1112 757l40-19 4 9z"/>
 <path fill="#183c55" d="M715 866l49 11-2 79-74 29zm393-15 61-28-15 166-45 16z"/>
 <path fill="#295774" d="M1127 819l33-6-4 60-27 11zM709 883l46 17-44-35z"/>
 <path fill="#c7784d" d="M917 503l-6-83 110-18-1 35 14 29-16 5-6 35-30 3-9 32Z"/>
 <path fill="#3c2226" d="M880 451q-31-30-7-43-9-33 12-38-4-23 23-20 21-34 46-13 27-25 40 4 37-6 33 20 31 16 6 36l-11 38-17-18-5 32-26 17-11 34-71 2Z"/>
 <g fill="#221e27">${repeat(27, i => '<circle cx="' + (889 + (i % 7) * 17) + '" cy="' + (386 + Math.floor(i / 7) * 28 + rnd() * 17) + '" r="' + (18 + 10 * rnd()) + '"/>')}</g>
 <path fill="#1d2731" d="M866 442q-2-93 65-101 72-11 74 81l-11 5q-5-83-60-77-50 13-54 88Z"/>
 <path fill="none" stroke="#fdac49" stroke-width="4" d="M868 410q22-88 88-65"/>
 <ellipse fill="#101d2b" cx="991" cy="434" rx="33" ry="43"/>
 <ellipse fill="#52606a" cx="999" cy="434" rx="26" ry="38"/>
 <ellipse fill="#f3a133" cx="1003" cy="434" rx="21" ry="30"/>
 <ellipse fill="#723724" cx="1010" cy="434" rx="10" ry="21"/>
 <g class="scarf-tail"><path fill="#ac301f" d="M857 513q-173 27-205 9-60-42-126-5 44-1 78 30 30 31 90 23 84-10 150 6z"/>
 <path fill="#eb5222" d="M863 519q-104 18-174 18-41 0-73-20 35 56 124 35l121 5z"/>
 </g><path fill="#aa2c1b" d="M827 568l25-48 18-25c8-6 53-18 77-11l66 10 19 46-5 38-125 24z"/>
 <path fill="#f25723" d="M842 531l22-41q68-19 110 0l44 9-88 11-28 17 111 2-59 20z"/>
 <path fill="#ffb332" d="M784 617q24-60 61-56l192 13 16 50-28 8-12-36-155-4-33 41Z"/>
 <path fill="none" stroke="#41252b" stroke-width="17" d="M891 608q21-80 69 1"/>
 <path fill="#9c481c" d="M812 642q2-52 62-51l148 6q57 5 56 59l-6 265-37 53-235-20z"/>
 <path fill="#ea8c20" d="M774 628q9-43 68-40l146 7q40 2 44 38l4 274q0 48-40 50l-211-6q-42 0-32-66z"/>
 <path fill="#ffbf3e" d="M777 621q4-34 64-34l149 7q38 5 39 48l-4 82-239-4-21-19Z"/>
 <path fill="#ffd974" d="M773 630q1-45 75-42l76 6-108 10-35 42-15 58z"/>
 <path fill="#68321e" d="M804 590l25-3-7 157-22-1zm162 3 24 2-1 154-20-1zM867 646l68 2v38l-70-2z"/>
 <path fill="#ffda86" d="M879 657h44v13h-44zM794 692l32 1v18l-32-1zM966 694h28v18h-28z"/>
 <path fill="#90441d" d="M797 699h22v6h-22zM969 700h22v6h-22zM771 789q0-30 35-30l168 6q35 3 36 34v91q0 32-28 32H796q-40 0-34-43Z"/>
 <path fill="#ffaf2b" d="M765 796q3-31 31-31l166 5q27 1 32 25l2 91q0 27-25 27l-182-2q-35-1-32-39Z"/>
 <path fill="#492627" d="M776 789l202 6 1 7-203-6zM951 797h11v31h-11z"/>
 <circle cx="850" cy="853" r="44" fill="#ffe59a"/><circle cx="850" cy="853" r="37" fill="#1a4958"/>
 <path fill="#ffe59a" d="M821 866l20-38 11 22 13-16 16 32Z"/>
 <path fill="#ac431e" d="M753 927l283 3-5 42-26 11-232-10z"/>
 <path fill="#803517" d="M1036 744l44-3v146l-48 13z"/>
 <path fill="#f15129" d="M1080 778l24-4-2 64-21 3z"/>
`;

  const facade = `
 <path fill="#f1c292" d="M985 470l159-36 252-66 254-150v480l-665 14Z"/>
 <path fill="#305566" d="M1023 495l528-145 86 322-614 27Z"/>
 <path fill="#27678b" d="M1092 315l225-82v428l-225 15Z"/>
 <path fill="#568ba0" d="M1110 312l192-77v116l-192 112Z"/>
 <path fill="#fcbb64" d="M1130 464l156-103-36 46 78-15-6 133-143 22-49-33Z"/>
 ${leaves(1248, 482, 100, 95, 134, amber)}
 <path stroke="#112f45" fill="none" stroke-width="5" d="M1093 315l226-84M1110 680V307m41-14v390m49-406v393m51-412v412m49-434v443M1090 394l235-71m-235 143 242-59m-242 141 250-48m-250 115 251-31"/>
 <path fill="#ffdda0" d="M1040 314l59-17v384l-48 5zM1287 254l29-21v444l-24 7Z"/>
 <path fill="#1e3c50" d="M1065 611l202-14 40 54-215 2Z"/>
 <path fill="#f9ca8d" d="M1092 648l191-5v7l-191 6Z"/>
 <path fill="#e69f69" d="M1289 328Q1438 167 1650 157v522l-368 5Z"/>
 <path fill="#ffe1a1" d="M1278 339Q1423 132 1650 88v224q-252 26-372 102Z"/>
 <path fill="#1e4156" d="M1289 426q103-91 361-109v359l-361 5Z"/>
 <path fill="#40758a" d="M1316 422q133-82 299-89l-285 235Z"/>
 <path fill="#a83c25" d="M1461 481l77-46 97-3-7 214-80-2-36-54-100-20Z"/>
 ${leaves(1541, 505, 135, 105, 108, warm)}
 <path d="M1296 480q129-72 360-87m-359 154q148-51 349-56m-351 121q146-21 347-25
  M1328 399v283m39-301v300m47-321v319m66-334v331m78-342v345" stroke="#122d43" fill="none" stroke-width="7"/>
 <path fill="#ffd797" d="M1300 400l14-4v292l-14 2zM1382 367l22-8v332l-22 1zM1503 334l34-13v371l-34-4z"/>
 <path fill="#b16442" d="M1382 370l8-5v324l-8 1zM1503 331l11-4v361l-11-3z"/>
 <path fill="#132f40" d="M1315 312l11-12v43l-11 10zm62-55 16-12v64l-16 7zm90-56 24-12v84l-24 9zm104-44 35-12v95l-35 8Z"/>
 <path fill="none" stroke="#dc9859" stroke-width="3" d="M1288 366q168-185 369-201M1292 391q149-123 364-133"/>
 <path fill="#ffa834" d="M1351 429l13-4v228l-13 3zm90-30 23-5v254l-23 3Z"/>
`;
  const crowd = (x, y, s, color) =>
    scale(
      x,
      y,
      s,
      `
  <path fill="#17344a" d="M-15-65l30-6 9 65 9 4-2 2H13L-4-48 -8-2 -23 0Z"/>
  <path fill="${color}" d="M-21-99l13-15h20l9 10 5 54h-8l-5-23-1 16-36-1Z"/>
  <circle fill="#281f29" cx="1" cy="-123" r="13"/><path fill="#b8481c" d="M-15-111h29l-2 7h-24z"/>
  <rect x="-18" y="-101" width="32" height="38" rx="8" fill="#163347"/>
  <path stroke="#f6ad4f" stroke-width="3" d="M-11-80h18"/>
`,
    );
  const cycle = scale(
    511,
    807,
    0.91,
    `
 <g fill="none" stroke="#163045" stroke-width="6">
 <circle r="35" cx="-51" cy="-35"/><circle r="35" cx="53" cy="-35"/>
 <path stroke-width="4" d="M-51-35l19-38 66-1-36 46-49-7m49 7-35-56h-11 23m78 49-30-63h18"/>
 </g>
 <path fill="none" stroke="#132b40" stroke-width="15" d="M-18-88l39 13-27 53 13-1M-29-85l24 35-29 17h12"/>
 <path fill="#d94221" d="M-42-90l33-52 28 11-27 51Z"/>
 <path stroke="#a83323" stroke-width="11" fill="none" d="M8-128l11 22 24 6"/>
 <path fill="#163346" d="M-47-96q-15-7-10-17l24-32 19 5-23 42z"/>
 <circle r="13" cx="17" cy="-146" fill="#132d40"/>
`,
  );
  const road = `
 <path fill="#efe0b3" d="M-60 670H1660v394H-60Z"/>
 <path fill="#ffd483" d="M-60 680l805 7-650 380H-60Z"/>
 <path fill="#df995d" d="M1100 680l560 26v358H959Z"/>
 <path fill="#916c59" d="M1620 726l-364-20 354 2zm20 137-394-43 117-2 275 21zm-165 162-373-220 399 145 124-32 10 84zm-1478-75 461-144L87 966l296-31-78 93H-20Z"/>
 <path fill="#e7ad6e" d="M129 1030l622-345-437 276 461-260-396 329Z"/>
 <path fill="none" stroke="#9c664f" opacity=".55" stroke-width="2" d="M334 1017l471-335m-164 354 216-348m58 0 313 335m-215-331 625 295M-19 797H1650M0 749h1600M-20 883h1640M0 716h1600"/>
 <path fill="#754238" d="M1088 781l373 37-107-28 238 7-130-46-264-30 420 23v216L1270 842zM-22 839l302-117-309 49zM-25 957l462-171 161-2-233 46 71-2z"/>
 ${repeat(184, () => leaf(rnd() * 1680, 711 + rnd() * 345, '.8 .32', Math.round(rnd() * 45 - 20), warm[Math.floor(rnd() * 4)]))}
 <path fill="#965a46" d="M1081 766l189-7 116 25Z"/>
 ${crowd(1199, 737, 0.66, '#da4320')}${crowd(1249, 746, 0.78, '#e2852a')}
 ${crowd(629, 718, 0.55, '#1b4f64')}${crowd(663, 718, 0.47, '#d94620')}
 ${cycle}
`;
  const sunrise = `
 <circle fill="#ffcf54" cx="992" cy="331" r="243"/>
 <path fill="#fff6d8" d="M746 227l309 4 185-12-123-5-43-13-61 7-136 1-21 10zM-28 566l484-8-149 14 114 7-449 4z"/>
 <path fill="#6193a0" d="M-49 580l105-38 99 45 38-20 87 27 101-64 32 13 54-50 37 26 52-67 57 29 32-19 146 99 97-92 133 106 151-38v188H-49Z"/>
 <path fill="#fff3cd" d="M289 588l94-58 24 14 60-51 37 26 52-67 57 29 32-19 146 99-139-69 14 25-57-17-41-30-11 45-14-26-52 65 4-16-30-23-37 45-2-10-62 28 19-22Z"/>
 <path fill="#447482" d="M-24 611l246-30 76 41 126-38 63 12 188-77 121 62 126-71 237 100v90H-24Z"/>
 <path fill="#294f62" d="M-50 629l266-8 113-19 183 32 165-72 97 12 90 40 196-66 93 9v131H-50z"/>
 <path fill="#ffc16b" d="M180 650l111-8v-23l17-4v27l149-6v-10l87-6 21 5v10l102-6v-26l104-5 25 8v89H180Z"/>
 <path fill="#204759" d="M276 663l180-9v8l-184 7zm198-27 68-6v11l-68 5zm201-27 88-5v8l-88 5zm0 22 88-5v8l-88 5z"/>
 <g fill="#183347"><use href="#print-bird" transform="translate(705 171) scale(.8)"/><use href="#print-bird" transform="translate(772 130) scale(1.3)"/><use href="#print-bird" transform="translate(792 187) scale(.7)"/><use href="#print-bird" transform="translate(852 138) scale(.52)"/></g>
`;
  const foliage =
    tree(185, 722, 0.58, amber) +
    tree(355, 709, 0.43, warm) +
    tree(413, 707, 0.33, amber) +
    tree(480, 696, 0.23, amber) +
    tree(546, 683, 0.22, warm) +
    tree(708, 688, 0.29, amber) +
    tree(1359, 752, 0.84, amber) +
    tree(1568, 828, 1.53, warm) +
    tree(-28, 835, 1.02, warm);
  const frame = `
 <path fill="#652c2a" d="M1530-35l64 280L1282 156l-102 5 123 12 231 78 90 84V-25Z"/>
 <path fill="#d4411d" d="M1128-30l94 101-7 37 103 20-9 37 50 30 88-22 33 31 153-24V-40Z"/>
 ${leaves(1467, 59, 365, 161, 450, warm)}
 ${leaves(1610, 218, 162, 94, 105, amber)}
 ${leaves(8, -18, 179, 73, 125, amber)}
 ${leaf(1069, 129, 1.6, 64, '#be3c1f')}${leaf(1203, 156, 1, 122, '#dc5520')}${leaf(1307, 273, 1.6, 195, '#de421e')}
 <path fill="#102c3d" d="M-40 880l121-25-37 39 113-34-1 21 32-8-63 63 122-20-50 42 204-9-83 43 245 59H-40ZM1650 930l-209-63 52 45-96-16 71 52-174-16 52 41-123-3 100 58h327Z"/>
 ${leaves(3, 963, 210, 82, 107, ['#0d2639', '#174457', '#af391d'])}
 ${leaves(1568, 986, 210, 81, 90, ['#0d2639', '#174457', '#c34f22'])}
`;
  root.innerHTML = `<svg viewBox="0 0 1600 1000" preserveAspectRatio="none" width="100%" height="100%">
 <defs>
 <path id="print-leaf" d="M-14 0L-8-3-12-9-2-6 4-17 7-9 14-13 10-1 17 2 6 6 7 11 1 8-7 15-6 5-13 7-9 2-23 5Z"/>
 <path id="print-bird" d="M-20-6Q-8-7 0 3Q9-6 23-4Q8-2 0 10Q-6-2-20-6"/>
 </defs>
 <g class="distance">${sunrise}</g>
 <g>${facade}${road}${foliage}</g>
 <g class="traveller">${student}</g>
 <g class="branches">${frame}</g>
 <g class="wind">${leaf(688, 230, 1.13, 0, '#e96522')}${leaf(1188, 480, 1.4, 0, '#e99e24')}${leaf(441, 474, 0.75, 0, '#d33e1a')}${leaf(1452, 178, 1.6, 0, '#ce4724')}</g>
 </svg>`;
  const grain = document.createElement('canvas');
  grain.width = grain.height = 164;
  const ctx = grain.getContext('2d');
  const pixel = ctx.createImageData(164, 164);
  for (let i = 0; i < pixel.data.length; i += 4) {
    const v = rnd() < 0.48 ? 12 : 246;
    pixel.data.set([v, v, v, rnd() * 19], i);
  }
  ctx.putImageData(pixel, 0, 0);
  root.parentElement.style.setProperty('--grain', 'url(' + grain.toDataURL() + ')');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    root.parentElement.onpointermove = e => {
      if (e.pointerType !== 'mouse') return;
      root.style.setProperty('--px', (e.clientX / innerWidth - 0.5) * 18 + 'px');
      root.style.setProperty('--py', (e.clientY / innerHeight - 0.5) * 11 + 'px');
    };
  }
})();
