# October planting and lawn crossings

The geometry uses local metres defined in `tools/config.mjs`. No photos are shipped.
The [planting rules](../../tools/sites/planting.json) keep the source ID for every plot.
Nodes describe individual shrubs. Ways describe beds, scrub and tree wells.
Data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0,
read on 2026-12-16. The 233 hedge segments follow the existing props pack.

## Evidence

- [NavigaTUM 5701](https://nav.tum.de/api/locations/5701) has a [leafless view](https://nav.tum.de/cdn/lg/5701_0.webp)
  by David Bonello (CC0) of the curved uprights and wires above the MIBE eastern annex.
  The [June 2022 Commons view](https://commons.wikimedia.org/wiki/File:Garching_Boltzmannstrasse_11_MIBE.jpg)
  shows the same screen in leaf. Its elevation agrees with the [MSB laser notes](msb.md).
  The in-game trellis sits on the existing roof around x 161.45, z −88.52. Its diameter,
  hardware, foliage density and autumn colours are estimates. The photos establish a climber
  but do not identify ivy as a species. No other facade acquired vines by inference.
- [Five beds near MI](https://www.openstreetmap.org/way/1286931423) and
  [two in the north](https://www.openstreetmap.org/way/1363638168) receive clusters in
  three October palettes. [Four circular planters](https://www.openstreetmap.org/way/1592993986)
  in the west surround mapped tree positions. Their size follows the polygons.
  The two rim finishes, four shrub forms and palette choices for clipped hedges are illustrative.
  The map records the footprint or location, rarely a species.
- DOP20, Bayerische Vermessungsverwaltung, 2025, tiles 32697_5349 and 32698_5348/5349,
  CC BY 4.0, was used to compare path alignments. Two faint grass tracks correspond to OSM
  [1359643410](https://www.openstreetmap.org/way/1359643410) and
  [983606057](https://www.openstreetmap.org/way/983606057), each marked informal.
  These replace the old guessed diagonal near MI. The more distinct dirt cuts
  [1361460774](https://www.openstreetmap.org/way/1361460774) and
  [1362903101](https://www.openstreetmap.org/way/1362903101) already have gravel in the ground pack.
  A [Panoramax search](https://api.panoramax.xyz/api/search?bbox=11.6662,48.2680,11.6679,48.2697&limit=100)
  returned no ground photos around the two grass tracks. Footfall and use by students specifically
  remain unverified. Width and strength of wear are estimates.

## Bake and checks

Run these commands after the campus ground, props, models and paths have been baked.

```sh
node tools/bake-detail.mjs --wear-only
node tools/bake/planting.mjs
node tools/check/planting.mjs
```

The first command keeps every existing decal and leaf sample in place without the original
OSM roads cache. The second runs a seeded minimum-distance sampler in each mapped polygon.
Each polygon has an independent random stream. Buildings, water, trunks, existing obstacles
and pedestrian and cycle route buffers reject candidates. The four tree wells may enclose
trunks. They add solid collisions. Players can pass through the shrubs.
The checked bake contains 50 standalone shrubs, 714 scrub clusters, 309 flower clusters and
four wells. The closest new planting footprint is 1.475 m from a route centreline.

The runtime batches instances in 88 m cells, culled beyond 120 m from the nearest cell edge.
The check measures spacing from all other plants and all route segments, verifies the support
under the trellis, tests solid planters and culling, and walks the player across both worn tracks
in both directions. Re-running the bake to a temporary output file should give identical bytes.

```sh
node tools/bake/planting.mjs /tmp/planting-check.json
cmp assets/autumn/planting.json /tmp/planting-check.json
```
