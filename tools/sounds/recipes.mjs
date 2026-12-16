// recipes.mjs: every sound the app plays, where it comes from and how it is cut. Read by tools/sounds.mjs.
//
// SOURCES: one entry per recording or pack, with what CREDITS.md needs (title, author, licence, page) and how to get it:
//   kenney: '<asset slug>'           a Kenney zip (fetch.mjs, kenney())
//   zip: url                         a zip on a plain URL
//   url: url                         one file
//   commons: 'File name.ogg'         Wikimedia Commons, through Special:FilePath (spaced, retried)
//   wav: url                         a long WAV; recipes name the seconds they need and only those bytes are fetched
//
// RECIPES: one entry per sound, id -> { src, file (an entry in a zip), from, to (seconds), ... } with
//   bus      'steps' | 'effects' | 'ui' | 'ambience' (the engine's mixer buses; only for the record here)
//   target   loudness in LUFS: momentary (the loudest 400 ms) for one-shots, integrated for beds (`loop`)
//   link     take the gain of another recipe instead of a target (keeps a recording's parts at their own levels)
//   loop     crossfade in seconds: the sound becomes a seamless loop (equal power)
//   rate     sample rate of the MP3 (44100, 32000 or 22050), kbps its bit rate (mono; LAME takes 32, 40, 48, 64, 80, 96)
//   stereo   keep L/R for diffuse, non-positional beds (target measured on the mono fold-down)
//   hp, lp   high- and low-pass corners in Hz, applied before the loudness step
//   fadeIn, fadeOut  seconds (one-shots get 2 ms and 15 ms unless given)
//
// Targets differ from docs/plans/4b.md 5.6 (steps -20, one-shots -18, UI -24, beds -23) where the source would need more
// than about 2 dB of limiting to get there (the tool stops if a sound needs more than 2.5 dB): the 0.13 s steps measure
// about -24 LUFS over a 400 ms window with their peaks at -0.5 dBFS, so they keep about that level, and the engine's
// gains set the mix. See docs/plans/4b-sounds.md.

const OGA = 'https://opengameart.org/sites/default/files/';
const ARCHIVE = id => `https://archive.org/download/${id}/`;

export const SOURCES = {
  'cb-boots': {
    title: 'Footsteps on different surfaces (boots)', author: 'congusbongus, from "footstep-concrete.wav" by swuing',
    licence: 'CC BY 3.0', licenceUrl: 'https://creativecommons.org/licenses/by/3.0/', page: 'https://opengameart.org/content/footsteps-on-different-surfaces',
    original: 'https://freesound.org/people/swuing/sounds/38873/', zip: OGA + 'footsteps_0.zip', cache: 'opengameart/footsteps_0.zip',
  },
  'cb-grass': {
    title: 'Footsteps on different surfaces (grass)', author: 'congusbongus, from "footstep-grass.wav" by swuing',
    licence: 'CC BY 3.0', licenceUrl: 'https://creativecommons.org/licenses/by/3.0/', page: 'https://opengameart.org/content/footsteps-on-different-surfaces',
    original: 'https://freesound.org/people/swuing/sounds/38874/', zip: OGA + 'footsteps_0.zip', cache: 'opengameart/footsteps_0.zip',
  },
  'cb-metal': {
    title: 'Footsteps on different surfaces (metal)', author: 'congusbongus, from "fboots on aluminum ladder 01" by Eelke',
    licence: 'CC BY 3.0', licenceUrl: 'https://creativecommons.org/licenses/by/3.0/', page: 'https://opengameart.org/content/footsteps-on-different-surfaces',
    original: 'https://freesound.org/people/Eelke/sounds/462598/', zip: OGA + 'footsteps_0.zip', cache: 'opengameart/footsteps_0.zip',
  },
  'cb-gravel': {
    title: 'Footsteps on different surfaces (gravel)', author: 'congusbongus, from the pack "Gravel Footsteps" by Ali_6868',
    licence: 'CC0 1.0', licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/', page: 'https://opengameart.org/content/footsteps-on-different-surfaces',
    zip: OGA + 'footsteps_0.zip', cache: 'opengameart/footsteps_0.zip',
  },
  'kenney-impact': {
    title: 'Impact Sounds', author: 'Kenney', licence: 'CC0 1.0', licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    page: 'https://kenney.nl/assets/impact-sounds', kenney: 'impact-sounds', cache: 'kenney/impact-sounds.zip',
  },
  'kenney-interface': {
    title: 'Interface Sounds', author: 'Kenney', licence: 'CC0 1.0', licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    page: 'https://kenney.nl/assets/interface-sounds', kenney: 'interface-sounds', cache: 'kenney/interface-sounds.zip',
  },
  'kenney-rpg': {
    title: 'RPG Audio', author: 'Kenney', licence: 'CC0 1.0', licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    page: 'https://kenney.nl/assets/rpg-audio', kenney: 'rpg-audio', cache: 'kenney/rpg-audio.zip',
  },
  'leuphana-bell': {
    title: 'Bicycle-bell-1.wav (recorded on the Leuphana campus by Marcus Speckin)', author: 'Soundscape Leuphana',
    licence: 'CC0 1.0', licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/', page: 'https://commons.wikimedia.org/wiki/File:Bicycle-bell-1.wav',
    commons: 'Bicycle-bell-1.wav', cache: 'commons/Bicycle-bell-1.wav',
  },
  'kresiek-outside': {
    title: 'AMB Outside 1', author: 'Kresiek', licence: 'CC0 1.0', licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    page: 'https://opengameart.org/content/amb-outside-1', url: OGA + 'amb_outdoor1_loop.ogg', cache: 'opengameart/amb_outdoor1_loop.ogg',
  },
  'mysid-blackbird': {
    title: 'Turdus_merula_2.ogg (a blackbird in southern Finland)', author: 'Oona Räisänen (Mysid)', licence: 'Public domain',
    licenceUrl: 'https://commons.wikimedia.org/wiki/Template:PD-self', page: 'https://commons.wikimedia.org/wiki/File:Turdus_merula_2.ogg',
    commons: 'Turdus_merula_2.ogg', cache: 'commons/Turdus_merula_2.ogg',
  },
  'mysid-greattit': {
    title: 'Parus_major.ogg (a great tit in southern Finland)', author: 'Oona Räisänen (Mysid)', licence: 'Public domain',
    licenceUrl: 'https://commons.wikimedia.org/wiki/Template:PD-self', page: 'https://commons.wikimedia.org/wiki/File:Parus_major.ogg',
    commons: 'Parus_major.ogg', cache: 'commons/Parus_major.ogg',
  },
  'ignasd-traffic': {
    title: 'High traffic road sounds', author: 'IgnasD', licence: 'CC0 1.0', licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    page: 'https://opengameart.org/content/high-traffic-road-sounds', url: OGA + 'gatve%20Varniu_3.ogg', cache: 'opengameart/gatve_Varniu_3.ogg',
  },
  'thimras-river': {
    title: 'Park ambiences (park_ambience_river.wav)', author: 'Thimras', licence: 'CC0 1.0', licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    page: 'https://opengameart.org/content/park-ambiences', wav: OGA + 'park_ambience_river.wav', cache: 'opengameart/park_ambience_river',
  },
  'thimras-wind': {
    title: 'Park ambiences (park_ambience_wind.wav)', author: 'Thimras', licence: 'CC0 1.0', licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    page: 'https://opengameart.org/content/park-ambiences', url: OGA + 'park_ambience_wind.wav', cache: 'opengameart/park_ambience_wind.wav',
  },
  'lampen-ubahn': {
    title: 'St.-Quirin-Platz, 81547 München, Deutschland - u-bahn münchen (the platform at Kolumbusplatz)', author: 'ulrich.lampen, radio aporee ::: maps',
    licence: 'Public Domain Mark 1.0', licenceUrl: 'https://creativecommons.org/publicdomain/mark/1.0/', page: 'https://archive.org/details/aporee_60844_69935',
    wav: ARCHIVE('aporee_60844_69935') + 'MunchenGiesingUBahn20230702125123.wav', cache: 'archive/aporee_60844_69935',
  },
  'schulte-escalator': {
    title: 'Rüttenscheid, Essen, Deutschland - essen, rüttenscheider str, subway station (escalators)', author: 'Frank Schulte, radio aporee ::: maps',
    licence: 'Public Domain Mark 1.0', licenceUrl: 'https://creativecommons.org/publicdomain/mark/1.0/', page: 'https://archive.org/details/aporee_22761_26418',
    url: ARCHIVE('aporee_22761_26418') + 'UBahnRuttenscheiderSternRolltreppe.mp3', cache: 'archive/UBahnRuttenscheiderSternRolltreppe.mp3',
  },
  'gruber-mensa': {
    title: 'Schwäbisch Gmünd, Deutschland - Mensa HfG Schwäbisch Gmünd', author: 'claudia.gruber (HfG Schwäbisch Gmünd), radio aporee ::: maps',
    licence: 'Public Domain Mark 1.0', licenceUrl: 'https://creativecommons.org/publicdomain/mark/1.0/', page: 'https://archive.org/details/aporee_22990_26703',
    url: ARCHIVE('aporee_22990_26703') + 'mensa04.mp3', cache: 'archive/mensa04.mp3',
  },
  'loeb-dining': {
    title: 'Muhlenberg College, Allentown - Dining hall at 7pm', author: 'Jared Loeb, radio aporee ::: maps',
    licence: 'Public Domain Mark 1.0', licenceUrl: 'https://creativecommons.org/publicdomain/mark/1.0/', page: 'https://archive.org/details/aporee_26352_30441',
    url: ARCHIVE('aporee_26352_30441') + 'Dininghallat7pm.wav', cache: 'archive/Dininghallat7pm.wav',
  },
  'tinyworlds-cutlery': {
    title: 'cutlery sounds', author: 'TinyWorlds', licence: 'CC0 1.0', licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    page: 'https://opengameart.org/content/cutlery-sounds', url: OGA, cache: 'opengameart/cutlery/',
  },
  'rubberduck-sfx': {
    title: '100 CC0 SFX', author: 'rubberduck', licence: 'CC0 1.0', licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    page: 'https://opengameart.org/content/100-cc0-sfx', zip: OGA + '100-CC0-SFX_0.zip', cache: 'opengameart/100-CC0-SFX_0.zip',
  },
};

const R = {};
const add = (id, r) => { R[id] = r; };
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));

// ------------------------------------------------------------------ footsteps (bus steps)
// hard: paving, asphalt, footways (class path: asphalt), setts, built floors; grass: lawn, meadow, pitch, woods;
// gravel: gravel, dirt; soft: the tartan of the sports ground; metal: rails, grates (src/audio/covers.js)
range(9, i => add(`step.hard.${i}`, { src: 'cb-boots', file: `footsteps/boots/${i}.ogg`, target: -25 }));
range(9, i => add(`step.grass.${i}`, { src: 'cb-grass', file: `footsteps/grass/${i}.ogg`, target: -24 }));
range(10, i => add(`step.gravel.${i}`, { src: 'cb-gravel', file: `footsteps/gravel/${i}.ogg`, target: -24 }));
// (carpet 002 and 004 are byte copies of 001 and 003)
range(3, i => add(`step.soft.${i}`, { src: 'kenney-impact', file: `Audio/footstep_carpet_00${[0, 1, 3][i]}.ogg`, target: -30 }));
range(4, i => add(`step.metal.${i}`, { src: 'cb-metal', file: `footsteps/metal/${[1, 3, 5, 7][i]}.ogg`, target: -24 }));
// a landing: under the two feet of the cover, a soft body thud
range(3, i => add(`thud.${i}`, { src: 'kenney-impact', file: `Audio/impactSoft_heavy_00${i}.ogg`, target: -22 }));

// ------------------------------------------------------------------ the bike's recorded parts (bus effects)
add('bike.bell', { src: 'leuphana-bell', target: -18, fadeOut: 0.05 });
add('bike.kickstand', { src: 'kenney-rpg', file: 'Audio/metalLatch.ogg', target: -24 });
add('bike.clank', { src: 'kenney-impact', file: 'Audio/impactMetal_medium_000.ogg', target: -20 });

// ------------------------------------------------------------------ UI (bus ui): quiet
add('ui.open', { src: 'kenney-interface', file: 'Audio/maximize_003.ogg', target: -28 });
add('ui.close', { src: 'kenney-interface', file: 'Audio/minimize_003.ogg', target: -28 });
add('ui.select', { src: 'kenney-interface', file: 'Audio/select_003.ogg', target: -28 });
add('ui.toggle', { src: 'kenney-interface', file: 'Audio/toggle_001.ogg', target: -28 });
add('ui.go', { src: 'kenney-interface', file: 'Audio/confirmation_001.ogg', target: -26 });

// ------------------------------------------------------------------ ambience (bus ambience)
// birds: a daytime bed, and phrases sung from tree crowns
add('amb.birds', { src: 'kresiek-outside', loop: 2.5, target: -23, rate: 32000, kbps: 48, hp: 120 });
[[1.25, 3.4], [6.65, 9.25], [13.65, 16.15], [21.5, 23.6]].forEach(([from, to], i) =>
  add(`bird.blackbird.${i}`, { src: 'mysid-blackbird', from, to, target: -20, rate: 32000, kbps: 48, hp: 300, fadeIn: 0.03, fadeOut: 0.12 }));
add('bird.tit.0', { src: 'mysid-greattit', from: 0.05, to: 2.78, target: -20, rate: 32000, kbps: 48, hp: 300, fadeIn: 0.03, fadeOut: 0.12 });
// distant traffic, low-passed again in the engine by distance
add('amb.traffic', { src: 'ignasd-traffic', from: 10, to: 42.5, loop: 2.5, target: -23, rate: 22050, kbps: 40, hp: 40, lp: 6000 });
// a stream (the recording is quiet, so it is high-passed against rumble before the gain)
add('amb.water', { src: 'thimras-river', from: 120, to: 152.5, loop: 2.5, target: -23, rate: 32000, kbps: 48, hp: 120 });
// Two disjoint sections of the same field take. Cut mic buffeting first, then keep the brighter air for crowns.
// Different loop lengths (37 and 17 seconds) keep the two layers from repeating together on a short walk.
const air = { src: 'thimras-wind', bus: 'wind', stereo: true, rate: 32000, kbps: 96 };
add('amb.breeze', { ...air, from: 55, to: 95, loop: 3, target: -23, hp: 165, lp: 3200 });
add('amb.canopy', { ...air, from: 146, to: 165, loop: 2, target: -25, hp: 630, lp: 4800 });

// the U-Bahn: the Munich platform at Kolumbusplatz. A train's arrival and departure keep their level against the
// platform bed (the same gain for all three, set by the arrival)
add('ubahn.arrive', { src: 'lampen-ubahn', from: 659.5, to: 689.6, target: -23, rate: 22050, kbps: 48, hp: 30, fadeIn: 1.5, fadeOut: 1.2 });
add('ubahn.depart', { src: 'lampen-ubahn', from: 689.4, to: 740, link: 'ubahn.arrive', rate: 22050, kbps: 48, hp: 30, fadeIn: 1.2, fadeOut: 6 });
add('ubahn.platform', { src: 'lampen-ubahn', from: 600, to: 642, loop: 2.5, link: 'ubahn.arrive', rate: 22050, kbps: 40, hp: 30 });
add('ubahn.escalator', { src: 'schulte-escalator', from: 20, to: 42.5, loop: 2.5, target: -26, rate: 22050, kbps: 40, hp: 40 });
// the Mensa: two canteen beds of different lengths, so the pair only repeats after many minutes; cutlery and dishes on top
add('mensa.bed.0', { src: 'gruber-mensa', from: 3, to: 60, loop: 3, target: -23, rate: 22050, kbps: 40, hp: 80 });
add('mensa.bed.1', { src: 'loeb-dining', from: 2, to: 38, loop: 3, target: -27, rate: 22050, kbps: 40, hp: 80 });
['cup_on_table_01', 'drop_cutlery_01', 'fork_on_dish_01', 'pick_cutlery_01'].forEach((f, i) =>
  add(`mensa.cutlery.${i}`, { src: 'tinyworlds-cutlery', file: `${f}.ogg`, target: -26, rate: 32000, kbps: 48 }));
range(4, i => add(`mensa.dish.${i}`, { src: 'rubberduck-sfx', file: `dishes_0${i + 1}.ogg`, target: -26, rate: 32000, kbps: 48 }));

export const RECIPES = R;
