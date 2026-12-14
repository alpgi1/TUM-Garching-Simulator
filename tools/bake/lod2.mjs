// lod2.mjs: stream Bavarian LoD2 CityGML 1.0 tiles into plain building records.
//
// What the AdV LoD2 profile looks like (checked on tiles 696_5348 and 698_5348):
//   cityObjectMember > bldg:Building[gml:id]
//     gen:stringAttribute[name=HoeheGrund|HoeheDach|NiedrigsteTraufeDesGebaeudes] > gen:value
//     bldg:function, bldg:roofType, bldg:measuredHeight, (bldg:storeysAboveGround)
//     bldg:lod2Solid           -> only xlink:hrefs to the polygons below: ignored
//     bldg:boundedBy > bldg:{Roof,Wall,Ground}Surface > ... > gml:Polygon > gml:{exterior,interior} > gml:LinearRing > gml:posList
//     (bldg:consistsOfBuildingPart > bldg:BuildingPart, same inside: merged into the parent building)
// Coordinates are EPSG:25832 + DHHN2016 heights. Buildings are not clipped at tile borders, so the same gml:id can
// appear in two tiles: the caller deduplicates by id.
import { createReadStream } from 'node:fs';
import sax from 'sax';

const SURFACES = new Set(['RoofSurface', 'WallSurface', 'GroundSurface', 'ClosureSurface', 'OuterCeilingSurface', 'OuterFloorSurface']);
const local = n => n.slice(n.indexOf(':') + 1);

/** Parse one tile. Calls onBuilding(record) for each building:
 *  { id, attrs: {HoeheGrund, ...}, fn, roofType, measuredHeight, storeys, polys: [{ type, rings: [Float64Array xyz...] }] } */
export function parseLod2(path, onBuilding) {
  return new Promise((resolve, reject) => {
    const parser = sax.createStream(true, { trim: false, normalize: false });
    let b = null, depth = 0, surf = null, poly = null, ring = null, text = null, attrName = null, field = null;
    parser.on('opentag', node => {
      const name = local(node.name);
      if (name === 'Building' && !b) { b = { id: node.attributes['gml:id'], attrs: {}, polys: [], parts: 0 }; depth = 0; }
      if (!b) return;
      depth++;
      if (name === 'BuildingPart') b.parts++;
      else if (SURFACES.has(name)) surf = name;
      else if (name === 'Polygon' && surf) poly = { type: surf, rings: [] };
      else if ((name === 'exterior' || name === 'interior') && poly) ring = name;
      else if ((name === 'posList' || name === 'pos') && poly && ring) text = [];
      else if (name === 'stringAttribute' || name === 'doubleAttribute' || name === 'intAttribute') attrName = node.attributes.name;
      else if (name === 'value' && attrName) text = [];
      else if (['function', 'roofType', 'measuredHeight', 'storeysAboveGround'].includes(name) && !surf) { field = name; text = []; }
    });
    parser.on('text', t => { if (text) text.push(t); });
    parser.on('closetag', tag => {
      if (!b) return;
      const name = local(tag);
      depth--;
      if ((name === 'posList' || name === 'pos') && text && poly) {
        const v = text.join('').trim().split(/\s+/).map(Number);
        if (name === 'pos' && poly._pos) poly._pos.push(...v);
        else if (name === 'pos') poly._pos = v;
        else poly.rings.push({ kind: ring, xyz: v });
        text = null;
      } else if (name === 'LinearRing' && poly?._pos) { poly.rings.push({ kind: ring, xyz: poly._pos }); poly._pos = null; }
      else if (name === 'value' && text && attrName) { b.attrs[attrName] = text.join('').trim(); text = null; }
      else if (/^(string|double|int)Attribute$/.test(name)) attrName = null;
      else if (field && name === field) {
        const s = text.join('').trim();
        if (!(field === 'measuredHeight' && b.measuredHeight)) b[field] = s; // a part's height never overrides the building's
        field = null; text = null;
      } else if (name === 'Polygon' && poly) {
        // exterior ring first, then holes; drop the closing duplicate vertex
        const ext = poly.rings.filter(r => r.kind === 'exterior'), int = poly.rings.filter(r => r.kind === 'interior');
        const rings = [...ext, ...int].map(r => {
          const a = r.xyz; let n = a.length / 3;
          if (n > 1 && a[0] === a[(n - 1) * 3] && a[1] === a[(n - 1) * 3 + 1] && a[2] === a[(n - 1) * 3 + 2]) n--;
          return Float64Array.from(a.slice(0, n * 3));
        }).filter(r => r.length >= 9);
        if (rings.length) b.polys.push({ type: poly.type, rings });
        poly = null;
      } else if (name === 'exterior' || name === 'interior') ring = null;
      else if (SURFACES.has(name)) surf = null;
      else if (name === 'Building' && depth === 0) {
        onBuilding({
          id: b.id, attrs: b.attrs, fn: b.function || '', roofType: +b.roofType || 0,
          measuredHeight: +b.measuredHeight || 0, storeys: +b.storeysAboveGround || 0, parts: b.parts, polys: b.polys,
        });
        b = null;
      }
    });
    parser.on('error', reject);
    parser.on('end', resolve);
    createReadStream(path).pipe(parser);
  });
}
