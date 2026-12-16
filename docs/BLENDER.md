# Blender tools

Run from the repository root with the desktop distribution's Python and built-in glTF add-on.
Verified on Linux with Blender 4.3.2 and Node 22 or later. These stages are offline and optional.
Blender API scripts under `tools/blender` are GPL-3.0-or-later. Their geometry and texture output
can be used independently of the scripts. No add-on download or Draco library is needed.

## Prop library

```sh
blender -b --factory-startup --python-exit-code 1 -P tools/blender/props.py
node tools/check/blender.mjs --repeat
```

The first command writes `data/cache/blender/props.glb`. Append `-- --out /some/folder` to
choose a different destination. The second runs headless Blender in a temporary directory.
Set `BLENDER` to the binary path when it is off PATH.

Select a node by `extras.prop` and `extras.lod`. L0 is the near version, L1 the distant version.
Each has its origin on the ground, at the same local anchor in both versions. Lengths are metres,
up is +Y in glTF. Objects overlap by design. Instance one selected variant at each site.
No prop placement, collision, distance switching or automatic download is added to the app.

| Prop | Near triangles | Far triangles |
|---|---:|---:|
| bench | 288 | 72 |
| bike | 1212 | 308 |
| bin | 432 | 88 |
| bollard | 180 | 32 |
| car | 716 | 156 |
| lamp | 280 | 64 |
| sign | 212 | 52 |

Every node has one primitive. A single shared 512 × 512 procedural PNG contains the timber,
paint, glazing and brushed metal swatches. Each corner receives ambient occlusion from 24
cosine-weighted rays against the prop itself. glTF multiplies this `COLOR_0` into the base colour.
The props are generic original designs. They do not claim surveyed dimensions.

## Kit round trip

```sh
blender -b --factory-startup --python-exit-code 1 -P tools/blender/kit_roundtrip.py
```

This writes `data/cache/blender/forecourt.glb` using the actual `forecourt` in
`data/pack/models.bin.gz`. The two UV layers carry the packed kit fields. `TEXCOORD_0`
holds signed local metre coordinates, so multiply by `uvQ` to recover the texture grid.
`TEXCOORD_1` holds the surface ID and spare field as integer-valued floats.
Positions are local to the model's `extras.origin`. Multiply local positions by `posQ`
to recover the signed position grid. Blender stores both layers with v flipped.
All 1,258 triangles are reimported into a fresh Blender scene and compared corner by corner,
including winding, multiplicity and all 14 surface IDs. The Node check also loads the GLB with
Three.js and compares it against the application's pack decoder. It tests numeric preservation
through the conversion. Normals, collision order and shader reconstruction are outside this test.

Both scripts use `glb.export` to remove unused material slots from each mesh before export.
A test includes unused slots before, between and after used ones and verifies the surviving
face assignments. The helper is intended for data-linked materials on these generated meshes.

## Diffuse light in MW, MI and the Mensa

```sh
blender -b --factory-startup --python-exit-code 1 -P tools/blender/court_light.py -- --target halls
node tools/check/courtLight.mjs
```

Rebake from current packed models after changes to the MI or Mensa architecture. Node must be
on PATH to read the same surface IDs and colours as the browser. The command above only updates
`assets/autumn/hall-light.bin.gz`. Use `--target mw` for MW alone or omit the target for both files.
Use `--out` for a separate output directory.

Each site has 52 × 28 horizontal probes and 12 heights. Grid origins and spacings for the
two halls are in the TGP1 pack header. A probe traces 96 directions through the packed geometry.
RGB stores the first diffuse bounce for the authored sun, alpha the fraction of unblocked sky.
Clear atrium and dining room glazing admit the sun. Furniture added at runtime and moving
people are excluded. The ground receiver is flat. Coarse spacing can soften light at thin
partitions. Coverage fades near the perimeter of each grid.

The two new fields add about 65 KiB compressed and 137 KiB of texture memory. All three are
stacked vertically in a single 52 × 1008 RGBA texture. Separated world-z ranges allow the
shader to choose one grid before two bilinear lookups. The app samples these on kit surfaces
and ground in the autumn style. Compare with `?gi=0`. Time and date overrides also disable the
fixed sunlight. These world-space volumes require no new UV layout or collision rebuild.
