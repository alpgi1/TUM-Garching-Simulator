Status: modelled by hand in batch 5c.

# FRM II and the Heinz Maier-Leibnitz Zentrum: reactor building, guide halls, access building, stack

Model: `tools/models/frm2.mjs` (id `frm2`, 3,487 triangles, 1,967 of them solid), exterior only. It replaces the five LoD2
parts below. Belongs with `atom-ei.md` (joined to it by the east link), `reactor-fence.md` and `frm2-gate.md`.

The Forschungs-Neutronenquelle Heinz Maier-Leibnitz (FRM II), Germany's neutron source for research, owned by the Free State of
Bavaria and run by TUM; the Heinz Maier-Leibnitz Zentrum (MLZ) runs the instruments. Built 1996-2003, first criticality in March
2004, routine operation from 2005. A tall windowless reactor building, square below and octagonal above, with a shallow barrel
roof, between two long neutron guide halls; a white stack with red bands at its south-east corner.

Building codes from the operator's site plan ("FRM II, Übersicht über die Gesamtanlage", 2022) and what they are in LoD2 and OSM:

| code | name | LoD2 | OSM | model |
|---|---|---|---|---|
| UJA | reactor building | 5323135 | 503735152 (ref 5218, 7 levels) | `frm2` |
| UYH | neutron guide hall west | 108899873, 108899869 | 503735154 (ref 5220) | `frm2` |
| UBA | access building (guard, vehicle lock, electrical and control, emergency power) | 108899868 | 985566469 (ref 5222) | `frm2` |
| UKA | exhaust stack | none | none | `frm2` |
| UYM | neutron guide hall east, with its stair towers and the low annex west of it | 8486666 | | `frm2` |
| URA | cooling tower | 5323141, 5323142 | 247912589 (ref 5225) | LoD2 |
| UYE, UYG | gate and gate extension | 107614301, 31360854 | 172214457 | `frm2gate`, see `frm2-gate.md` |

The model replaces 5323135 (first: its footprint takes the model's outline), 108899868, 108899869, 108899873 and 8486666.
LoD2 names the first four "FRM II and Heinz Maier-Leibnitz Zentrum"; their outlines are right, their heights miss the barrel
and the parapets, and 108899868 has function 31001_1000 (residential), which is wrong. The stack is missing from LoD2.

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022 (Bayerische Vermessungsverwaltung) | outlines, roof heights, barrel, chamfers, lean-to roofs, stack, roof plant | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | roofs (green roofs, skylights, membranes), ground | CC BY 4.0 |
| LoD2 buildings (same) | the five parts | CC BY 4.0 |
| OpenStreetMap | refs, levels, start date 2004-03-02 | ODbL |
| indico.frm2.tum.de: "FRM II, Übersicht über die Gesamtanlage" (2022, PDF) | building codes | short facts only |
| Commons: "Forschungs-Neutronenquelle Heinz Maier-Leibnitz.jpg" (2009, from the north, outside the fence) | north facade, panel courses, windows, bands, chamfers, ladder, stack, access building | CC BY 3.0 de |
| Commons: "Forschungsreaktor Garching 20.jpeg" (2015-10-09, from the west) | west gable: lunette, fascia, brackets, panels, middle band | CC0 |
| Commons: "Forschungszentrum Garching - Blick zum Atom-Ei und FRM II (4040118329).jpg" (about 2009, from the hall of the mechanical engineering building, west) | west gable, barrel, stack bands, UYM | reference only; licence page not checked |
| Commons: "Atomei.JPG" (2010) | UYM's west side and stair tower over the egg's ring | CC BY 3.0 de |

Photos are reference only; none is in the repository. Google imagery was not used. Panoramax has no photos here.

**Same-angle checks** (batch 5c). In `tools/check/views.mjs` terms (`go` is `[x, y, z]`, fov vertical); `near` is the
camera's near plane, set past buildings that went up after the photo was taken. Poses solved from points on the reactor (the
lunette's foot and the fascia on the middle band, chamfer corners at the parapet, the stack's top), the egg's apex and
silhouette (`atom-ei.md`) and, for the view from MW, the two Buren frames in the forecourt (`forecourt.mjs`):

| Photo | Pose | rms | Read |
|---|---|---|---|
| Heinz Maier-Leibnitz 2009 (north, outside the fence) | go [542.57, 7.2, -407.58], yaw 155.58, pitch 6.42, fov 27.04 | 7 px on 1920, height fixed at 7.2 | north facade, panel courses and joints, windows, bands, chamfers, lean-to glass, ladder, stack, access building |
| Blick zum Atom-Ei (west, from MW's hall) | go [170.58, 19.19, -270.15], yaw 83.28, pitch 0.6, fov 26.31, near 256 | 13 px on 1920 | west gable, lunette, barrel, stack bands, UYM |
| Garching 20 (west) | go [298.77, 8.25, -284.65], yaw 81.11, pitch 4.07, fov 12.34, near 127 | 23 px on 1920 | lunette, fascia, brackets, gable panels and joints |
| DOP20 2025 (above) | go [550, 404, -289.1], yaw 0, pitch -88.8, fov 15.5 (the free camera stops at -88.8) | | layout, roofs, skylights, green roofs |

With a long lens the distance and the focal length trade off: the 2009 north photo fits a camera from 7 to 9 m up equally well,
and 7.2 (a person on the bank outside the fence) was kept; the view from MW was first solved 100 m too far west until the Buren
frames fixed it. Garching 20 was first solved from the south (see `atom-ei.md`); the gable at its right edge puts it in the west.

## Measurements

World metres, y above 470 m; ground 4.1-4.4. The model works in the reactor's own frame: **u** along its north wall (bearing
97.73 degrees, about east), **v** across it (about south), from its north-west corner **(549.8, -317.9)**. The plan is turned
7.73 degrees, like the guide hall; the Atom-Ei's axis lies at u -92.1, v 21.17, on the barrel's axis.

### Reactor building (UJA)

- Base: a square of **42.4 m** (u 0-42.4, v 0-42.4). Its corners are cut by chamfers (north-west from v 7.0 to u 6.8,
  north-east from u 35.6 to v 7.0, south-east from v 36.5 to u 35.5, south-west from u 6.9 to v 36.5), so the upper part is
  an octagon; in each corner a glazed lean-to roof falls from 15.6 at the chamfer, 0.82 m per metre, to about 11.7 at the
  corner (laser).
- Flat roofs at **31.95** along the north (v 0-7) and the south (v 36.5-42.4), parapet 32.25.
- The barrel: axis along u, radius **31.95**, crest **36.39** at v 21.17, from v 7.0 (a 1.1 m step over the north roof) to
  v 36.5 (0.5 m over the south roof); the laser finds 31.96 at v 37, so it does not run on to the south edge. It overhangs the
  gables by 0.6 m: a light fascia 0.43 m deep under a dark edge, brackets under it about every 2.6 m. Standing seams down the
  slope, about 0.6 m apart.
- Gables (u 0 and 42.4): the barrel shows as a **blue lunette** from the flat roof's height (31.95) to 0.55 m under the
  barrel; under it light panels about 2.65 by 1.1 m (Garching 20, the view from MW). Lunette colour: sunlit rgb 101, 136, 172
  (Garching 20), overcast 73, 108, 122 (view from MW).
- North and south faces: light silver-grey metal panels **2.375 m wide, 0.85 m high** (four between two bands; 2009 photo),
  slightly lighter and bluer in the shade than the guide hall. Navy bands 0.3 m wide: at u 11.7, 21.2 and 30.7 on the north
  and south, at v 10.6, 21.2 and 31.8 on the gables, from the lean-to roofs or the access building up to the parapet.
- Windows (2009 photo, north face, measured at its pose): five small dark ones between 22.9 and 29.0, e.g. u 28.45-30.45 at
  27.4-29.0 and u 10.25-11.45 at 27.4-28.1.
- A caged ladder on the north-east chamfer from a small platform at 18.4 to the roof (2009 photo).
- East side: a low box (u 42.4-44.7, v 22.9-29.0, top 7.2); in the south-east corner a small stair tower, top 19.7.

### Stack (UKA)

- Round, at u 45.3, v 33.15, diameter **2.4 m** (cap 2.65 m), top **54.4**, antennas to about 55.5 (laser).
- From the top (view from MW, 2009 photo): the cap about 0.55 m, red 1.5 m, white 1.65 m, red 1.5 m, then white to the
  ground. Two platforms with railings at 28.0 and 30.6 on the reactor's east side.

### Access building (UBA)

- North of the reactor (u -15.3 to 40.6, v -18.7 to 0), a diagonal north-west face. Roof 11.05, parapet 11.6; two plant boxes
  (tops 13.45 and 14.1) and smaller units on the roof.
- Grey-blue panels (2009 photo); on the diagonal a blue window band from 7.0 to 9.6 under a white top band; on the north two
  louvres, two windows and a dark door. The 2009 photo shows a glazed white-framed part at the far right that the 2022 laser
  does not find (probably replaced).

### Neutron guide hall west (UYH)

- From the Atom-Ei's east link to the reactor. Its west wall is concave: an arc of radius **27.9** about the egg's axis (the
  link from the Atom-Ei's ring meets it), in two halves north and south of the barrel's axis.
- Central hall: walls to 15.6, roof falling gently from a ridge of 15.1 on the axis to 14.7 at the walls, parapet 15.6.
  Dark window bands at 8.9-10.9 on the arc.
- Wings: north and south, green roofs at 11.25 and 11.22, parapet; window bands at 6.6-8.6; the south wing reaches on to u 7.6.
  Skylight boxes on the wings and a vent at u -42.4, v 5.66, top 18.5.

### Neutron guide hall east (UYM)

- u 49.6-70.3, v -35 to 56.9: a long hall, green roof at 18.8, parapet. Lower walls grey-blue to 14.8 (windows on the north
  at 6.6-8.2 and 10.4-12.0), white above to 19.05 with a window band at 15.6-17.6 on the north and west.
- On its west side a walkway at 15.05 with a railing (posts at 16.1; Atomei.JPG), and two white stair towers to 24.25: the
  north one with a dark curtain wall on its west face.
- A low annex west of it towards the access building and the reactor (roof 10.15, parapet 10.45).

## The model

- **Reactor**: walls on the square with the lean-to roofs (`frm2SlopeGlass`) in the corners, the octagon's chamfers above
  them, panels with their joints on the bands (`frm2Panel`, `frm2Gable`), the navy bands as strips laid on the walls
  (`frm2Band`), the north windows as openings; the flat roofs with parapets; the barrel in 40 strips (`frm2Roof`, smooth
  normals), its lunettes (`frm2Lunette`), fascia (`frm2Fascia`), dark edge and soffit; brackets, ladder and cage thin.
- **Stack**: tubes of 20 sides in white and `frm2Red`, the cap, antennas and the two platforms (thin).
- **Access building**: walls of `frm2Access` with the window band, louvres and door as openings, roof with parapet, plant boxes.
- **Guide hall west**: the concave arc wall (`frm2Hall`, round), the central hall's roof in two falling halves
  (`frm2Membrane`), the wings with `sedum`, parapets, skylight boxes and the vent (thin).
- **Guide hall east**: lower walls `frm2Access`, upper walls and stair towers `frm2White`, `sedum` roof, the walkway with its
  railing (thin), the annex.
- **Footprint**: five rings (reactor with the east box, stack, access building, guide hall west, guide hall east with its
  towers and the annex).
- New surfaces (`src/look/kitmaterials.js`): `frm2Panel`, `frm2Gable`, `frm2Band`, `frm2Lunette`, `frm2Fascia`, `frm2Roof`,
  `frm2SlopeGlass`, `frm2Red`, `frm2Access`, `frm2Hall`, `frm2White`, `frm2Membrane`.
- Walk checks: `check:walk --model frm2 --runs 300` and `check:walk random --runs 200 --seed 2`, no problems; `check:map`: no
  problems, the place `frm2` keeps its zone.

## Left out or unsure

- UYM's east and south faces, the guide hall west's faces, the south face and the east gable of the reactor: no photo. They
  follow the faces that are photographed.
- The inner double fence round FRM II with its zig-zag top (2009 photo): not modelled (inside the site, out of reach).
- The cooling tower (URA) stays LoD2.
- Roof plant reduced to a few boxes; no instruments, lights or signs.
- The access building's glazed part in the 2009 photo (gone in the 2022 laser) is not modelled.
- The north photo's camera height (see above).
