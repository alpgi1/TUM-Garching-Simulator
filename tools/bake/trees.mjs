// trees.mjs: read Bavarian 'Einzelbäume' (GeoPackage points) inside a UTM box.
//
// The file for one lot (e.g. 124023) holds one feature table per 1 km row of northing ('5348_trees' covers
// N 5348000-5349000), each with an R-tree index. Columns: ID, dgmhoehe (ground, DHHN2016), baumhoehe (tree height
// above ground). GeoPackage geometry blob: 'GP' | version | flags | int32 srs_id | optional envelope | WKB point.
import { DatabaseSync } from 'node:sqlite';

const ENVELOPE_BYTES = [0, 32, 48, 48, 64];

function wkbPoint(blob) {
  const dv = new DataView(blob.buffer, blob.byteOffset, blob.byteLength);
  if (dv.getUint8(0) !== 0x47 || dv.getUint8(1) !== 0x50) throw new Error('not a GeoPackage geometry');
  const flags = dv.getUint8(3);
  const o = 8 + ENVELOPE_BYTES[(flags >> 1) & 7];
  const le = dv.getUint8(o) === 1;
  const type = dv.getUint32(o + 1, le) % 1000;
  if (type !== 1) throw new Error(`expected a point, got WKB type ${type}`);
  return [dv.getFloat64(o + 5, le), dv.getFloat64(o + 13, le)];
}

export function readTrees(path, box) {
  const db = new DatabaseSync(path, { readOnly: true });
  try {
    const tables = db.prepare(`SELECT c.table_name AS t, g.column_name AS geom FROM gpkg_contents c
      JOIN gpkg_geometry_columns g ON g.table_name = c.table_name
      WHERE c.data_type = 'features' AND c.srs_id = 25832
        AND c.min_x <= ? AND c.max_x >= ? AND c.min_y <= ? AND c.max_y >= ?`).all(box.e1, box.e0, box.n1, box.n0);
    const trees = [], used = [];
    for (const { t, geom } of tables) {
      const pk = db.prepare(`PRAGMA table_info("${t}")`).all().find(c => c.pk)?.name || 'fid';
      const rtree = `rtree_${t}_${geom}`;
      const indexed = db.prepare('SELECT name FROM sqlite_master WHERE name = ?').get(rtree);
      const rows = indexed
        ? db.prepare(`SELECT x."${geom}" AS g, x.dgmhoehe AS ground, x.baumhoehe AS height FROM "${t}" x JOIN "${rtree}" r ON x."${pk}" = r.id
            WHERE r.minx <= ? AND r.maxx >= ? AND r.miny <= ? AND r.maxy >= ?`).all(box.e1, box.e0, box.n1, box.n0)
        : db.prepare(`SELECT "${geom}" AS g, dgmhoehe AS ground, baumhoehe AS height FROM "${t}"`).all();
      let n = 0;
      for (const r of rows) {
        const [e, nn] = wkbPoint(r.g);
        if (e < box.e0 || e > box.e1 || nn < box.n0 || nn > box.n1) continue;
        trees.push({ e, n: nn, ground: +r.ground, height: +r.height });
        n++;
      }
      used.push(`${t}:${n}`);
    }
    return { tables: used, trees };
  } finally { db.close(); }
}
