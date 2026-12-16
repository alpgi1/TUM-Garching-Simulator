// Cast-metal capitals in the architectural pack. The flat and curved mounts
// both use the same local basis (along, up, distance out of the wall).
import { ShapePath, ExtrudeGeometry } from 'three';
import outlines from '../sites/inscriptions.json' with { type: 'json' };
import register from '../sites/signs.json' with { type: 'json' };

const library = new Map();
function capital(char) {
  if (library.has(char)) return library.get(char);
  const path = new ShapePath();
  for (const [op, ...values] of outlines[char].cmds) {
    if (op === 'M') path.moveTo(...values);
    else if (op === 'L') path.lineTo(...values);
    else if (op === 'C') path.bezierCurveTo(...values);
    else if (op === 'Q') path.quadraticCurveTo(...values);
    else if (op === 'Z') path.currentPath.closePath();
    else throw Error('Unsupported glyph segment ' + op);
  }
  const mesh = new ExtrudeGeometry(path.toShapes(), { depth: 1, bevelEnabled: false, curveSegments: 2 });
  library.set(char, mesh.attributes.position.array);
  return library.get(char);
}

export function inscription(model, key, position, mat, depth) {
  const {
    text,
    size: [width, height],
  } = register.signs.find(row => row.key === key);
  const tracking = 0.105;
  const length = [...text].reduce((x, char) => x + outlines[char].advance + tracking, 0) - tracking;
  const sx = width / length;
  let start = 0;
  model.thin(() => {
    for (const c of text) {
      if (c !== ' ') {
        const shape = capital(c);
        const project = i => position((start + shape[i]) * sx, shape[i + 1] * height, shape[i + 2] * depth);
        for (let i = 0; i < shape.length; i += 9) model.face([project(i), project(i + 3), project(i + 6)], mat);
      }
      start += outlines[c].advance + tracking;
    }
  });
}
