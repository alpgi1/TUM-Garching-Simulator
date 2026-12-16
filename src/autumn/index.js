// ?look=autumn • art, movement and the public spaces of Garching.
import * as T from 'three/webgpu';
import { prepareCourtLight } from '../look/courtLight.js';
import { performancePanel } from './performance.js';
import { munichClock } from '../audio/index.js';
import { walkers, prepareWalks } from './walkers.js';
import { loadPack, loadJson } from '../data/pack.js';
import { doorReflections } from './reflections.js';
import { buildHall } from './hall.js';
import { campusGuide } from './guide.js';
import { guidedWalk } from './walk.js';
import { contacts, packMotion } from './motion.js';
import { buildCourt } from './court.js';
import { student, students } from './students.js';
import { birds } from './birds.js';
import { galileo } from './galileo.js';
import { dining } from './dining.js';
import { station } from './station.js';
import { parkedBikes } from './parking.js';
import { miSquare } from './miSquare.js';
import { prepareDrum } from '../look/drum.js';
import { autumnLeaves } from './leaffall.js';
import { extras } from './extras.js';
import { buildMagistrale } from './magistrale.js';
import { miPrint } from './miPrint.js';

export async function loadAutumn() {
  const loader = new T.TextureLoader();
  const q = new URLSearchParams(location.search);
  const travel = q.get('crowd') !== '0' && q.get('walks') !== '0';
  const [pack, maps, paths] = await Promise.all([
    loadPack('./assets/character/student.bin.gz'),
    Promise.all([loader.loadAsync('./assets/autumn/court.webp'), loader.loadAsync('./assets/autumn/lounge.webp')]),
    travel ? loadJson('./assets/autumn/paths.json') : null,
    travel ? prepareWalks() : null,
    prepareDrum(loader),
    !q.has('t') && !q.has('d') && q.get('gi') !== '0' ? prepareCourtLight() : null,
  ]);
  for (const tex of maps) {
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
  }
  const { avatar, bag } = student(pack, 0);
  return {
    avatar,
    install({ scene, models, world, player, camera, sun, renderer, gradeUniforms, params, propsPack, forest, when, survey }) {
      if (!params.has('sun')) sun.intensity = 3.96;
      sun.color.set(0xffdeba);
      if (!params.has('env')) scene.environmentIntensity = 0.73;
      const sky = new T.HemisphereLight(0xa5ccff, 0xffb772, 0.38);
      scene.add(sky);
      gradeUniforms.lift.value.set(0.012, 0.021, 0.047);
      gradeUniforms.gain.value.set(1.035, 1, 0.986);
      gradeUniforms.saturation.value = 1.03;
      gradeUniforms.vignette.value = 0.26;
      player.follow.sway = params.get('sway') === '0' || matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1;
      player.follow.shoulder = 0.68;
      player.follow.restPitch = 0.012;
      player.follow.want = 3.45;
      const group = new T.Group();
      group.name = 'MW • between lectures';
      scene.add(group);
      const reflections = doorReflections(),
        people = [avatar];
      const swap = buildHall(group, models.group.getObjectByName('model_mw'), maps, reflections.map);
      const drift = buildCourt(group, world, params.get('leaves') !== '0' && params.get('detail') !== '0');
      const animate = params.get('crowd') === '0' ? null : students(group, pack, world, player, camera, people);
      const person = animate ? extras(pack) : null;
      const insideMI =
        params.get('hall') !== '0' && params.get('detail') !== '0' ? buildMagistrale(scene, world, miPrint(), person) : null;
      const detailed = params.get('detail') !== '0';
      const square = detailed ? miSquare(scene, world, person) : null;
      const terrace = detailed ? galileo(scene, world, person) : null;
      const lunch = detailed ? dining(scene, world, person) : null;
      const entrances = detailed ? station(scene, world, person) : null;
      const flock = detailed && animate ? birds(scene, world) : null;
      const bikes = detailed && params.get('parking') !== '0' ? parkedBikes(scene, world, propsPack, survey) : null;
      const falling = detailed && params.get('leaves') !== '0' ? autumnLeaves(scene, world, forest) : null;
      const traffic = paths ? walkers(scene, pack, world, camera, player, people, paths, munichClock(when)) : null;
      const shade = contacts(scene, people, world, player),
        moveBag = packMotion(avatar, bag);
      let elapsed = 0;
      return {
        performancePanel,
        campusGuide,
        render() {
          shade();
          if (!group.visible) return;
          reflections.update(elapsed, camera.position, people);
          elapsed = 0;
        },
        guide: guidedWalk(player, renderer.domElement),
        update(dt) {
          insideMI?.(camera);
          square?.(camera);
          terrace?.(camera);
          traffic?.update(dt);
          lunch?.(camera);
          entrances?.(camera);
          flock?.(dt, camera);
          bikes?.update(camera);
          falling?.(camera, dt, player.body);
          const near = Math.hypot(camera.position.x - 217, camera.position.z + 272) < 110;
          group.visible = near;
          swap(near);
          if (near) {
            animate?.(dt);
            drift?.(dt, player.body);
            elapsed += dt;
          }
          moveBag(dt, player.body, player.slide?.active);
        },
      };
    },
  };
}
