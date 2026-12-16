// Opt-in visual QA. A raised test floor keeps the reference props under the
// current game's sky, sun, shadows, colour pipeline and post-processing.
// Nothing is added to the collision world or the baked street instances.
import * as T from 'three/webgpu';
import { uniform } from 'three/tsl';
import { createProps, propKinds } from '../world/props.js';
import { parkedGeometry, bikeMaterial } from '../world/bike.js';
import { fittings, printShop } from './fittings.js';
import { bollard, cycleRoof, flagpole, stone } from './streetPieces.js';
import { terminalPrints, stopPlate, directory, vending } from './transitFurniture.js';

const y = 90,
  pitch = 4.5;
const layout = [
  'flagpole',
  'lamp',
  'entry',
  'shelter',
  'bus',
  'guide',
  'history',
  'vending',
  'hedge',
  'wall',
  'bike',
  'picnic',
  'myRadl',
  'bin',
  'stone',
  'bench',
  'benchBack',
  'benchBlock',
  'block',
  'bollard',
];
const cells = Object.fromEntries(
  layout.map((name, i) => [
    name,
    {
      x: ((i % 5) - 2) * pitch,
      z: (Math.floor(i / 5) - 1.5) * pitch,
    },
  ]),
);

function streetSamples(facade, far) {
  const edge = (name, kind, h) => {
    const { x, z } = cells[name];
    return [x - 1.25, z, x + 1.25, z, y, y, kind, h];
  };
  const entry = cells.entry;
  const pack = {
    meta: { points: propKinds.length, entrances: 1 },
    arrays: {
      points: new Float32Array(propKinds.flatMap((name, i) => [cells[name].x, y, cells[name].z, 0, i])),
      lines: new Float32Array([...edge('hedge', 0, 1.22), ...edge('wall', 1, 0.87)]),
      entrances: new Float32Array([entry.x, y, entry.z - 0.44, 0, 1, 1.9]),
    },
  };
  const street = createProps(pack, facade);
  // One static instance per builder. Use the actual LOD meshes and materials,
  // pinning detail so a user can compare the identical view at both levels.
  for (const name of propKinds) {
    const mesh = street.getObjectByName('props-' + name + (far ? '-far' : '-near'));
    const { x, z } = cells[name];
    mesh.geometry.attributes.iP.setXYZW(0, x, y, z, 0);
    mesh.geometry.instanceCount = 1;
    mesh.geometry.boundingSphere.set(new T.Vector3(x, y + 2, z), 4);
    mesh.visible = true;
  }
  return street;
}

function labels(group, far) {
  const atlas = printShop(
    layout.map((name, i) => [
      name,
      '#35424a',
      (c, t) => {
        c.scale(1, 2.4);
        t(String(i + 1).padStart(2, '0'), 20, 53, 48, '#cfb26b');
        t(name, 110, 52, 59);
      },
    ]),
  );
  const names = atlas.panels(
    layout.map(key => ({
      key,
      x: cells[key].x,
      y: -cells[key].z - 1.59,
      z: 0,
      w: 1.75,
      h: 0.36,
      turn: 0,
    })),
  );
  names.name = far ? 'Simplified meshes' : 'Full meshes';
  names.rotation.x = -Math.PI / 2;
  names.position.y = y + 0.008;
  group.add(names);
}

export function warehouse(app, params, facade) {
  const stage = new T.Group(),
    far = params.get('lod') === 'far';
  stage.name = 'Prop warehouse';
  app.scene.add(stage);
  stage.add(streetSamples(facade, far));
  const world = { terrain: { surfaceAt: () => y }, addBox() {} };
  const printed = !!globalThis.document;
  const atlas = printed ? printShop(terminalPrints()) : null;
  const floor = fittings(stage, world, 'Reference floor', null, null);
  floor.box(0x899190, 0, y - 0.21, 0, 120, 0.3, 120);
  for (const { x, z } of Object.values(cells)) floor.box(0xb7b9b7, x, y - 0.05, z, pitch - 0.042, 0.1, pitch - 0.042);
  // A planar shadow receiver has no silhouette to cast. Exclude the
  // oversized floor from the shadow map to avoid diagonal self-shadowing.
  floor.finish().traverse(mesh => {
    mesh.castShadow = false;
  });
  const kit = fittings(stage, world, 'Reference objects', null, atlas);
  if (printed) labels(stage, far);
  for (const name of ['guide', 'history']) {
    const { x, z } = cells[name];
    directory(kit, world.terrain, x, z, 0, name === 'history');
  }
  stopPlate(kit, world.terrain, { n: 3, ...cells.bus }, 0);
  flagpole(kit, world.terrain, cells.flagpole.x, cells.flagpole.z);
  cycleRoof(kit, world.terrain, cells.shelter.x, cells.shelter.z, 3.18, 2.52, 0);
  bollard(kit, world.terrain, cells.bollard.x, cells.bollard.z, 'removable');
  stone(kit, world.terrain, cells.stone.x, cells.stone.z);
  kit.finish();
  const cabinet = fittings(stage, world, 'Food machine', null, atlas);
  vending(cabinet, world.terrain, 0, 0);
  const object = cabinet.finish();
  object.rotation.y = Math.PI / 2;
  object.position.set(cells.vending.x, 0, cells.vending.z);
  const bike = new T.Mesh(
    parkedGeometry(far, { ...cells.myRadl, y, yaw: Math.PI / 2, lean: -0.14, steer: -0.19 }),
    bikeMaterial({ fade: uniform(1), spin: uniform(0), stand: uniform(1) }),
  );
  bike.name = 'Rental bicycle';
  bike.castShadow = bike.receiveShadow = true;
  stage.add(bike);

  function show(name = params.get('warehouse')) {
    if (Object.hasOwn(cells, name)) {
      const { x, z } = cells[name];
      const size =
        name === 'flagpole' ? 9.8 : name === 'lamp' ? 4.5 : name === 'entry' || name === 'shelter' ? 3.8 : name === 'bus' ? 3 : 2;
      app.player.fly(x, y + size * 0.68, z + size * 1.28, 0, -0.23);
      return name;
    }
    const distance = Math.max(19, 22 / app.camera.aspect);
    app.player.fly(0, y + distance * 0.78, distance, 0, -0.7);
    return 'all';
  }
  return { stage, items: [...layout], far, show };
}
