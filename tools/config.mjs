// Shared configuration for the data tools: bounds, origin, projection and the source files.
//
// World axes (also used by the browser): x = E - ORIGIN.e, y = H - ORIGIN.h, z = -(N - ORIGIN.n).
// +x is east, +z is south, y is up, all in metres. E/N are ETRS89 / UTM zone 32N (EPSG:25832), H is DHHN2016.
import proj4 from 'proj4';

export const ORIGIN = { e: 698000, n: 5349000, h: 470 };

// The walkable campus.
export const BOUNDS_WGS84 = { south: 48.2575, west: 11.66, north: 48.271, east: 11.681 };
export const BOUNDS_UTM = { e0: 697375, e1: 698985, n0: 5348342, n1: 5349896 };
// Buildings are kept if their centroid lies inside the bounds grown by this margin (metres).
export const BUILDING_MARGIN = 60;

proj4.defs('EPSG:25832', '+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs +type=crs');
const toUtm = proj4('EPSG:4326', 'EPSG:25832');

/** WGS84 lat/lon -> [E, N] in EPSG:25832. */
export const latLonToUtm = (lat, lon) => toUtm.forward([lon, lat]);
/** WGS84 lat/lon -> local world [x, z]. */
export const latLonToWorld = (lat, lon) => { const [e, n] = latLonToUtm(lat, lon); return [e - ORIGIN.e, -(n - ORIGIN.n)]; };
/** UTM -> local world [x, z]. */
export const utmToWorld = (e, n) => [e - ORIGIN.e, -(n - ORIGIN.n)];
/** Local world [x, z] -> WGS84 [lat, lon]. */
export function worldToLatLon(x, z) {
  const [lon, lat] = toUtm.inverse([x + ORIGIN.e, ORIGIN.n - z]);
  return [lat, lon];
}

const GARCHING = '09184119'; // municipality key used by the Bavarian metalinks
export const SOURCES = {
  lod2: {
    metalink: `https://geodaten.bayern.de/odd/a/lod2/citygml/meta/metalink/${GARCHING}.meta4`,
    files: ['696_5348.gml', '698_5348.gml'],
  },
  dgm1: {
    metalink: `https://geodaten.bayern.de/odd/a/dgm/dgm1/meta/metalink/${GARCHING}.meta4`,
    files: ['697_5348.tif', '698_5348.tif', '697_5349.tif', '698_5349.tif'],
  },
  // Aerial photo, 20 cm per pixel: path edges, markings, paving and roofs are measured on it. Laser points: the real
  // shape of roofs that LoD2 simplifies away. Both are only used to measure, neither is shipped.
  dop20: {
    metalink: `https://geodaten.bayern.de/odd/a/dop20/meta/metalink/${GARCHING}.meta4`,
    files: ['32697_5348.tif', '32698_5348.tif', '32697_5349.tif', '32698_5349.tif'],
  },
  laser: {
    metalink: `https://geodaten.bayern.de/odd/a/laser/meta/metalink/${GARCHING}.meta4`,
    files: ['697_5348.laz', '698_5348.laz', '697_5349.laz', '698_5349.laz'],
  },
  // No metalink for these two: the size and SHA-256 are recorded in data/raw/manifest.json after the first fetch.
  landuse: { url: 'https://download1.bayernwolke.de/a/tn/lkr/tn_09184.zip', file: 'tn_09184.zip' },
  trees: { url: 'https://geodaten.bayern.de/odd/m/8/baeume3d/data/124023_baeume.gpkg', file: '124023_baeume.gpkg' },
};

export const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
export const USER_AGENT = 'campus-sim-data-tool/1.0';

export const CREDITS = [
  'Bayerische Vermessungsverwaltung – www.geodaten.bayern.de (CC BY 4.0, Daten verändert)',
  '© OpenStreetMap contributors (ODbL)',
  'Alps skyline: Terrain Tiles; produced using Copernicus data and information funded by the European Union - EU-DEM layers; ' +
    '© offene Daten Österreichs – Digitales Geländemodell (DGM) Österreich (CC BY 3.0 AT); ' +
    'SRTM and GMTED2010 data courtesy of the U.S. Geological Survey; ETOPO1: U.S. National Oceanic and Atmospheric Administration',
];
