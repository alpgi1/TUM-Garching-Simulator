# Batch 6: the slide record

Ride one of the two Parabelrutschen in the MI building's Magistrale on a mat, timed, with a personal best and a local
top list. The hall's inside that the ride needs is in `docs/buildings/mi.md`, "The Magistrale inside".

## How it plays

1. Walk into the hall (north porch, west porch or the east gable's middle door).
2. At the table by the run-outs: **E** takes a mat (E again puts it back). Without a mat, E on a platform says to take
   one first.
3. Climb either long stair over the bridges to the third upper floor; the platforms are beside the top bridges.
4. On a platform with the mat: **E** gets in. Sitting at the top: **W** or **Space** pushes off (**Shift** with it: a
   harder push), **E** climbs out again.
5. On the way: **W** lies back (less friction, less air: faster), **S** brakes with hands and heels, **A**/**D** lean,
   **V** changes the view, the mouse looks around.
6. The clock starts at the push and stops where the trough ends; the mat slides on over the floor and the rider stands
   up. The record card shows the time, the personal best and the top five on that slide.

**Why E**: it is the game's one "use" key. The slides take it only by the table and on the platforms, and the table
gives it to the bike when the bike stands nearer. The bike never reaches those spots: the hall is a building on the
ground raster, where the bike is not called and not placed, and the stairs' risers (18 cm and more) are higher than it
can roll up (0.17 m), so it cannot get upstairs. V for the view is free elsewhere.

## The physics (`src/player/slide.js`, `SlideRide`)

The mat follows the tube's lowest line (`slidePath`: tangent, "up" across the tube, curvature). Per step: gravity
along the line; the wall's push N per kg is what holds the rider on the curve (gravity across the line plus v^2 times
the curvature); friction mu N; air drag k v^2. The rider swings up the wall towards where that push points (a damped
spring; clamped in the trough). The crossing of the trough's end is interpolated, so the time does not depend on the
frame rate (30 / 144 steps a second: 4.888 / 4.855 s).

| | value |
|---|---|
| mat on steel mu | 0.30 (lying back 0.27, braking 0.75) |
| air drag k | 0.004 per m (lying back 0.0025) |
| push off | 1.0 m/s (Shift 1.4) |
| floor after the trough mu | 0.45 |

Results (`npm run check:slide`, both slides the same):

| held all the way | time | speed at the end | top speed | most push of the wall | slides out |
|---|---|---|---|---|---|
| nothing | 4.86 s | 5.1 m/s | 10.1 m/s | 1.66 g | 2.9 m |
| W (lying back) | 4.50 s | 6.7 m/s | 10.6 m/s | 1.78 g | 4.9 m |
| S (braking) | 42 s (creeps) | 0.35 m/s | 5.0 m/s | 1.0 g | 0 |

About five seconds is what a ride down 11 m of tube takes; the friction was set to give that. A good run is decided by
lying back and by the push.

## The camera: two treatments

- **Behind, the tube opened round the rider (default)**: 3.4 m back along the line and 1.15 m up, looking past the
  rider down the tube. The tube's material drops what lies between the camera and the rider, in a cone that widens to
  0.62 m at the rider, with a bright edge where the steel is cut (`src/world/slides.js`, `cut`); the tube's floor
  under and behind the rider stays. Once the camera is past the mouth, nothing is cut. On the floor the camera stays at
  the trough's end and turns to watch the slide-out.
- **Inside the tube (V, or `?slidecam=inside`)**: just behind the head, looking 4 m down the line and rolling with the
  rider; the inside is lit by the openings (a glow that fades a few metres in) and the ring seams run past every
  1.25 m.

Chosen as default: **behind**. It shows the rider and the slide's shape (the drop, the curl, the hall around), which
is what makes this campus's slide recognisable, and it is gentle on the eyes. Inside is faster and more intense but
shows only grey steel for most of the ride; it stays one key away. Both widen the field of view with speed (64 to 80,
74 to 96 degrees) and shake a few millimetres over the seams above 3 m/s.

## Records (`src/ui/slide.js`)

`localStorage` key `tum-garching-sim.slides.v1`: per slide the ten best runs { t, at }. Nothing leaves the browser.
Broken or missing storage is ignored (the runs are then kept for the visit). The card stays 9 s of game time.

## Sound (`src/audio/slide.js`, made in code like the bike's)

The mat's hiss (filtered noise rising with speed, beating over the seams), air in the ears, a low roar while inside the
tube, a squeak at the push, a thump and rattle where the rider lands on the floor. Not listened to on real speakers
yet (`?sounds` has no slide entries).

## Switches

- `?slide=0`: no riding (the tubes and the hall stay).
- `?hall=0`: the hall's inside, the tubes and the mats left out (drawn and solid), as before batch 6.
- `?slidecam=inside`: start with the view inside.
- Debug (`?debug`): `sim.hall(u, v, { level, yaw, pitch })`, `sim.mat(on)`, `sim.slide(i, { at, view, controls })`,
  `sim.slideView(mode)`, `sim.slideState()`, `sim.records(clear)`.

## Cost

- The hall's inside: one model, 18.7k triangles, 2 draw calls (kit surfaces; the railing bars a second, transparent
  mesh) plus its glass mesh; no textures beyond the kit's.
- The slides: tubes and troughs 1 mesh (22.3k triangles), the troughs' edges 1 (2k), the stack of mats 1 (instanced),
  the held and ridden mat 2 (hidden when not in use): 3-5 draw calls. The tube's shader adds a few dozen ALU for the
  cut and the seams; no new passes. While sliding the shadow cascades fit 96 m (as on the bike).
- The models pack grows from 3.68 to 3.88 MB.

## Checks (`npm run check:slide`)

ride (times, speeds, g, frame-rate independence, standing up after the slide-out), routes (all three entrances to both
platforms and back), edges (379 runs and jumps at every gallery, bridge, stair and platform railing), random (runs in
the hall on all four levels), bike (cannot climb the stairs, no free spot upstairs), records, sounds.

## Open

- The real start (platform, bar, how one sits in) and the mats' place: owner photos.
- A local top list only; a shared one would need a server.
- Dressing the hall (lamps, furniture, shops, posters, notice boards) is for a later batch; every railing is one call
  of `railing` and every office front one wall, so they can be replaced.
