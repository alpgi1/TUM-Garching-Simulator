import { paintedTexture } from '../data/stream.js';
import { prepareLetters } from './wayfinding.js';
// ?look=autumn • art, movement and the public spaces of Garching.
import { night, entranceLight } from '../look/evening.js';
import * as T from 'three/webgpu';
import { prepareCourtLight } from '../look/courtLight.js';
import { performancePanel } from './performance.js';
import { munichClock } from '../audio/index.js';
import { cycling } from './cycling.js';
import { walkers, prepareWalks } from './walkers.js';
import { loadPack, loadJson } from '../data/pack.js';
import { doorReflections } from './reflections.js';
import { buildHall } from './hall.js';
import { photoMode } from './photo.js';
import { lectureVisit } from './lectureVisit.js';
import { afterClass } from './afterClass.js';
import { passport } from './passport.js';
import { shelf } from './shelf.js';
import { studio } from './studio.js';
import { readOutfit } from './outfits.js';
import { campusGuide } from './guide.js';
import { guidedWalk } from './walk.js';
import { contacts, packMotion } from './motion.js';
import { buildCourt } from './court.js';
import { student, students } from './students.js';
import { birds } from './birds.js';
import { galileo } from './galileo.js';
import { dining } from './dining.js';
import { concourse } from './platformHall.js';
import { transfers } from './transfer.js';
import { station } from './station.js';
import { parkedCars } from './parked.js';
import { parkedBikes } from './parking.js';
import { miSquare } from './miSquare.js';
import { prepareDrum } from '../look/drum.js';
import { autumnLeaves } from './leaffall.js';
import { planting } from './planting.js';
import { extras, prepareExtraShadows } from './extras.js';
import { servingLunch } from './flow.js';
import { campusCast } from './calendarFlow.js';
import { roadTraffic } from './traffic.js';
import { buildMagistrale } from './magistrale.js';
import { miPrint } from './miPrint.js';
import { faculty } from './faculty.js';

export async function loadAutumn() {
  const loader = new T.TextureLoader();
  const q = new URLSearchParams(location.search);
  const travel = q.get('crowd') !== '0' && q.get('walks') !== '0';
  const [pack, maps, paths, lots, lanes, plantingData] = await Promise.all([
    loadPack('./assets/character/student.bin.gz'),
    Promise.all([paintedTexture(loader, './assets/autumn/court.webp'), paintedTexture(loader, './assets/autumn/lounge.webp')]),
    travel ? loadJson('./assets/autumn/paths.json') : null,
    q.get('detail') !== '0' && q.get('cars') !== '0' ? loadJson('./assets/autumn/parking-rows.json') : null,
    travel && q.get('cycles') !== '0' ? loadJson('./assets/autumn/cycleways.json') : null,
    q.get('detail') !== '0' ? loadJson('./assets/autumn/planting.json') : null,
    travel ? prepareWalks() : null,
    prepareDrum(loader),
    prepareLetters(loader),
    !q.has('t') && !q.has('d') && q.get('gi') !== '0' ? prepareCourtLight() : null,
  ]);
  for (const tex of maps) {
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
  }
  const style = readOutfit();
  const { avatar, bag } = student(pack, 0, style);
  return {
    avatar,
    install({ scene, models, world, player, camera, sun, renderer, gradeUniforms, params, propsPack, forest, when, survey }) {
      // With the sun below the horizon, use the sky instead of shining through the ground.
      const elevation = sun.position.y - sun.target.position.y;
      if (!params.has('sun')) sun.intensity = 3.96 * T.MathUtils.smoothstep(elevation, 0, 265);
      if (elevation <= 0) sun.castShadow = false;
      sun.color.set(0xffdeba).lerp(new T.Color(0xff9967), night);
      if (!params.has('env')) scene.environmentIntensity = 0.73 + night * 1.18;
      const sky = new T.HemisphereLight(0xa5ccff, 0xffb772, 0.38 + night * 0.19);
      sky.color.lerp(new T.Color(0x9ebdff), night);
      sky.groundColor.lerp(new T.Color(0x924e39), night);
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
      const clock = munichClock(when);
      const fullCast = animate ? extras(pack) : null;
      const person = campusCast(fullCast, clock);
      const insideMI =
        params.get('hall') !== '0' && params.get('detail') !== '0' ? buildMagistrale(scene, world, miPrint(), person, fullCast) : null;
      const detailed = params.get('detail') !== '0';
      const road = detailed ? faculty(scene, world, person) : null;
      const square = detailed ? miSquare(scene, world, person) : null;
      const terrace = detailed ? galileo(scene, world, person) : null;
      const lunchCrowd = servingLunch(clock.seconds, clock.weekday, clock.date);
      const lunch = detailed ? dining(scene, world, lunchCrowd ? fullCast : null) : null;
      const entrances = detailed ? station(scene, world, person) : null;
      const platform = detailed && params.get('platform') !== '0' ? concourse(scene, world, person, clock) : null;
      if (platform) {
        player.station = transfers(player);
        avatar.group.traverse(o => o.layers.enable(1));
      }
      const flock = detailed && animate ? birds(scene, world) : null;
      const bikes = detailed && params.get('parking') !== '0' ? parkedBikes(scene, world, propsPack, survey) : null;
      const cars = lots ? parkedCars(scene, world, lots, clock) : null;
      const falling = detailed && params.get('leaves') !== '0' ? autumnLeaves(scene, world, forest) : null;
      const gardens = plantingData ? planting(scene, world, plantingData) : null;
      const traffic = paths ? walkers(scene, pack, world, camera, player, people, paths, clock) : null;
      const riders = lanes ? cycling(scene, pack, world, lanes, clock, player) : null;
      const roadUsers = traffic && params.get('cars') !== '0' && params.get('traffic') !== '0'
        ? roadTraffic(scene, world, player, traffic.flow.people, riders?.flow.riders ?? [], clock, fullCast) : null;
      prepareExtraShadows(scene);
      const lamps = entranceLight(scene);
      const shade = contacts(scene, people, world, player),
        moveBag = packMotion(avatar, bag);
      let elapsed = 0;
      // The A/B test masks only campus actors. Store the original visibility,
      // including distance-culling state, so cancelling a run is reversible.
      const hidden = new Map();
      const activity = {
        set(on) {
          if (on) {
            for (const [object, was] of hidden) object.visible = was;
            hidden.clear();
          } else if (!hidden.size) {
            const actors = new Set(people.slice(1).map(a => a.group));
            scene.traverse(o => {
              if (actors.has(o) || o.material?.userData?.seatedOrStanding ||
                ['Campus • cyclists', 'Campus • footways', 'Campus • open lots', 'Campus • road traffic'].includes(o.name) ||
                o.name.startsWith('Campus • parked bikes ')) {
                hidden.set(o, o.visible);
                o.visible = false;
              }
            });
          }
        },
        step(dt) {
          if (hidden.size) return;
          traffic?.update(dt);
          riders?.update(dt, camera);
          roadUsers?.update(dt, camera);
          bikes?.update(camera);
          cars?.update(camera);
          if (group.visible) animate?.(dt);
        },
      };
      return {
        activity,
        fullCast,
        pack,
        passport,
        afterClass(app) {
          player.lecture = lectureVisit(app, fullCast);
          return afterClass(app, !!insideMI);
        },
        performancePanel,
        shelf,
        campusGuide,
        photoMode,
        studio: app => studio(app, pack, style),
        render() {
          shade();
          if (!group.visible || !camera.layers.isEnabled(0)) return;
          reflections.update(elapsed, camera.position, people);
          elapsed = 0;
        },
        guide: guidedWalk(player, renderer.domElement),
        update(dt) {
          player.station?.update();
          platform?.(dt, camera);
          player.lecture?.update();
          lamps?.(camera);
          insideMI?.(camera, dt, player);
          road?.(camera);
          square?.(camera);
          terrace?.(camera);
          lunch?.(camera);
          entrances?.(camera);
          flock?.(dt, camera);
          falling?.(camera, dt, player.body);
          gardens?.(camera);
          const near = Math.hypot(camera.position.x - 217, camera.position.z + 272) < 110;
          group.visible = near;
          activity.step(dt);
          swap(near);
          if (near) {
            drift?.(dt, player.body);
            elapsed += dt;
          }
          moveBag(dt, player.body, player.slide?.active);
        },
      };
    },
  };
}
