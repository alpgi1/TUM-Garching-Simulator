# Looking out from the public interiors

Batch 39 targets two reproducible causes of missing walls. The follow camera could move the view through a building
even when the character was standing clear. A small number of opaque panels also had only an outward face.

## Camera

A 62° view at 16∶9 with a 20 cm near clip plane reaches 21.4 cm to either side. With the default 22 cm shoulder
offset the right edge can therefore extend to x = 43.4 cm beside a wall just 31 cm from the body. The camera centre
is still on the safe side. At the autumn setting the shoulder alone reaches 68 cm. The original centre ray starts
at that shoulder, so the entire ray can already be beyond the wall.

`src/player/cameraShell.js` handles both stages of the follow camera.

1. Limit the shift from the current body target to the smoothed shoulder. Project the near rectangle onto the wall
   normal so a view parallel to a wall can keep its full follow distance.
2. Keep the existing terrain, platform, solid-prop and building clearance check.
3. After sway, zoom, field of view and crash roll, check the centre and four near corners against the building BVHs.
   Move the shoulder back toward the body first. Shorten the arm for a head-on obstruction. A grazing hit can slide
   the camera sideways. Repeat for a corner where the first correction exposes a second wall.
4. Opposite wall normals can leave too little room for an ultrawide near rectangle at a steep pitch. In that case
   bring the clip plane closer while preserving field of view. Restore the original depth range when the view clears.

The free survey camera retains its unrestricted motion. This test samples the view at five points. A thin object that
fits between all five rays can still be missed. Decorative geometry outside the collision world cannot push the camera.

## Opaque return faces

`src/world/interiorShell.js` selects existing opaque triangles on the walk-through models in autumn. The additional index
buffers refer to the same position, normal and surface attributes as the original mesh. A back-facing material uses
the original surface colour and baked occlusion, with a matte finish. A depth bias gives authored inner faces priority.
These returns receive light and shadows. They have no extra shadow cast or collision mesh.

The shared material deliberately skips glazing, clear panes, railings, hidden collision parts, ground finishes and
lights. Tiny trim triangles below 0.035 m² are omitted. Holes in the source geometry stay open. In particular, the
glass hall roof in MI already has a separate clear underside. The dynamic MW window swap and the main kit shader
continue to control the exterior. Only the original model and its child lining are visible together at close range.

The current pack adds 46,705 triangles across nine model parts, using 280,230 bytes of new runtime indices. No new
geometry or texture files are downloaded. Each nearby model part adds at most one draw. Beyond the model's enclosing
sphere and a 14 m allowance the lining drops out of view.

## Checks

Run `node tools/check/interiorShells.mjs` from the repository root. Its ten viewpoints include both ends and the centre
of MI, the Bistro, MW Faculty Street and the Mensa. Each uses 120 azimuths and ten slopes. The test compares the
front-facing surface with the nearest intersection from either side. Differences greater than 15 cm are inspected.

| Sample | Result on the current pack |
| --- | --- |
| 12,000 rays | 25 missing opaque returns detected, all 25 now covered |
| 1,186 deliberate glass contacts | All remain uncovered by the lining |
| 766 rays with no original hit within 100 m | All remain open |
| Original collision triangles | Index arrays unchanged |
| Near plane | Both shoulder widths, three aspect ratios, eight yaw angles, an open door and a lagging pivot pass |
| Narrow corridor | 720 poses pass including near-plane recovery |
| Shaders | Both GLSL and WGSL sources generated in Node |

These samples cover the baked building geometry. They do not establish completeness for every room or for
separately drawn props. Additional regression checks are `node tools/check/platform.mjs`, `node tools/check/interior.mjs`,
`node tools/check/wallDissolve.mjs` and `node tools/check/exteriors.mjs`. For visual review, orbit the camera alongside
the inside wall at both ends of a hall, then back through a doorway and face the glazing.
