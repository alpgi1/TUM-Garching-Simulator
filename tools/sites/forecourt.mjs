// forecourt.mjs: the ground between the mechanical engineering building and the U6, drawn by hand from the aerial
// photo (DOP20, 2025) and the laser heights (2022): Boltzmannstraße with its tree strips, the forecourt with its
// pattern of slab bands, the squares in front of the U6 shells.
//
// All coordinates are world metres [x, z]. The long temporary lecture hall that has stood on the forecourt since
// about 2023 is left out: the forecourt is shown open, as it was designed (and as DESIGN.md asks).

const at = (line, z) => {                              // x of a north-south line [[x, z], ...] at z
  let i = 1;
  while (i < line.length - 1 && line[i][1] < z) i++;
  const [ax, az] = line[i - 1], [bx, bz] = line[i];
  return ax + (bx - ax) * (z - az) / (bz - az);
};
/** The part of a north-south line between two z. */
const part = (line, z0, z1, dx = 0) => [[at(line, z0) + dx, z0], ...line.filter(p => p[1] > z0 && p[1] < z1).map(([x, z]) => [x + dx, z]), [at(line, z1) + dx, z1]];
/** Polygon between two north-south lines. */
const between = (w, e, z0, z1, dw = 0, de = 0) => [...part(w, z0, z1, dw), ...part(e, z0, z1, de).reverse()];

// Boltzmannstraße: west kerb, east kerb (a gutter line on the photo), outer edge of the eastern footway
const WEST = [[255.9, -401], [252.9, -380], [248.5, -353], [246.3, -340], [244.5, -325], [242.6, -312], [241.1, -300], [238.8, -285], [235.5, -265], [233.9, -255],
  [231.6, -240], [229.6, -225], [227.8, -210], [226, -198], [224.3, -185], [222.1, -170], [220.2, -157], [218.4, -147], [216.4, -130], [214.6, -120], [212.5, -108], [209.4, -90], [206.6, -78], [204.8, -70], [203, -62], [199.4, -46]];
const EAST = [[262.4, -401], [259.6, -385], [256.6, -367], [253.9, -350], [250.5, -325], [248, -308], [245.1, -291], [242.4, -271], [239.8, -250], [237.1, -235], [234.6, -220], [233.6, -210],
  [232.8, -200], [229.8, -176], [226.4, -153], [223.7, -131], [221.8, -122], [218.2, -108], [214.6, -92], [212.4, -79], [211, -68]];
const WALK = [[266.5, -392], [263.6, -372], [257.3, -345], [254.1, -322], [253.1, -316], [249.9, -294], [247.3, -275], [245.5, -264], [245, -262], [240.7, -229.3], [238, -214.7], [236.6, -203.8], [236.1, -160], [236, -147]];
// the dark band of small pavers along the forecourt, and west of the street further south the edge of the footway
const BAND = [[248.4, -399], [242.9, -360], [240.2, -345], [237.5, -325], [235.2, -305], [229.7, -261.5]];
const FOOT = [[247.6, -399], [228.8, -261.5], [227.6, -258], [225.3, -241], [223.5, -228], [222.7, -217.5], [221.4, -209.5], [220, -202], [217.3, -184], [216.4, -178], [214.5, -165], [213.1, -155], [211.8, -145], [210, -135], [208.6, -121.4], [207.4, -117.5],
  [204.6, -102], [201.8, -90], [199.5, -79.5], [195.9, -62.7], [194, -52]];

/** Strips of lawn with trees along the west kerb: [z0, z1, width]. */
const STRIPS = [[-394, -374.3, 2.9], [-368.5, -355.3, 2.8], [-349, -321.8, 2.7], [-314, -283, 2.4], [-263, -210, 2.8], [-200.3, -156.3, 2.9], [-149, -117, 3.3], [-102.5, -89.7, 3.2], [-76.8, -62.4, 4]];

// the forecourt: sett, crossed by light slab bands about 14.5 m apart
const COURT = [[198, -352.6], [206, -352.6], [221, -350.6], [222.4, -376], [219, -378], [222.6, -402], [248.2, -399.5], ...part(BAND, -398, -261.6), [226, -262], [221.5, -264], [213, -262], [205, -270], [198, -272], [198, -281], [203.2, -281], [203.2, -295], [201, -310],
  [197.5, -325], [190.5, -341.5], [184, -352]];
const NS = [[[200.8, -352], [202.4, -343.6], [204.4, -329.6], [206.6, -315], [208.4, -302.5]], [[216.4, -350], [217.9, -341], [220.6, -322], [224.2, -298]], [[223.3, -403], [225, -390], [232.3, -343], [236.6, -315]]];
const T0 = -341.2, TW = 14.3;                          // transverse bands pass x = 221 at T0 + k * TW
const bandT = (k, xa, xb) => [[xa, T0 + k * TW - (xa - 221) * 0.133], [xb, T0 + k * TW - (xb - 221) * 0.133]];

// three shallow steps curve across the entrance end of the forecourt. At their west end the first two turn north for
// about 3 m and die out in the rising ground (aerial photo); the third one's end lies in shade and is left straight.
const STEPS = [[[217.8, -292], [217.6, -288.6], [220.5, -287.3], [223, -285.7], [226.3, -283.4], [229.1, -281]], [[218.4, -297.2], [218.7, -294.3], [221.7, -293.2], [224.8, -291.8], [228.5, -289.1], [231.6, -286]], [[219.4, -297.9], [223, -297.1], [226.6, -295.7], [230, -293.7], [233, -291.4]]];

export const forecourt = {
  id: 'forecourt',
  /** Carriageway, also cut out of the kerb raster. Anything painted asphalt here by OSM is first turned into footway. */
  clear: [between(FOOT, WALK, -398, -150, -0.5, 0), between(FOOT, EAST, -150, -60, 0, 6)],
  carriageway: [between(WEST, EAST, -401, -62)],
  paint: [
    { cls: 'sett', poly: COURT },
    ...NS.map(line => ({ cls: 'slab', line, w: 1 })),
    { cls: 'slab', line: bandT(0, 198, 239), w: 1 }, { cls: 'slab', line: bandT(1, 198, 236.8), w: 1 }, { cls: 'slab', line: bandT(2, 202, 234.8), w: 1 },
    { cls: 'slab', line: bandT(-1, 221, 241), w: 1 }, { cls: 'slab', line: bandT(-2, 221.5, 243.2), w: 1 }, { cls: 'slab', line: bandT(-3, 220, 245.2), w: 1 },
    { cls: 'darkpaver', line: BAND, w: 1.5 },
    // squares at the U6 shells and the bus stop, light asphalt
    { cls: 'path', poly: [[246.8, -270.6], [270.4, -271.4], [271, -251.5], [270, -251.5], [269.4, -262.8], [257, -262.4], [245.5, -264.4]] },
    { cls: 'path', poly: [[229.5, -176], [236.6, -206.2], [236.1, -147], [228, -147.3], [223.2, -112.3], [221.8, -122]] },
    { cls: 'path', poly: [[214.4, -92], [222.3, -109.6], [221.4, -102], [218.4, -82.6], [233.7, -80.3], [236.2, -79.5], [233.6, -73.2], [234, -67.4], [211, -69.6]] },
    { cls: 'path', line: [[234.6, -147.5], [234.6, -79]], w: 2.4 },
    // paving between exit A and MW (OpenStreetMap has three round strips of bicycle parking there), and the path north
    { cls: 'paving', poly: [[268.8, -271.6], [284.8, -271.6], [283.6, -240], [279.4, -205], [268.8, -205]] },
    { cls: 'paving', line: [[269.8, -281], [269.8, -271]], w: 2.5 },
  ],
  /** Classes turned into another one inside a polygon: the ALKIS railway parcel of the U6 reaches the surface round the shells. */
  retint: [{ poly: [[190, -310], [300, -310], [300, -60], [190, -60]], from: ['rail'], cls: 'lawn' }],
  strips: STRIPS.map(([z0, z1, w]) => between(WEST, WEST, z0, z1, -w, 0)),
  /** Columnar hornbeams stand close together in the strips. */
  trees: STRIPS.flatMap(([z0, z1, w]) => {
    const n = Math.floor((z1 - z0 - 1.6) / 3.1), out = [];
    for (let i = 0; i <= n; i++) { const z = z0 + 0.8 + (z1 - z0 - 1.6) * (n ? i / n : 0.5); out.push([at(WEST, z) - w / 2, z]); }
    return out;
  }),
  treesClear: [between(FOOT, WALK, -401, -150, -1, 1), between(FOOT, EAST, -150, -50, -1, 4), COURT],
  /** White paint: zebra crossings [centre, along, stripe length, stripes, pitch], broken lines, solid lines. */
  zebras: [{ c: [239.7, -268.8], along: [-0.14, 0.99], len: 5.7, n: 7, pitch: 0.9 }, { c: [233.2, -405.2], along: [0.99, 0.14], len: 7, n: 8, pitch: 0.83 }, { c: [210, -81.6], along: [-0.17, 0.985], len: 6.6, n: 7, pitch: 1.05 }],
  lines: [
    { pts: [[257.6, -389.4], [261, -389.9]], w: 0.5 },
    { pts: [[213.9, -117.4], [211, -101.4]], w: 0.45, dash: [1.1, 1.1] }, { pts: [[210.7, -115.5], [208.6, -103.2]], w: 0.25, dash: [2.2, 1.1] }, { pts: [[206.9, -115.5], [205.2, -105]], w: 0.25, dash: [2.2, 1.1] },
    { pts: [[211.3, -71], [209.5, -63]], w: 0.45 }, { pts: [[208.9, -62.3], [207.2, -54]], w: 0.45, dash: [1.1, 1.1] },
    { pts: [[220.7, -68.2], [217.6, -54]], w: 0.2, dash: [1.6, 0.8] }, { pts: [[222.7, -67.8], [219.9, -53.6]], w: 0.2, dash: [1.6, 0.8] },
  ],
  /** The bus stop has its own high kerb (busKerb below); no ordinary one there. */
  noKerb: [between(EAST, EAST, -205.5, -122, -1, 1.5)],
  busKerb: part(EAST, -205.3, -122.4),
  steps: STEPS,
  /** The mapped low walls in here are seats, modelled in tools/models/forecourt.mjs. */
  noWalls: [[195, -345], [225, -345], [225, -55], [190, -55]],
};
