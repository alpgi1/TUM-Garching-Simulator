// Exercise Blender's own glTF exporter, then read the result in Node.
// No browser or generated assets are required. Run from the repository root.
import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import sharp from 'sharp';
import { decodePack } from '../../src/data/pack.js';

const temp = mkdtempSync(join(tmpdir(), 'tum-blender-'));
function bake(script, name, pass = 'a') {
  const out = join(temp, pass);
  execFileSync(
    process.env.BLENDER ?? 'blender',
    ['-b', '-t', '2', '--factory-startup', '--python-exit-code', '1', '-P', 'tools/blender/' + script + '.py', '--', '--out', out],
    { env: { ...process.env, BLENDER_USER_CONFIG: join(temp, 'config') }, stdio: 'pipe' },
  );
  return readFileSync(join(out, name + '.glb'));
}

async function checkProps(glb) {
  assert.equal(glb.toString('ascii', 0, 4), 'glTF');
  assert.equal(glb.readUInt32LE(8), glb.length);
  const end = 20 + glb.readUInt32LE(12);
  const doc = JSON.parse(glb.toString('utf8', 20, end));
  function bytes(view) {
    const { byteOffset = 0, byteLength } = doc.bufferViews[view];
    return glb.subarray(end + 8 + byteOffset, end + 8 + byteOffset + byteLength);
  }
  assert.equal(doc.images.length, 1);
  assert.equal(doc.materials.length, 1);
  assert.equal(doc.materials[0].pbrMetallicRoughness.baseColorTexture.index, 0);
  const { data, info } = await sharp(bytes(doc.images[0].bufferView)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.equal(info.width, 512);
  assert.equal(info.height, 512);
  // A double sRGB transfer would turn the wood near black.
  const wood = [];
  for (let x = 0; x < 128; x++) for (let y = 384; y < 512; y++) wood.push(data[(y * 512 + x) * 3]);
  const avg = wood.reduce((a, b) => a + b) / wood.length;
  assert.ok(Math.abs(avg - 0xbc) < 4 && Math.max(...wood) - Math.min(...wood) > 40);

  const lods = new Map();
  for (const node of doc.nodes) {
    const { prop, lod } = node.extras;
    const mesh = doc.meshes[node.mesh];
    assert.equal(mesh.name, prop + '.L' + lod);
    assert.equal(mesh.primitives.length, 1);
    const { attributes, indices, material } = mesh.primitives[0];
    assert.equal(material, 0);
    const p = doc.accessors[attributes.POSITION];
    const colour = doc.accessors[attributes.COLOR_0];
    assert.equal(p.count, doc.accessors[attributes.NORMAL].count);
    assert.equal(p.count, doc.accessors[attributes.TEXCOORD_0].count);
    assert.equal(p.count, colour.count);
    assert.ok(Math.abs(p.min[1]) < 0.001, mesh.name + ' is off the ground');
    const buf = bytes(colour.bufferView);
    const data = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    const types = { 5121: ['getUint8', 1], 5123: ['getUint16', 2], 5126: ['getFloat32', 4] };
    const [method, size] = types[colour.componentType];
    const components = colour.type === 'VEC4' ? 4 : 3;
    const step = doc.bufferViews[colour.bufferView].byteStride ?? components * size;
    const ao = new Set();
    for (let i = 0; i < colour.count; i++) ao.add(data[method]((colour.byteOffset ?? 0) + i * step, true));
    assert.ok(ao.size > 1, mesh.name + ' has flat AO');
    const levels = lods.get(prop) ?? [];
    levels[lod] = doc.accessors[indices].count / 3;
    lods.set(prop, levels);
  }
  assert.equal(doc.nodes.length, 14);
  for (const prop of ['bench', 'bike', 'bin', 'bollard', 'car', 'lamp', 'sign']) {
    const [near, far] = lods.get(prop);
    assert.ok(near > 2 * far && far > 0);
    console.log(prop, near, '→', far, 'triangles');
  }
}

// Check the GLB directly too. Blender import and export use opposite v
// conversions so errors in the file could silently cancel out in Blender.
async function checkForecourt(glb) {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(glb).buffer, '');
  const obj = scene.getObjectByName('forecourt');
  const { position, uv, uv1 } = obj.geometry.attributes;
  const { meta, arrays } = decodePack(Uint8Array.from(gunzipSync(readFileSync('data/pack/models.bin.gz'))).buffer);
  const model = meta.models.find(m => m.id === 'forecourt');
  assert.deepEqual(obj.userData.origin, model.origin);
  const source = arrays['forecourt.kit'],
    xyz = arrays['forecourt.pos'];
  const idx = arrays['forecourt.idx'];
  assert.equal(obj.geometry.index.count, idx.length);
  // Blender's exact triangle comparison also covers winding. Here compare
  // multiplicity per corner against the browser pack decoder.
  function corners(indices, read) {
    return Array.from(indices, i => read(i).join(',')).sort();
  }
  const expected = corners(idx, i => [...xyz.subarray(i * 3, i * 3 + 3), ...source.subarray(i * 4, i * 4 + 4)]);
  const actual = corners(obj.geometry.index.array, i => [
    position.getX(i) * meta.posQ,
    position.getY(i) * meta.posQ,
    position.getZ(i) * meta.posQ,
    uv.getX(i) * meta.uvQ,
    uv.getY(i) * meta.uvQ,
    uv1.getX(i),
    uv1.getY(i),
  ]);
  assert.equal(
    actual.findIndex((point, i) => point !== expected[i]),
    -1,
    'kit corner mismatch',
  );
  console.log('forecourt', model.tris, 'triangles, positions and signed kit coordinates match');
}

try {
  const props = bake('props', 'props');
  await checkProps(props);
  await checkForecourt(bake('kit_roundtrip', 'forecourt'));
  if (process.argv.includes('--repeat')) {
    assert.ok(props.equals(bake('props', 'props', 'b')), 'prop GLBs differ between runs');
    console.log('Second prop export is byte-identical');
  }
} catch (err) {
  if (err.stdout) console.error(err.stdout.toString(), err.stderr.toString());
  throw err;
} finally {
  rmSync(temp, { recursive: true, force: true });
}
