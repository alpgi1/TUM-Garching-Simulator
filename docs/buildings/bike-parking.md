# Bicycle parking

## What the simulator counts

One occupied stand means one parked bicycle attached to a regular stand
model. `tools/bake/props.mjs` generates these rows from OpenStreetMap
bicycle-parking features, using a nominal 0.9 m pitch. A mapped point
can represent several stands. The simulation reserves one side per stand
and leaves space for stair access, nearby objects and changes in slope.

The figures below measure the **simulated teaching-day layout** in the
full browser scene at 11:00 on 15 October 2026 on the low graphics setting.
Regular stands include private bicycles. MyRadl station availability
cannot supply an occupancy rate for these rows. The
[MyRadl dossier](../plans/4b-myradl.md) documents the separate rental network
and the photographic references for the Classic frame. Custom courtyard
racks, rental station displays and moving bicycles are outside this count.

| Area | Modelled stands | Parked bicycles | Occupied |
| --- | ---: | ---: | ---: |
| MW forecourt | 84 | 43 | 51.2% |
| MI east approach | 32 | 16 | 50.0% |
| All regular campus stands | 1,019 | 437 | 42.9% |

The local samples use a 105 m radius around MW (211, −270) and MI
(`NF.w(83, -38)`). They are part of the campus total. The seeded layout
aims for 51% around those entrances. A stand blocked by another object
stays empty. Occupancy can vary with the collision geometry.

## Reproducing the count

Run `node tools/check/bikeParking.mjs` at the repository root. This test
loads the campus collision model, MI square, station and Galileo furniture,
and represents tree trunks by boxes of half-width 0.19 m. It samples 121
camera positions. It matches the rendered bicycle matrices to the stand
coordinates and orientations from the prop pack, checks for duplicate
instances, then compares unique occupied stands with the scene counters.
The 0.19 m trunk test finds the same MW and MI counts and places
439 bikes across campus (43.1%). The actor-only test omits the tree
boxes and extra furniture and places 443 bicycles (43.5%).

To read the counts for a loaded detailed scene, inspect
`sim.app.scene.userData.simulatedBikeParking`. They include bicycles
outside the camera view. With `?parking=0` the regular bicycle batches
and counters are absent.

Nearby batches include two finishes each for a diamond frame, a low-step
bike with a pannier and a rental step-through. Each rental uses the
Classic's lightweight mesh with two side labels sharing the rideable
bike's material design. `?marks=0` hides the lettering. Beyond 32 m the
six finishes use one simplified silhouette, culled at 78 m.
