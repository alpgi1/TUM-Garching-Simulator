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
//
// tex: [layer, metres per repeat, share of its variation, turned]; turned: the grain runs along v (up) instead of u.
// vary: how much panels differ in shade (0.05 if not given; 0.3 is plainly patchy).
// mirror (glass): how much of the sky it mirrors on top of its own reflection (0.14 if not given; coated glass 0.25).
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
  // Mensa Garching (meck architekten, 2019): laminated veneer lumber panels 1.30 m wide, weathered to a pale greyish
  // beige, some darker and some paler (the model lays those over single panels), light aluminium frames and screen
  // rails, glass in 2.61 m bays, fabric screens, the light roof membrane, the red lit signs, the soffit of wood-wool panels
  // over the passage, hall and arcade, the slatted tops and seats of the outdoor furniture, its galvanised steel, the
  // weathering-steel sculpture
  { name: 'mensaTimber', color: '#a39889', rough: 0.85, tex: ['timber', 1.0, 0.9], pattern: 'panel', p: [1.3035, 3.1, 0.012], vary: 0.4 },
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
  { name: 'galileoWindow', color: '#819bb8', color2: '#7a756e', rough: 0.05, pattern: 'glass', p: [40, 100, 0.9, 12], mirror: 0.25 },
  { name: 'galileoHotel', color: '#819bb8', color2: '#7a756e', rough: 0.05, pattern: 'glass', p: [40, 100, 0.9, 12], mirror: 0.25 },
  { name: 'galileoCurtain', color: '#20262b', color2: '#3d4044', rough: 0.05, pattern: 'glass', p: [1.5, 4.55, 0.07, 4.55], mirror: 0.25 },
  { name: 'galileoSoffit', color: '#d6d5d0', rough: 0.6, pattern: 'panel', p: [2.5, 1.25, 0.01] },
  { name: 'galileoRoof', color: '#7b7262', rough: 0.95, tex: ['sedum', 0.9, 0.5] },
  // mathematics and informatics (MI): silver aluminium panels, window bands with white frames, the hall's glass, the black
  // library, the polished steel drum of lecture hall 1, the red porches
  { name: 'miPanel', color: '#a3afbd', rough: 0.4, metal: 0.3, pattern: 'panel', p: [1.8, 0.9125, 0.01] },
  { name: 'miAlu', color: '#b9bec4', rough: 0.35, metal: 0.5 },
  { name: 'miBand', color: '#20262b', color2: '#e4e7e8', rough: 0.05, pattern: 'glass', p: [1.8, 1.5, 0.07, 3.65] },
  { name: 'miBandTall', color: '#20262b', color2: '#e4e7e8', rough: 0.05, pattern: 'glass', p: [1.8, 1.95, 0.07, 4.5] },
  { name: 'miStair', color: '#20262b', color2: '#e4e7e8', rough: 0.05, pattern: 'glass', p: [1.4, 1.8, 0.07, 3.65] },
  { name: 'miHallGlass', color: '#2c363e', color2: '#c3c8cb', rough: 0.05, pattern: 'glass', p: [2.6, 1.3, 0.09, 16], mirror: 0.2 },
  { name: 'miRoofGlass', color: '#4a5d6c', color2: '#c3c8cb', rough: 0.05, pattern: 'glass', p: [1.73, 1.25, 0.06, 16] },
  { name: 'miMirror', color: '#8d8984', rough: 0.07, metal: 1.0, pattern: 'panel', p: [1.5, 6.3, 0.006] },
  { name: 'miLib', color: '#2a2d31', rough: 0.18, metal: 0.3, pattern: 'panel', p: [1.8, 2.8, 0.01] },
  { name: 'miLibBand', color: '#20262b', color2: '#e8eae8', rough: 0.05, pattern: 'glass', p: [2.9, 1.1, 0.05, 2.8] },
  { name: 'miRed', color: '#a5313a', rough: 0.45, pattern: 'panel', p: [1.2, 3.3, 0.008] },
  // Exzellenzzentrum: Erich Wiesner's coloured balcony bands (sheet panels, a joint on every 3.40 m axis), the timber
  // facade's white-framed panes, the white corrugated aluminium of the ground floor, the red-painted slats of the core
  { name: 'exzRed', color: '#cf2f24', rough: 0.5, pattern: 'panel', p: [3.4, 2.9, 0.012] },
  { name: 'exzYellow', color: '#eaa216', rough: 0.5, pattern: 'panel', p: [3.4, 2.9, 0.012] },
  { name: 'exzWhite', color: '#e9e9e6', rough: 0.5, pattern: 'panel', p: [3.4, 2.9, 0.012] },
  { name: 'exzBlack', color: '#202327', rough: 0.5, pattern: 'panel', p: [3.4, 2.9, 0.012] },
  { name: 'exzGlass', color: '#20262b', color2: '#eceeec', rough: 0.05, pattern: 'glass', p: [3.4, 2.85, 0.06, 3.4] },
  { name: 'exzRibbed', color: '#e2e3e0', rough: 0.45, metal: 0.4, pattern: 'rib', p: [0.07, 0.015] },
  { name: 'exzSlats', color: '#bf3d2d', rough: 0.75, pattern: 'rib', p: [0.14, 0.02] },
  // StudiTUM Garching: white render, the olive-painted west wall, bronze sheet and expanded metal, window frames in
  // dark bronze, the weathered timber deck of the roof terrace
  { name: 'studiRender', color: '#ecece8', rough: 0.9, tex: ['plaster', 1.2, 0.12] },
  { name: 'studiOlive', color: '#5f5a40', rough: 0.85, tex: ['plaster', 1.2, 0.2] },
  { name: 'studiBronze', color: '#56483a', rough: 0.45, metal: 0.6, pattern: 'panel', p: [2.5, 1.5, 0.008] },
  { name: 'studiMesh', color: '#8c7155', rough: 0.6, metal: 0.5, pattern: 'panel', p: [0.11, 0.05, 0.022] },
  { name: 'studiGlass', color: '#20262b', color2: '#4a3f33', rough: 0.05, pattern: 'glass', p: [1.9, 2.95, 0.06, 3.2] },
  { name: 'studiWindow', color: '#20262b', color2: '#3b352f', rough: 0.05, pattern: 'glass', p: [0.95, 2.4, 0.07, 3.4] },
  { name: 'studiDeck', color: '#958a7c', rough: 0.8, pattern: 'rib', p: [0.145, 0.01] },
  // Physics Department (physics.mjs). Physics I: bands of exposed-aggregate concrete in 6.28 m panels, vertical boards
  // between the windows, external blinds, a dark gravel roof with light skylights; the lecture hall tents; the library
  { name: 'physicsBand', color: '#bcbab3', rough: 0.9, tex: ['concrete', 1.2, 0.8], pattern: 'panel', p: [6.28, 50, 0.025] },
  { name: 'physicsPlanter', color: '#a29f98', rough: 0.9, tex: ['concrete', 2.4, 0.7] },
  { name: 'physicsBoard', color: '#4d4843', rough: 0.8, pattern: 'rib', p: [0.105, 0.01] },
  { name: 'physicsGlass', color: '#20262b', color2: '#3b3631', rough: 0.05, pattern: 'glass', p: [0.96, 2.6, 0.06, 3.7] },
  { name: 'physicsBlind', color: '#b8bab7', rough: 0.55, metal: 0.25, pattern: 'panel', p: [50, 0.09, 0.03] },
  { name: 'physicsRoof', color: '#6f6f6b', rough: 0.95, tex: ['pebbles', 1.2, 0.6] },
  { name: 'physicsSky', color: '#dcdfdd', rough: 0.45, pattern: 'rib', p: [0.5, 0.03] },
  { name: 'physicsHall', color: '#877b80', rough: 0.5, metal: 0.4, pattern: 'rib', p: [0.5, 0.03] },
  { name: 'physicsLib', color: '#4f4b47', rough: 0.6, metal: 0.2, pattern: 'panel', p: [1.62, 7.3, 0.02] },
  { name: 'physicsLouvre', color: '#3e3b38', rough: 0.6, metal: 0.3, pattern: 'panel', p: [50, 0.14, 0.05] },
  // Physics II: the standing-seam ring roof, the red panel of the north entrance
  { name: 'physics2Roof', color: '#b8bec1', rough: 0.4, metal: 0.55, pattern: 'rib', p: [0.55, 0.03] },
  { name: 'physics2Red', color: '#a8302c', rough: 0.55 },
  // Physics III: dull galvanised panels and fins, black frames, dark panels in the courtyard, ribbed plant rooms
  { name: 'physics3Panel', color: '#bfc2c2', rough: 0.65, metal: 0.25, tex: ['plaster', 2.5, 0.35], pattern: 'panel', p: [2.57, 1.375, 0.022] },
  { name: 'physics3Dark', color: '#2e3135', rough: 0.45, metal: 0.4, pattern: 'panel', p: [2.57, 1.375, 0.012] },
  { name: 'physics3Fin', color: '#a9afb3', rough: 0.4, metal: 0.6, tex: ['metal', 1.5, 0.4] },
  { name: 'physics3Frame', color: '#17191b', rough: 0.5, metal: 0.3 },
  { name: 'physics3Glass', color: '#1c2125', color2: '#121416', rough: 0.05, pattern: 'glass', p: [1.28, 3.2, 0.07, 3.6] },
  { name: 'physics3Win', color: '#1c2125', color2: '#121416', rough: 0.05, pattern: 'glass', p: [1.28, 0.85, 0.07, 3.6] },
  { name: 'physics3Rib', color: '#c4c9cb', rough: 0.42, metal: 0.5, pattern: 'rib', p: [0.22, 0.03] },
  { name: 'physics3Roof', color: '#8b7a6a', rough: 0.95, tex: ['sedum', 0.9, 0.7] },
  // chemistry (1977): board-marked concrete, olive-grey window walls, light blinds, olive frames on the nodes' glazing
  { name: 'chemistryConcrete', color: '#b8b3a7', rough: 0.9, tex: ['concrete', 1.8, 0.45], pattern: 'panel', p: [2.5, 0.16, 0.004] },
  { name: 'chemistryWall', color: '#5c6258', rough: 0.8, tex: ['concrete', 2.4, 0.25] },
  { name: 'chemistryGlass', color: '#262c30', color2: '#8f948c', rough: 0.05, pattern: 'glass', p: [1.25, 2.15, 0.07, 4] },
  { name: 'chemistryBlind', color: '#e6e4dc', rough: 0.7, pattern: 'rib', p: [0.08, 0.008] },
  { name: 'chemistryNodeGlass', color: '#3b4746', color2: '#aab2a2', rough: 0.05, pattern: 'glass', p: [1.95, 2.7, 0.09, 2.75] },
  { name: 'chemistryRoof', color: '#cbc6ba', rough: 0.9, tex: ['concrete', 3, 0.35] },
  { name: 'chemistryGrille', color: '#a2a6a4', rough: 0.6, metal: 0.4, pattern: 'rib', p: [0.12, 0.02] },
  { name: 'chemistryDoor', color: '#6a2a31', rough: 0.55 },
  { name: 'mensaSlat', color: '#b8b2a7', rough: 0.75, tex: ['timber', 1.2, 0.4], pattern: 'panel', p: [0.145, 50, 0.012] },
  { name: 'mensaGalv', color: '#c2c5c6', rough: 0.55, metal: 0.2 },
  { name: 'mensaRust', color: '#6e5b4e', rough: 0.85, tex: ['concrete', 1.5, 0.7] },
  // Atom-Ei (atomei.mjs): the egg's aluminium standing-seam strips (0.6 m wide at the foot, panels about 2.4 m long; the
  // model staggers the joints per strip and gives each strip one of three shades, as the weathering differs from strip to
  // strip), the 2009 repair patches, the resealed cover; the ring building's ochre brick, its white-framed window ribbon,
  // the dark coping and fascia, the light coping of the wedges, the blue-grey porch, the translucent ribbed canopy on
  // light steel, the entrance wall of glass and mesh in blue-grey frames and the light blue door, the grey roof membrane
  { name: 'eggAlu', color: '#b3b7b7', rough: 0.6, metal: 0.5, pattern: 'panel', p: [0.6, 2.4, 0.03], vary: 0.16 },
  { name: 'eggAluDark', color: '#a5a9aa', rough: 0.6, metal: 0.5, pattern: 'panel', p: [0.6, 2.4, 0.03], vary: 0.16 },
  { name: 'eggAluLight', color: '#bfc2c1', rough: 0.6, metal: 0.5, pattern: 'panel', p: [0.6, 2.4, 0.03], vary: 0.16 },
  { name: 'eggPatch', color: '#c2c5c4', rough: 0.6, metal: 0.5 },
  { name: 'eggCover', color: '#c3c6c5', rough: 0.55, metal: 0.4 },
  { name: 'atomeiBrick', color: '#9c7f5e', rough: 0.85, tex: ['brick', 0.8, 0.6] },
  { name: 'atomeiRibbon', color: '#20262b', color2: '#e3e5e3', rough: 0.05, pattern: 'glass', p: [0.85, 1.05, 0.06, 4.6] },
  { name: 'atomeiFascia', color: '#4b4f53', rough: 0.65, metal: 0.15 },
  { name: 'atomeiFasciaLight', color: '#b4b7b6', rough: 0.6, metal: 0.2 },
  { name: 'atomeiPorch', color: '#7d8a94', rough: 0.45, metal: 0.4 },
  { name: 'atomeiCanopy', color: '#d3d6d2', rough: 0.35, pattern: 'rib', p: [0.65, 0.03] },
  { name: 'atomeiSteel', color: '#c9ccca', rough: 0.45, metal: 0.3 },
  { name: 'atomeiEntrance', color: '#1b2126', color2: '#5d8698', rough: 0.05, pattern: 'glass', p: [1.25, 2.4, 0.04, 6], mirror: 0.02 },
  { name: 'atomeiDoor', color: '#20262b', color2: '#8fb7cc', rough: 0.05, pattern: 'glass', p: [1.5, 1.25, 0.07, 3.2], mirror: 0.02 },
  { name: 'atomeiRoof', color: '#94968f', rough: 0.95, tex: ['bitumen', 4, 0.5] },
  // FRM II (frm2.mjs): the reactor's light silver-grey metal panels (2.375 m by 0.85 m on the north and south, about
  // 2.65 m by 1.12 m on the gables), its navy bands, the blue lunette under the barrel, the barrel's light fascia and its
  // standing-seam roof, the glazed lean-to roofs in the corners, the stack's red bands; the access building's grey-blue
  // panels, the guide hall's large light panels, the east hall's white panels, the guide hall's light roof membrane
  { name: 'frm2Panel', color: '#bcc2c7', rough: 0.42, metal: 0.55, pattern: 'panel', p: [2.375, 0.85, 0.035], vary: 0.12 },
  { name: 'frm2Gable', color: '#c9cdd0', rough: 0.42, metal: 0.4, pattern: 'panel', p: [2.65, 1.12, 0.035], vary: 0.1 },
  { name: 'frm2Band', color: '#1d3756', rough: 0.45, metal: 0.3 },
  { name: 'frm2Lunette', color: '#6488ad', rough: 0.45, metal: 0.3 },
  { name: 'frm2Fascia', color: '#cfcab8', rough: 0.55, metal: 0.2 },
  { name: 'frm2Roof', color: '#c4c8c9', rough: 0.4, metal: 0.5, pattern: 'rib', p: [0.6, 0.03] },
  { name: 'frm2SlopeGlass', color: '#6f8395', color2: '#d5d9da', rough: 0.06, pattern: 'glass', p: [1.25, 2.5, 0.07, 40], mirror: 0.4 },
  { name: 'frm2Red', color: '#c0442d', rough: 0.5 },
  { name: 'frm2Access', color: '#9eabba', rough: 0.45, metal: 0.4, pattern: 'panel', p: [1.5, 0.8, 0.01], vary: 0.06 },
  { name: 'frm2Hall', color: '#c6cacc', rough: 0.45, metal: 0.35, pattern: 'panel', p: [2.5, 1.25, 0.012], vary: 0.08 },
  { name: 'frm2White', color: '#e2e4e2', rough: 0.5, metal: 0.1, pattern: 'panel', p: [2.5, 1.25, 0.01] },
  { name: 'frm2Membrane', color: '#cfd0cc', rough: 0.85, tex: ['bitumen', 4, 0.25] },
  // FRM II's gate building (frm2gate.mjs): windows in grey aluminium frames, the roof light's white frames
  { name: 'frm2gateGlass', color: '#252c32', color2: '#9aa1a6', rough: 0.05, pattern: 'glass', p: [1.45, 1.92, 0.07, 1.92], mirror: 0.2 },
  { name: 'frm2gateSkylight', color: '#262d33', color2: '#e6e8e6', rough: 0.06, pattern: 'glass', p: [1.0, 2.5, 0.13, 5], mirror: 0.08 },
  // the reactor site's fence (reactorfence.mjs): dark grey-green bars, rails and posts (Atomei.JPG)
  { name: 'reactorfenceGreen', color: '#59635a', rough: 0.6, metal: 0.2 },
  // ESO Supernova (Bernhardt + Partner, 2018): champagne-bronze anodised aluminium panels about 1.45 m wide, each a
  // little different in shade, with a metallic sheen; the dark undersides where a band juts out, the dark steps where the
  // bands lap, the glazed slots and curtain walls with dark bronze frames, the weathered timber deck of the roof terrace,
  // the light cornice and upstand, the blue glass of the star roof (the model gives every facet one pane)
  { name: 'esosupernovaPanel', color: '#bcae97', rough: 0.32, metal: 0.58, pattern: 'panel', p: [1.45, 100, 0.012], vary: 0.32 },
  { name: 'esosupernovaSoffit', color: '#5a5048', rough: 0.45, metal: 0.45, pattern: 'panel', p: [1.45, 1.3, 0.01] },
  { name: 'esosupernovaJoint', color: '#2b2724', rough: 0.6, metal: 0.2 },
  { name: 'esosupernovaGlass', color: '#20262b', color2: '#4b4640', rough: 0.05, pattern: 'glass', p: [1.5, 3.6, 0.07, 3.6], mirror: 0.25 },
  { name: 'esosupernovaDeck', color: '#8b7a66', rough: 0.85, tex: ['timber', 1.2, 0.8], pattern: 'panel', p: [0.15, 3.1, 0.008], vary: 0.3 },
  { name: 'esosupernovaCornice', color: '#cbc3b4', rough: 0.45, metal: 0.3, pattern: 'panel', p: [1.2, 100, 0.01] },
  { name: 'esosupernovaSlot', color: '#1c2024', color2: '#3a3632', rough: 0.05, pattern: 'glass', p: [1.2, 3.6, 0.03, 3.6], mirror: 0.15 },
  { name: 'esosupernovaDome', color: '#2c5a8c', color2: '#c9ced1', rough: 0.06, pattern: 'glass', p: [1.6, 1.6, 0.06, 6], mirror: 0.3 },
  // ESO headquarters, the 1980 building (esohq): grey ribbed metal, white panels round the garden courts and on the
  // stair towers, ribbon windows with white frames, light copings, the glass pyramid, the round block's olive and ochre
  // sedum. The 2013 extension (esohq-2013): light ground-floor wall and glazing, light soffits under the hanging floors,
  // dark glass behind anthracite fins, dark fascias and roof edges, the red-brown sedum, the light roofs of the technical
  // building and the conference drum, the technical building's black ribs and its glazing behind a grid
  { name: 'esohqRib', color: '#67645f', rough: 0.55, metal: 0.35, pattern: 'rib', p: [0.3, 0.04] },
  { name: 'esohqWhite', color: '#d8d8d3', rough: 0.5, pattern: 'panel', p: [1.5, 1.05, 0.008] },
  { name: 'esohqWindow', color: '#20262b', color2: '#dcdcd8', rough: 0.05, pattern: 'glass', p: [1.55, 1.4, 0.06, 1.4] },
  { name: 'esohqCoping', color: '#cfcfca', rough: 0.45, metal: 0.3 },
  { name: 'esohqPyramid', color: '#5f8a88', color2: '#e4e6e4', rough: 0.06, pattern: 'glass', p: [0.9, 0.9, 0.05, 3], mirror: 0.25 },
  { name: 'esohqGround', color: '#e0dbd0', rough: 0.6, pattern: 'panel', p: [2.7, 3.9, 0.008] },
  { name: 'esohqGroundGlass', color: '#20262b', color2: '#2b2e31', rough: 0.05, pattern: 'glass', p: [1.35, 3.5, 0.06, 4.0], mirror: 0.2 },
  { name: 'esohqSoffit', color: '#c9c9c4', rough: 0.6, pattern: 'panel', p: [1.35, 1.35, 0.006] },
  { name: 'esohqGlass', color: '#20262b', color2: '#2a2c2e', rough: 0.05, pattern: 'glass', p: [1.35, 2.85, 0.05, 3.45], mirror: 0.22 },
  { name: 'esohqFascia', color: '#3a3c3e', rough: 0.5, metal: 0.4 },
  { name: 'esohqRoofEdge', color: '#6f6d68', rough: 0.95, tex: ['pebbles', 1.5, 1] },
  { name: 'esohqSedum', color: '#8a5a43', rough: 0.95, tex: ['sedum', 0.9, 1] },
  { name: 'esohqTechRoof', color: '#b9bbb9', rough: 0.85, tex: ['concrete', 2.4, 0.3] },
  { name: 'esohqFin', color: '#2c2e30', rough: 0.45, metal: 0.4 },
  { name: 'esohqTechRib', color: '#2a2b2c', rough: 0.5, metal: 0.35, pattern: 'rib', p: [0.35, 0.05] },
  { name: 'esohqTechGlass', color: '#1f2427', color2: '#3b3e40', rough: 0.06, pattern: 'glass', p: [1.2, 1.0, 0.05, 1.0] },
  { name: 'esohqDrumSedum', color: '#7b6a42', rough: 0.95, tex: ['sedum', 0.9, 1] },
  // LRZ (lrz.mjs): the twin cube's stainless-steel mesh in front of large squares in three greys (the mesh is see-through
  // in reality; here it is an opaque face: its strands are ribs, the squares one surface per grey with the joints drawn as
  // bars by the model), the salmon-red squares behind the digits, the red render of the east ends, institute 1's grey
  // perforated sunshade louvres, orange-brown blinds and timber louvres behind glass, the entrance hall's translucent glass,
  // the teal glass of the stair tower, the clipped hedge on the light well's edge and the visualisation centre's light
  // precast relief
  { name: 'lrzMesh', color: '#8e9295', rough: 0.5, metal: 0.5, tex: ['metal', 0.6, 0.4, true], pattern: 'rib', p: [0.1, 0.02] },
  { name: 'lrzMeshDark', color: '#8a8e91', rough: 0.5, metal: 0.5, tex: ['metal', 0.6, 0.4, true], pattern: 'rib', p: [0.1, 0.02] },
  { name: 'lrzMeshLight', color: '#93979a', rough: 0.5, metal: 0.5, tex: ['metal', 0.6, 0.4, true], pattern: 'rib', p: [0.1, 0.02] },
  { name: 'lrzDigit', color: '#a37b73', rough: 0.5, metal: 0.4, tex: ['metal', 0.6, 0.4, true], pattern: 'rib', p: [0.1, 0.02] },
  { name: 'lrzRed', color: '#c74b32', rough: 0.9, tex: ['plaster', 1.2, 0.25] },
  { name: 'lrzLouvre', color: '#7d8286', rough: 0.5, metal: 0.4, pattern: 'panel', p: [3.2, 0.2, 0.025], vary: 0.03 },
  { name: 'lrzTimber', color: '#a35d36', rough: 0.7, pattern: 'panel', p: [50, 0.08, 0.02] },
  { name: 'lrzTranslucent', color: '#b6d0c9', rough: 0.2, pattern: 'panel', p: [2.25, 3.2, 0.06], vary: 0.02 },
  { name: 'lrzGlass', color: '#4f817b', color2: '#dfe3e3', rough: 0.05, pattern: 'glass', p: [2.19, 1.75, 0.08, 3.5], mirror: 0.12 },
  { name: 'lrzHedge', color: '#3f5a2a', rough: 1, tex: ['sedum', 0.6, 1] },
  { name: 'lrzRelief', color: '#cfccc4', rough: 0.85, tex: ['concrete', 1.8, 0.35], pattern: 'panel', p: [3.4, 4.0, 0.03], vary: 0.025 },
  // IAS (ias.mjs): the silver expanded-metal panels of the box (1.8 x 0.95 m, a little shingled), its windows of two panes in
  // white frames, the loggia's glass in black frames, the light concrete paving of the plinth, the stainless water wall
  { name: 'iasMesh', color: '#b8bbbd', rough: 0.55, metal: 0.55, pattern: 'panel', p: [1.8, 0.95, 0.03], vary: 0.07 },
  { name: 'iasWindow', color: '#20262b', color2: '#e4e6e5', rough: 0.05, pattern: 'glass', p: [0.75, 1.73, 0.06, 3.37] },
  { name: 'iasLoggia', color: '#20262b', color2: '#1e2023', rough: 0.05, pattern: 'glass', p: [1.95, 2.5, 0.08, 3.37] },
  { name: 'iasPaving', color: '#cfccc5', rough: 0.85, tex: ['concrete', 2.4, 0.3], pattern: 'panel', p: [0.8, 0.4, 0.006], vary: 0.03 },
  { name: 'iasSteel', color: '#b9bcbd', rough: 0.25, metal: 0.85, tex: ['metal', 1.2, 0.3, true] },
  // MPI for Physics (mpp.mjs): dark bronze ribbed sheet in horizontal ribs, the smooth dark panels of the entrance box and of
  // the infills, the box's perforated shutters, window ribbons in bronze frames (1.3 m panes; the tall ones with a transom)
  { name: 'mppClad', color: '#655b50', rough: 0.5, metal: 0.35, pattern: 'panel', p: [50, 0.28, 0.035] },
  { name: 'mppPanel', color: '#3f3833', rough: 0.45, metal: 0.3, pattern: 'panel', p: [2.4, 1.5, 0.008] },
  { name: 'mppMesh', color: '#2f2b28', rough: 0.55, metal: 0.4, pattern: 'panel', p: [0.06, 0.06, 0.02] },
  { name: 'mppRibbon', color: '#20262b', color2: '#3e3733', rough: 0.05, pattern: 'glass', p: [1.3, 2.2, 0.07, 3.6], mirror: 0.2 },
  { name: 'mppTall', color: '#20262b', color2: '#3e3733', rough: 0.05, pattern: 'glass', p: [1.3, 1.5, 0.07, 3.6], mirror: 0.2 },
  // MPI of Quantum Optics (mpq.mjs): the entrance hall's tall glass in narrow silver frames (0.95 m panes; MPQ 20151021 01)
  { name: 'mpqGlass', color: '#20262b', color2: '#c4c8ca', rough: 0.05, pattern: 'glass', p: [0.95, 3.3, 0.06, 4.4], mirror: 0.25 },
  // Centre for Building Materials (cbm.mjs), the former Mensa: the pale concrete of the beams, fascias and columns, the
  // timber boards of the soffits (laid along the facades, warm brown with darker and paler boards), the grey-green roof
  // membrane, the ground floor's glass in dark green frames and the dark green reveals
  { name: 'cbmConcrete', color: '#d6d3cb', rough: 0.85, tex: ['concrete', 2.4, 0.25] },
  { name: 'cbmTimber', color: '#8e603b', rough: 0.8, tex: ['timber', 1.2, 0.6], pattern: 'panel', p: [4.8, 0.16, 0.012], vary: 0.3 },
  { name: 'cbmMembrane', color: '#97a68b', rough: 0.9, tex: ['bitumen', 4, 0.35] },
  { name: 'cbmWindow', color: '#20262b', color2: '#2e4337', rough: 0.05, pattern: 'glass', p: [1.2, 2.15, 0.07, 3.8] },
  { name: 'cbmFrame', color: '#2e4337', rough: 0.55, metal: 0.2 },
  // the deck's small grey concrete pavers (20 x 10 cm in running bond, weathered) and its planters of grasses and shrubs
  { name: 'cbmPaver', color: '#acaaa4', rough: 0.9, ground: ['block', 1.6] },
  { name: 'cbmPlanter', color: '#8f9161', rough: 0.95, ground: ['meadow', 2.1] },
  // NDB building (ndb.mjs): light grey facade panels (laid with diagonal joints in reality; here upright joints), windows in
  // anthracite frames, their blue-violet reveals and flaps, the dark blue horizontal louvres of the south block, the
  // entrance's glass in brown frames
  { name: 'ndbPanel', color: '#dfe1e3', rough: 0.5, metal: 0.15, pattern: 'panel', p: [1.5, 4.1, 0.006], vary: 0.03 },
  { name: 'ndbWindow', color: '#20262b', color2: '#3b3f44', rough: 0.05, pattern: 'glass', p: [0.65, 1.95, 0.06, 4.1] },
  { name: 'ndbBlue', color: '#5361a0', rough: 0.45, metal: 0.3 },
  { name: 'ndbLouvre', color: '#2c3652', rough: 0.45, metal: 0.4, pattern: 'panel', p: [50, 0.22, 0.07], vary: 0.02 },
  { name: 'ndbGlass', color: '#20262b', color2: '#5b4a3b', rough: 0.05, pattern: 'glass', p: [1.5, 2.25, 0.07, 4.1] },
  { name: 'ndbFrame', color: '#5b4a3b', rough: 0.55, metal: 0.2 },
  // Entrepreneurship Center (entrepreneurship.mjs, a+r Architekten 2015): dark brown-black corrugated metal, horizontal in
  // the window zones (the model turns u and v on those faces, so the ribs run level) and vertical in the bands at the floors;
  // light bronze window boxes, the windows' panes with a transom near the sill, bronze external blinds; the ground floor's
  // shop glazing in black frames (2.73 m bays, a top light) and its louvre cladding; the light grey roof membrane
  { name: 'entreClad', color: '#3d3833', rough: 0.5, metal: 0.35, pattern: 'rib', p: [0.135, 0.02] },
  { name: 'entreBand', color: '#3a3531', rough: 0.5, metal: 0.35, pattern: 'rib', p: [0.065, 0.015] },
  { name: 'entreFrame', color: '#85765f', rough: 0.45, metal: 0.5 },
  { name: 'entreWindow', color: '#20262b', color2: '#85765f', rough: 0.05, pattern: 'glass', p: [1.1, 2.15, 0.07, 3.5], mirror: 0.2 },
  { name: 'entreBlind', color: '#8c7a62', rough: 0.55, metal: 0.4, pattern: 'panel', p: [50, 0.08, 0.02] },
  { name: 'entreShop', color: '#20262b', color2: '#242220', rough: 0.05, pattern: 'glass', p: [2.73, 3.0, 0.07, 4.2], mirror: 0.22 },
  { name: 'entreLouvre', color: '#57504a', rough: 0.55, metal: 0.4, pattern: 'panel', p: [50, 0.12, 0.045] },
  { name: 'entreRoof', color: '#b7b9b2', rough: 0.9, tex: ['bitumen', 4, 0.3] },
  // Ingeborg Ortner Children's House (kinderhaus.mjs, Hermann Kaufmann 2010): untreated upright boards, weathered brown
  // (Commons 2022), floor-to-ceiling glass in slim dark frames, the grey front door, board-marked concrete (the formwork
  // layer, upright boards 0.24 m), the light timber under the overhangs, the light metal roof edge; the forecourt wall's toy
  // bricks in patches of four colours; the swing's round logs; the olive-brown sedum of the green roof (aerial photo 2025)
  { name: 'kinderhausBoards', color: '#a47a52', rough: 0.8, tex: ['timber', 1.2, 0.7, true], pattern: 'panel', p: [0.14, 50, 0.008], vary: 0.2 },
  { name: 'kinderhausGlass', color: '#20262b', color2: '#3a3b3b', rough: 0.05, pattern: 'glass', p: [3.1, 3.0, 0.05, 3.2], mirror: 0.18 },
  { name: 'kinderhausDoor', color: '#6d665d', rough: 0.5, metal: 0.3 },
  { name: 'kinderhausConcrete', color: '#cbc8c0', rough: 0.85, tex: ['formed', 2.7, 0.3], pattern: 'panel', p: [0.24, 50, 0.004], vary: 0.07 },
  { name: 'kinderhausSoffit', color: '#c6a57c', rough: 0.8, tex: ['timber', 1.5, 0.6] },
  { name: 'kinderhausFascia', color: '#c2c5c4', rough: 0.45, metal: 0.5 },
  { name: 'kinderhausBrickRed', color: '#c4392f', rough: 0.5, pattern: 'panel', p: [0.16, 0.096, 0.012], vary: 0.6 },
  { name: 'kinderhausBrickYellow', color: '#e0b22c', rough: 0.5, pattern: 'panel', p: [0.16, 0.096, 0.012], vary: 0.6 },
  { name: 'kinderhausBrickBlue', color: '#2e5fae', rough: 0.5, pattern: 'panel', p: [0.16, 0.096, 0.012], vary: 0.6 },
  { name: 'kinderhausBrickGreen', color: '#3f9443', rough: 0.5, pattern: 'panel', p: [0.16, 0.096, 0.012], vary: 0.6 },
  { name: 'kinderhausLog', color: '#8c7a64', rough: 0.85, tex: ['timber', 1.0, 0.6, true] },
  { name: 'kinderhausSedum', color: '#77753f', rough: 0.95, tex: ['sedum', 0.9, 1] },
  // Center for Organoid Systems (cos.mjs): pale natural larch boards and battens with grey streaks, upright, about 12.5 cm
  // apart, each board a shade of its own; windows of three panes with a top light in anthracite frames
  { name: 'cosLarch', color: '#c3a984', rough: 0.8, tex: ['timber', 1.2, 0.85, true], pattern: 'panel', p: [0.125, 40, 0.014], vary: 0.42 },
  { name: 'cosWindow', color: '#20262b', color2: '#34383d', rough: 0.05, pattern: 'glass', p: [0.72, 1.55, 0.06, 3.9] },
  // Center for Energy and Information (zei.mjs): deep-blue glossy cladding panels (their light horizontal joints are strips
  // of mensaAlu in the model), ribbon windows of 1.16 m panes in light aluminium frames, the ground floor's curtain wall of
  // 1 m bays in dark frames with a transom pane, and the ground floor's light grey panels
  { name: 'zeiBlue', color: '#1b3582', rough: 0.22, metal: 0.25, pattern: 'panel', p: [2.5, 100, 0.008], vary: 0.04 },
  { name: 'zeiWindow', color: '#20262b', color2: '#c9cdd0', rough: 0.05, pattern: 'glass', p: [1.16, 1.95, 0.06, 4.1], mirror: 0.2 },
  { name: 'zeiCurtain', color: '#20262b', color2: '#30353b', rough: 0.05, pattern: 'glass', p: [1.0, 2.3, 0.07, 4.5] },
  { name: 'zeiPanel', color: '#cfd3d5', rough: 0.5, pattern: 'panel', p: [2.5, 3.2, 0.008] },
  // Jürgen Manchot lecture hall building (manchot.mjs): level larch boards about 9 cm high with open joints, weathered to a
  // dark grey-brown with brown streaks, the boards in strong contrast to each other; tall glazed doors of two leaves with a
  // transom pane in light aluminium frames; the roof membrane, beige-grey with dirt in the aerial photo
  { name: 'manchotLarch', color: '#75695e', rough: 0.85, tex: ['timber', 1.2, 0.85], pattern: 'panel', p: [100, 0.09, 0.012], vary: 0.45 },
  { name: 'manchotDoor', color: '#20262b', color2: '#a3a8ac', rough: 0.05, pattern: 'glass', p: [1.17, 2.55, 0.08, 3.1] },
  { name: 'manchotRoof', color: '#b4ae9e', rough: 0.9, tex: ['bitumen', 4, 0.35] },
  // Center for Organoid Systems (cos.mjs), after review: the ground floor's boards, warmer and more orange than the pale
  // natural larch of the floors above
  { name: 'cosLarchLow', color: '#c8975f', rough: 0.8, tex: ['timber', 1.2, 0.65, true], pattern: 'panel', p: [0.125, 40, 0.014], vary: 0.22 },
  // Catalysis Research Center (crc.mjs): warm dark bronze panels of the long faces (2.36 m bays, a joint at every sill),
  // their plain frames and copings, the black front panels of the east face, the court's black and silver ribs, the
  // light louvres round the roof plant, window ribbons in bronze frames, the east face's panes in black frames, the
  // foyer's tall glass, the teal glass of the court's bay boxes and the coloured rubber floor of the court
  { name: 'crcBronze', color: '#675d55', rough: 0.4, metal: 0.45, pattern: 'panel', p: [2.36, 4.2, 0.012], vary: 0.03 },
  { name: 'crcFrame', color: '#4b423b', rough: 0.4, metal: 0.45 },
  { name: 'crcBlack', color: '#1e1f21', rough: 0.45, metal: 0.3, pattern: 'panel', p: [2.4, 1.05, 0.008], vary: 0.02 },
  { name: 'crcRib', color: '#252628', rough: 0.5, metal: 0.35, pattern: 'rib', p: [0.3, 0.05] },
  { name: 'crcRibSilver', color: '#a9adb0', rough: 0.4, metal: 0.55, pattern: 'rib', p: [0.2, 0.03] },
  { name: 'crcLouvre', color: '#b3b7b9', rough: 0.45, metal: 0.5, pattern: 'panel', p: [1.25, 0.16, 0.03], vary: 0.02 },
  { name: 'crcGlass', color: '#20262b', color2: '#3b3632', rough: 0.05, pattern: 'glass', p: [2.36, 2.95, 0.07, 4.2], mirror: 0.25 },
  { name: 'crcPane', color: '#20262b', color2: '#1c1d1f', rough: 0.05, pattern: 'glass', p: [1.5, 4.0, 0.07, 4.2], mirror: 0.25 },
  { name: 'crcFoyer', color: '#20262b', color2: '#1c1d1f', rough: 0.05, pattern: 'glass', p: [2.4, 4.0, 0.07, 8], mirror: 0.2 },
  { name: 'crcFoyerTop', color: '#20262b', color2: '#1c1d1f', rough: 0.05, pattern: 'glass', p: [1.4, 2.25, 0.06, 4.2], mirror: 0.2 },
  { name: 'crcSlot', color: '#20262b', color2: '#2a2724', rough: 0.05, pattern: 'glass', p: [1.0, 3.2, 0.06, 4.2], mirror: 0.25 },
  { name: 'crcBay', color: '#3f7d79', rough: 0.1, metal: 0.6 },
  { name: 'crcRubber', color: '#e39a3c', rough: 0.9 },
  { name: 'crcRubberGreen', color: '#4f9455', rough: 0.9 },
  { name: 'crcRubberBlue', color: '#7dbad6', rough: 0.9 },
  { name: 'crcRubberPink', color: '#de7f72', rough: 0.9 },
  { name: 'crcRubberGrey', color: '#cfcfc9', rough: 0.9 },
  // Center for Functional Protein Assemblies (cpa.mjs): the facade's small square panels (0.6 by 0.705 m, six rows a
  // storey; frontal photo), glossy, each a shade of cobalt from deep navy to a bright ultramarine, and a few pale sky-blue
  // to near-white ones that the model lays over single panels; its windows in dark frames (1.2 m panes, a fixed light above
  // a transom 1.39 m over the sill)
  { name: 'cpaPanel', color: '#4762b6', rough: 0.2, metal: 0.45, pattern: 'panel', p: [0.6, 0.705, 0.012], vary: 1.2 },
  { name: 'cpaPanelPale', color: '#9fbbe8', rough: 0.2, metal: 0.4, pattern: 'panel', p: [0.6, 0.705, 0.012], vary: 0.4 },
  { name: 'cpaGlass', color: '#20262b', color2: '#2b2724', rough: 0.05, pattern: 'glass', p: [1.2, 1.39, 0.07, 4.25], mirror: 0.3 },
  // Bavarian NMR Center (nmr.mjs): red planks 0.52 m high in long lengths, slightly different shades (west photo), the spine's
  // white box in fine horizontal profiles, and the west front's ground-floor glass in dark frames with pale curtains drawn
  { name: 'nmrRed', color: '#c4402f', rough: 0.45, metal: 0.15, pattern: 'panel', p: [6.6, 0.52, 0.04], vary: 0.2 },
  { name: 'nmrSiding', color: '#e2e3df', rough: 0.45, metal: 0.3, pattern: 'panel', p: [50, 0.14, 0.012], vary: 0.02 },
  { name: 'nmrGlass', color: '#8a968e', color2: '#2b2e30', rough: 0.05, pattern: 'glass', p: [1.85, 3.4, 0.07, 3.4], mirror: 0.2 },
  // car park P1 (p1.mjs): galvanised bar railings with the shade of the decks behind them (bars and gaps 5 cm), the mesh
  // panels of the ground storey between the columns, the dark depth of the decks, the barrier arms, the yard's asphalt as a
  // surface over the levelled pits' boxes, gratings
  { name: 'p1Rail', color: '#b4b8b9', color2: '#4a4d4f', rough: 0.5, metal: 0.4, pattern: 'stripe', p: [0.05] },
  { name: 'p1Mesh', color: '#868b8e', rough: 0.55, metal: 0.45, tex: ['metal', 0.5, 0.5, true], pattern: 'panel', p: [2.5, 50, 0.05], vary: 0.04 },
  { name: 'p1Inside', color: '#3a3c3d', rough: 0.9 },
  { name: 'p1Arm', color: '#f0efea', color2: '#c0262a', rough: 0.5, pattern: 'stripe', p: [0.45] },
  { name: 'p1Asphalt', color: '#9f9d98', rough: 0.9, ground: ['asphalt', 1.25, 0.8] },
  { name: 'p1Grating', color: '#a7abac', rough: 0.7, metal: 0.15, pattern: 'panel', p: [0.035, 0.11, 0.006] },
  // Walter Schottky Institute (wsi.mjs): the fronts' blue-black spandrel panels, two to a bay of 5.08 m (dusk photo 2008), the
  // white-framed windows of three rows in units of 1.19 m, the blue glass of the north roof slope and the paler glass of the
  // south one in panes that line up with the posts (aerial photo 2011), the white modules of the container block
  { name: 'wsiPanel', color: '#262c36', rough: 0.3, metal: 0.35, pattern: 'panel', p: [2.53975, 100, 0.01], vary: 0.06 },
  { name: 'wsiWindow', color: '#20262b', color2: '#dfe2e2', rough: 0.05, pattern: 'glass', p: [1.195, 0.6, 0.05, 3.05], mirror: 0.18 },
  { name: 'wsiSlope', color: '#486d8c', color2: '#dfe4e6', rough: 0.07, pattern: 'glass', p: [1.269875, 2.04, 0.07, 6], mirror: 0.45 },
  { name: 'wsiSlopeSouth', color: '#6f8395', color2: '#d5d9da', rough: 0.06, pattern: 'glass', p: [1.269875, 2.2, 0.07, 40], mirror: 0.4 },
  { name: 'wsiContainer', color: '#e3e5e2', rough: 0.5, metal: 0.2, pattern: 'panel', p: [2.43, 2.95, 0.02], vary: 0.03 },
  // Center for Nanotechnology and Nanomaterials (znn.mjs): the screen's silver-white metal panels, 2.3 m long in rows of
  // 0.4 m, the dark strips behind its blades, the window ribbons (1.27 m panes with a rail on the long sides, narrow
  // mullions on the north side; 2012 photo), the tall glass of the glazed corner and the top storey's dark bronze sheet
  // with fine horizontal joints
  { name: 'znnPanel', color: '#e3e4e1', rough: 0.35, metal: 0.35, pattern: 'panel', p: [2.3, 0.4, 0.006], vary: 0.03 },
  { name: 'znnDark', color: '#2a2e32', rough: 0.5, metal: 0.3 },
  { name: 'znnGlass', color: '#20262b', color2: '#c9ccce', rough: 0.05, pattern: 'glass', p: [1.27, 0.8, 0.05, 4.05], mirror: 0.25 },
  { name: 'znnGlassN', color: '#20262b', color2: '#bfc3c5', rough: 0.05, pattern: 'glass', p: [0.65, 1.6, 0.04, 4.05], mirror: 0.25 },
  { name: 'znnHall', color: '#20262b', color2: '#c9ccce', rough: 0.05, pattern: 'glass', p: [1.25, 2.55, 0.06, 4.0], mirror: 0.22 },
  { name: 'znnRib', color: '#3b302a', rough: 0.4, metal: 0.45, pattern: 'panel', p: [5.15, 0.3, 0.035], vary: 0.04 },
  // Center for Quantum Engineering (zqe.mjs): dark grey metal panels in 1.2 m lengths with fine horizontal grooves every
  // 20 cm (site photos, south elevation), the window ribbons' 1.2 m panes in light aluminium frames (2.0 m high, 2.88 m
  // where the windows reach down into the band below), the ground floor's glass in 3.6 m bays, the blue-grey gratings
  // east of it and the brown patches on its roof (aerial photo)
  { name: 'zqePanel', color: '#5d6266', rough: 0.5, metal: 0.4, pattern: 'panel', p: [1.2, 0.2, 0.006], vary: 0.02 },
  { name: 'zqeWindow', color: '#20262b', color2: '#9aa0a4', rough: 0.05, pattern: 'glass', p: [1.2, 2.0, 0.07, 4.4], mirror: 0.22 },
  { name: 'zqeWindowTall', color: '#20262b', color2: '#9aa0a4', rough: 0.05, pattern: 'glass', p: [1.2, 2.88, 0.07, 4.4], mirror: 0.22 },
  { name: 'zqeGlassGF', color: '#20262b', color2: '#9aa0a4', rough: 0.05, pattern: 'glass', p: [3.6, 2.93, 0.07, 4.4], mirror: 0.2 },
  { name: 'zqeGrating', color: '#5f6870', rough: 0.6, metal: 0.5, pattern: 'panel', p: [0.035, 0.035, 0.01], vary: 0 },
  { name: 'zqeTerrace', color: '#8a5d48', rough: 0.95, tex: ['sedum', 0.9, 0.6] },
  // Maier-Leibnitz-Laboratorium (mll.mjs): storey-high panels of light exposed-aggregate concrete in 1.6 m widths (photos
  // from the west), the window band's 1.6 m panes and the ground floor's glass in black frames, roller doors in light
  // grey slats, and the faded red sheet roofs of the garages and the UCN hut (aerial photo)
  { name: 'mllAggregate', color: '#c2bdb1', rough: 0.9, tex: ['pebbles', 0.6, 0.8], pattern: 'panel', p: [1.6, 100, 0.014], vary: 0.06 },
  { name: 'mllWindow', color: '#20262b', color2: '#2b2f33', rough: 0.05, pattern: 'glass', p: [1.6, 2.95, 0.07, 3.6], mirror: 0.06 },
  { name: 'mllGlassGF', color: '#20262b', color2: '#25292d', rough: 0.05, pattern: 'glass', p: [1.6, 1.25, 0.08, 3.0], mirror: 0.1 },
  { name: 'mllRoller', color: '#b9bcba', rough: 0.5, metal: 0.4, pattern: 'panel', p: [50, 0.11, 0.015] },
  { name: 'mllRedRoof', color: '#9c5558', rough: 0.6, metal: 0.3, pattern: 'rib', p: [0.2, 0.03] },
  // Chair of Urban Water Systems Engineering (mll.mjs, sww): window ribbons in light frames (assumed; no photo found)
  { name: 'swwWindow', color: '#20262b', color2: '#a3a9ad', rough: 0.05, pattern: 'glass', p: [1.25, 1.5, 0.06, 3.0], mirror: 0.2 },
  // LMU Physics (lmu-physik.mjs): the weathered fair-faced concrete of the slab edges and the cornice in precast lengths
  // with dark streaks, the same without joints for slab faces and columns, the anthracite metal panels of the upper
  // storeys and of the ground floor, windows of 1 m panes in light aluminium frames with a transom 1.35 m over the sill,
  // the workshop's tall dark panels, the added storey's dark curtain wall and its horizontal cladding
  { name: 'lmuConcrete', color: '#adaba5', rough: 0.9, tex: ['concrete', 2.4, 0.7, 1], pattern: 'panel', p: [3.65, 50, 0.012], vary: 0.06 },
  { name: 'lmuSlab', color: '#a5a39d', rough: 0.9, tex: ['concrete', 2.4, 0.6] },
  { name: 'lmuPanel', color: '#64676a', rough: 0.55, metal: 0.2, pattern: 'panel', p: [1.36, 50, 0.012] },
  { name: 'lmuPanelLow', color: '#63686b', rough: 0.6, metal: 0.15, pattern: 'panel', p: [1.3, 1.45, 0.012] },
  { name: 'lmuWindow', color: '#20262b', color2: '#b8bdbf', rough: 0.05, pattern: 'glass', p: [1.0, 1.35, 0.05, 3.9] },
  { name: 'lmuWsPanel', color: '#3f4447', rough: 0.55, metal: 0.3, pattern: 'panel', p: [1.3, 50, 0.015] },
  { name: 'lmuCurtain', color: '#20262b', color2: '#33383d', rough: 0.05, pattern: 'glass', p: [1.25, 2.55, 0.07, 3.3], mirror: 0.2 },
  { name: 'lmuCladding', color: '#3c4145', rough: 0.5, metal: 0.4, pattern: 'panel', p: [50, 0.18, 0.02] },
  // CALA and LEX (cala-lex.mjs): the facade's light grey render and the white letter fragments on it, the entrances' glass
  // in anthracite frames with a transom, the windows in deep frames, a steel door leaf, the anthracite canopies and reveals,
  // the grilles' fine horizontal slats, the board-marked concrete of the east wall, the meadow roof and the dark stacks
  { name: 'calaRender', color: '#a7acb0', rough: 0.9, tex: ['plaster', 1.2, 0.35] },
  { name: 'calaLetter', color: '#e9eaea', rough: 0.85, tex: ['plaster', 1.2, 0.2] },
  { name: 'calaEntrance', color: '#20262b', color2: '#3a3f45', rough: 0.05, pattern: 'glass', p: [0.95, 2.45, 0.08, 3.25] },
  { name: 'calaWindow', color: '#20262b', color2: '#3a3f45', rough: 0.05, pattern: 'glass', p: [1.45, 1.4, 0.07, 3.0] },
  { name: 'calaDoor', color: '#6a7075', rough: 0.5, metal: 0.3 },
  { name: 'calaCanopy', color: '#3e4348', rough: 0.45, metal: 0.35 },
  { name: 'calaGrille', color: '#5d6266', rough: 0.5, metal: 0.4, pattern: 'panel', p: [50, 0.09, 0.03], vary: 0.02 },
  { name: 'calaConcrete', color: '#c6c1b4', rough: 0.85, tex: ['concrete', 2.4, 0.35], pattern: 'panel', p: [5.0, 2.7, 0.01], vary: 0.05 },
  { name: 'calaMeadow', color: '#8f9158', rough: 0.95, ground: ['meadow', 2] },
  { name: 'calaStack', color: '#5a5f63', rough: 0.45, metal: 0.5 },
  // a blue site container by the MLL's north-west corner (aerial photo 2025), in ribbed sheet
  { name: 'mllContainer', color: '#33608c', rough: 0.5, metal: 0.35, pattern: 'rib', p: [0.28, 0.04] },
  // Batch 6, the slide record: the inside of the MI building's Magistrale (magistrale.mjs) and its slides. The hall's dark
  // grey floor tiles of about 60 cm (photos), the blue floor of the galleries and the bridges, the white plaster of the
  // office fronts, slab edges and soffits, the offices' blue-grey doors and their windows, the light grey steel of the
  // bridges, the roof's girders and the posts, the dark steel of the stairs and their gratings, the wooden handrails,
  // the railings' upright bars (drawn by src/look/bars.js, not by the kit material), the chequer plate of the slides'
  // platforms, and a surface that is never drawn: parts that only stop the player (the slides' tubes, railings' tops)
  { name: 'magiFloor', color: '#45494e', rough: 0.3, tex: ['concrete', 2.4, 0.25], pattern: 'panel', p: [0.6, 0.6, 0.005], vary: 0.05 },
  { name: 'magiDeck', color: '#6584ab', rough: 0.75, pattern: 'panel', p: [1.8, 60, 0.004], vary: 0.02 },
  { name: 'magiWall', color: '#efefeb', rough: 0.85, tex: ['plaster', 0.9, 0.08] },
  { name: 'magiDoor', color: '#7d93a8', rough: 0.5, pattern: 'panel', p: [1.1, 2.2, 0.012], vary: 0 },
  { name: 'magiWindow', color: '#20262b', color2: '#cfd3d6', rough: 0.05, pattern: 'glass', p: [1.3, 1.4, 0.06, 3.6], mirror: 0.06 },
  { name: 'magiSteel', color: '#9aa3ab', rough: 0.45, metal: 0.5 },
  { name: 'magiDark', color: '#3c4147', rough: 0.5, metal: 0.4 },
  { name: 'magiTread', color: '#4a4f55', rough: 0.6, metal: 0.4, pattern: 'rib', p: [0.035, 0.008] },
  { name: 'magiWood', color: '#b88a58', rough: 0.5, tex: ['timber', 1.5, 0.4] },
  { name: 'magiBars', color: '#8d979f', rough: 0.45, metal: 0.5 },
  { name: 'slidePlate', color: '#a3aaaf', rough: 0.4, metal: 0.6, pattern: 'panel', p: [0.25, 0.25, 0.004], vary: 0 },
  { name: 'magiHidden', color: '#ff00ff' },
  { name: 'mensaFloor', color: '#646468', rough: 0.32, tex: ['concrete', 1.85, 0.48], pattern: 'panel', p: [2.607, 2.607, 0.006], vary: 0.04 },
  { name: 'mwStone', color: '#b5b4ac', rough: 0.29, tex: ['concrete', 1.8, 0.18], pattern: 'panel', p: [0.9, 0.9, 0.004], vary: 0.035 },
];
export const KIT_INDEX = Object.fromEntries(KIT.map((m, i) => [m.name, i]));
