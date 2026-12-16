// Profile numbers 0..5 are those in the base pack. For 6..10 see facade.js.
// These are visual adjustments, never changes to the LoD2 source or place index.
const profiles = {
  108698296: [6, 3.65], // SAP glazing behind the fins
  52738490: [7, 4.65], // Interim Audimax
  108180750: [8, 4.24], // ECE
  108858948: [9, 3.95], // Siemens
  5284429: [10, 3.08],
  5284430: [10, 3.08], // MSB
  5284559: [2, 4.22], // Newton, three levels
  5284375: [4, 4],
  5284502: [4, 4], // library halls
  8486668: [4, 4],
  8486872: [4, 4], // computing halls
  5323186: [4, 4, 3],
  5323188: [4, 4, 3],
  5323182: [4, 4, 3], // shed halls
  5323132: [4, 4],
  5323139: [4, 4], // L6 hall
  5284438: [4, 4, 3], // sheet gable
};
export const siteID = b => Number(b.gml?.split('_').pop());
export const cityProfile = b => profiles[siteID(b)];
