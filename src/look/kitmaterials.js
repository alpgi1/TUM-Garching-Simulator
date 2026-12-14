// kitmaterials.js: the surfaces hand-modelled buildings are made of. Shared by the bake (tools/models writes each
// triangle's material as an index into this list) and the shader (src/look/kit.js). No imports, so Node can read it.
//
// Every surface has a colour (sRGB), roughness, metalness, a photographed texture (a layer of the facade set, how many
// metres one repeat covers and how much of its variation shows) and a pattern drawn by the shader in the part's own
// coordinates, u along and v up, in metres:
//
//   panel   [w, h, gap]       sheet or stone panels with dark joints
//   rib     [w, depth]        standing seams or corrugation along v
//   stripe  [w]               alternating bars of `color` and `color2`
//   glass   [w, h, frame, storey]   panes in a frame of `color2`; storey = height of the rooms behind
//   cell    [w, h, gap]       solar panels
export const KIT = [
  { name: 'plaster', color: '#ecebe6', rough: 0.9, tex: ['plaster', 0.9, 0.1], pattern: 'panel', p: [3.1, 3.12, 0.012] },
  { name: 'whitePanel', color: '#e6e6e2', rough: 0.5, pattern: 'panel', p: [1.25, 1.1, 0.008] },
  { name: 'greyPanel', color: '#9ca3a8', rough: 0.42, metal: 0.5, pattern: 'panel', p: [2.2, 2.45, 0.02] },
  { name: 'whiteSteel', color: '#eceeec', rough: 0.4 },
  { name: 'darkSteel', color: '#30343a', rough: 0.5, metal: 0.3 },
  { name: 'greySteel', color: '#8d9397', rough: 0.45, metal: 0.5 },
  { name: 'louvre', color: '#66727f', rough: 0.4, metal: 0.5 },
  { name: 'concrete', color: '#d4d3cd', rough: 0.85, tex: ['concrete', 2.4, 0.22] },
  { name: 'darkConcrete', color: '#8f8c85', rough: 0.9, tex: ['concrete', 2.4, 0.6] },
  { name: 'seamDark', color: '#646a6f', rough: 0.45, metal: 0.6, pattern: 'rib', p: [0.55, 0.02] },
  { name: 'ribLight', color: '#c6cacb', rough: 0.42, metal: 0.45, pattern: 'rib', p: [0.33, 0.03] },
  { name: 'ribDark', color: '#5c6267', rough: 0.5, metal: 0.4, pattern: 'rib', p: [0.28, 0.04] },
  { name: 'gravel', color: '#a7a297', rough: 0.95, tex: ['pebbles', 1.5, 1] },
  { name: 'sedum', color: '#6d7f3c', rough: 0.95, tex: ['sedum', 0.9, 1] },
  { name: 'bitumen', color: '#55544f', rough: 0.95, tex: ['bitumen', 4, 0.8] },
  { name: 'solar', color: '#1b2436', rough: 0.2, metal: 0.2, pattern: 'cell', p: [1, 1.65, 0.035] },
  // glass: dark frames, white frames, large panes, the blue atrium roofs, shop-front doors
  { name: 'glassDark', color: '#20262b', color2: '#3a4047', rough: 0.05, pattern: 'glass', p: [1.25, 1.6, 0.06, 3.3] },
  { name: 'glassWhite', color: '#20262b', color2: '#e8eae8', rough: 0.05, pattern: 'glass', p: [1.5, 2.1, 0.07, 4.2] },
  { name: 'glassTall', color: '#20262b', color2: '#596168', rough: 0.05, pattern: 'glass', p: [1.85, 3.55, 0.07, 7.2] },
  { name: 'glassBlue', color: '#31597f', color2: '#dfe4e6', rough: 0.07, pattern: 'glass', p: [1.2, 1.9, 0.07, 6] },
  { name: 'glassDoor', color: '#20262b', color2: '#2b3036', rough: 0.05, pattern: 'glass', p: [1.1, 2.35, 0.09, 3.4] },
  { name: 'ribbon', color: '#20262b', color2: '#a3a9ad', rough: 0.05, pattern: 'glass', p: [1.25, 2.2, 0.06, 3.26] },
  // the striped frames: Daniel Buren's bars are 8.7 cm wide
  { name: 'buren', color: '#f1efe9', color2: '#b9211f', rough: 0.55, pattern: 'stripe', p: [0.087] },
  { name: 'letters', color: '#3b4046', rough: 0.5 },
  { name: 'blue', color: '#2f6fb2', rough: 0.55 },
  { name: 'white', color: '#f2f2ef', rough: 0.55 },
  { name: 'terracotta', color: '#b4563f', rough: 0.85, tex: ['plaster', 1.2, 0.4] },
  { name: 'lawn', color: '#86a94f', rough: 0.95, ground: ['lawn', 2] },
  { name: 'plate', color: '#c7c4bb', rough: 0.9, ground: ['plate', 2] },
  { name: 'yellow', color: '#e3b23c', rough: 0.6 },
  { name: 'orange', color: '#cf5a33', rough: 0.6 },
  { name: 'black', color: '#17191b', rough: 0.6 },
  { name: 'lit', color: '#f4efe2', rough: 0.6, glow: 1.4 },
  { name: 'green', color: '#2f7d4f', rough: 0.55 },
  { name: 'railGlass', color: '#9fb4b4', rough: 0.08, pattern: 'panel', p: [1, 1, 0.01] },
  { name: 'rubber', color: '#26282a', rough: 0.95, pattern: 'rib', p: [0.04, 0.4] },
  // Mensa Garching (meck architekten, 2019): untreated laminated veneer lumber panels 1.30 m wide (no timber texture yet:
  // colour and joints only), light aluminium frames and screen rails, glass in 2.61 m bays, fabric screens, the light
  // roof membrane, the red lit signs, the soffit of wood-wool panels over the passage, hall and arcade
  { name: 'mensaTimber', color: '#c49f70', rough: 0.85, tex: ['timber', 1.2, 0.9], pattern: 'panel', p: [1.3035, 3.1, 0.012] },
  { name: 'mensaAlu', color: '#c5c9cb', rough: 0.4, metal: 0.6 },
  { name: 'mensaGlass', color: '#20262b', color2: '#bfc3c5', rough: 0.05, pattern: 'glass', p: [2.607, 6, 0.07, 5.6] },
  { name: 'mensaGlassLow', color: '#20262b', color2: '#bfc3c5', rough: 0.05, pattern: 'glass', p: [1.3035, 2.45, 0.07, 3.2] },
  { name: 'mensaScreen', color: '#e6e3da', rough: 0.85, pattern: 'panel', p: [2.607, 6, 0.03] },
  { name: 'mensaRoof', color: '#c9c8c2', rough: 0.9, tex: ['bitumen', 4, 0.25] },
  { name: 'mensaLed', color: '#e2553f', rough: 0.6, glow: 1.2 },
  { name: 'mensaSoffit', color: '#b8aea9', rough: 0.95, tex: ['plaster', 1.2, 0.5], pattern: 'panel', p: [2.4, 1.2, 0.01] },
  // Galileo: white panels; tall windows whose frame colour is the dark grey strip beside nearly all of them (the model
  // sets u so that a 0.9 m frame line at u = 0 or 40 shows up to half its width at one end); light grey-blue glass as in
  // daylight photos; 12 m tall rooms, so the street sees dim back walls, not ceilings; glass ground floors
  { name: 'galileoPanel', color: '#dcdddb', rough: 0.45, pattern: 'panel', p: [1.2, 100, 0.014] },
  { name: 'galileoWindow', color: '#819bb8', color2: '#7a756e', rough: 0.05, pattern: 'glass', p: [40, 100, 0.9, 12] },
  { name: 'galileoHotel', color: '#819bb8', color2: '#7a756e', rough: 0.05, pattern: 'glass', p: [40, 100, 0.9, 12] },
  { name: 'galileoCurtain', color: '#20262b', color2: '#3d4044', rough: 0.05, pattern: 'glass', p: [1.5, 4.55, 0.07, 4.55] },
  { name: 'galileoSoffit', color: '#d6d5d0', rough: 0.6, pattern: 'panel', p: [2.5, 1.25, 0.01] },
  { name: 'galileoRoof', color: '#7b7262', rough: 0.95, tex: ['sedum', 0.9, 0.5] },
  // mathematics and informatics (MI): silver aluminium panels, window bands with white frames, the hall's glass, the black
  // library, the polished steel drum of lecture hall 1, the red porches
  { name: 'miPanel', color: '#a3afbd', rough: 0.4, metal: 0.3, pattern: 'panel', p: [1.8, 0.9125, 0.01] },
  { name: 'miAlu', color: '#b9bec4', rough: 0.35, metal: 0.5 },
  { name: 'miBand', color: '#20262b', color2: '#e4e7e8', rough: 0.05, pattern: 'glass', p: [1.8, 1.5, 0.07, 3.65] },
  { name: 'miBandTall', color: '#20262b', color2: '#e4e7e8', rough: 0.05, pattern: 'glass', p: [1.8, 1.95, 0.07, 4.5] },
  { name: 'miStair', color: '#20262b', color2: '#e4e7e8', rough: 0.05, pattern: 'glass', p: [1.4, 1.8, 0.07, 3.65] },
  { name: 'miHallGlass', color: '#2c363e', color2: '#c3c8cb', rough: 0.05, pattern: 'glass', p: [2.6, 1.3, 0.09, 16] },
  { name: 'miRoofGlass', color: '#4a5d6c', color2: '#c3c8cb', rough: 0.05, pattern: 'glass', p: [1.73, 1.25, 0.06, 16] },
  { name: 'miMirror', color: '#8d8984', rough: 0.07, metal: 1.0, pattern: 'panel', p: [1.5, 6.3, 0.006] },
  { name: 'miLib', color: '#2a2d31', rough: 0.18, metal: 0.3, pattern: 'panel', p: [1.8, 2.8, 0.01] },
  { name: 'miLibBand', color: '#20262b', color2: '#e8eae8', rough: 0.05, pattern: 'glass', p: [2.9, 1.1, 0.05, 2.8] },
  { name: 'miRed', color: '#a5313a', rough: 0.45, pattern: 'panel', p: [1.2, 3.3, 0.008] },
];
export const KIT_INDEX = Object.fromEntries(KIT.map((m, i) => [m.name, i]));
