# Exzellenzzentrum (TUM Center of Excellence)

Model: `tools/models/exzellenzzentrum.mjs`, in place of LoD2 `DEBY_LOD2_8486675` (the only LoD2 part). Batch 5b.

A free-standing block on the forecourt of mechanical engineering, by hk architekten with colour by the artist Erich
Wiesner. The ground floor is a glass hall set back under the upper floors, its closed parts clad in white corrugated
aluminium. The three office storeys above have a timber frame facade with white-framed panes on a 3.40 m axis grid. All
round them run balconies whose parapets are sheet panels in red, yellow, white and black, in patches that change from
storey to storey and face to face. Thin red posts stand between the parapets. A black fascia sits under a flat roof that
overhangs the balconies. The concrete core in the north-west corner is clad in red-painted timber slats. The main
entrance (Boltzmannstraße 17) is on the east side.

## Sources

| Source | Used for | Licence |
|---|---|---|
| hk architekten project page (text, plans, photos by Henning Köpke) | axis grid, construction, core, colours; poses p36 (east, frontal) and p34 (south-east) | reference only, nothing copied |
| Commons: "Garching bei München, Exzellenzzentrum der TUM, 3.jpeg" (c1, 2015, from the north-east) | north and east faces, core, panel colours | CC0 |
| Commons: "Garching bei München, Exzellenzzentrum der TUM, 2.jpeg", "EXZ Exzellenzzentrum Garching.jpg" (2011), "TUM Forschungszentrum Garching SpiriTUM und Maschinenbaufakultät.jpg" | colours, north side | see the file pages |
| Laser points 2022 (Bayerische Vermessungsverwaltung) | outline, storey and roof heights, plant on the roof | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | outline, roof, ground around | CC BY 4.0 |

## Measurements

The building's own frame: centre (211.4, -364.35), the short sides turned 8.3 degrees from east. s runs east, t runs north. Heights
are world y (metres above 470 m).

| Part | Measure |
|---|---|
| Ground | 5.1 all round (forecourt paving east and south, lawn west and north) |
| Glass hall (ground floor) | s ±7.25, t ±12.35; 5.1 to the concrete soffit at 8.85; glass up to 8.75 |
| Upper facade | the same outline, 8.85 to 20.15; floors 9.3, 12.7, 16.1; pane heads 12.15, 15.55, 19.05 |
| Balcony edge | s ±8.13, t ±13.2; parapet bands 8.85-10.25, 12.25-13.65, 15.65-17.05 |
| Roof | eave 19.25, black fascia to 19.75, gravel roof 19.95, parapet 20.15; overhang to the balcony edge plus 0.1 |
| Core (red slats) | s -7.6 to -1.6, t 1.9 to 12.65; stands about 0.3 m out of the facade |
| On the roof | plant box s -4 to -0.75, t 4.3 to 8, to 21.0; a stack and a hood to 21.4 (laser) |

Ground floor openings along the outline, counted from the north-west corner: tall glass at 10.7-20.45, 33.45-53.7 and
58.45-60.2 m; doors at 22.25-25.25 (main entrance, east), 60.2-61.6 and 67.65-70.8 m.

Upper storeys: on the north and east faces the narrow pane (0.78 m) comes first in path order, on the south and west faces
last. In practice it sits at the west end of the long faces and at the north end of the short ones (photos).

Parapet colours (band 1 is the lowest):

| | north | east | south | west |
|---|---|---|---|---|
| band 1 | yellow | yellow, red from t -1.7 | red | red |
| band 2 | red | red, yellow from t -5.1 | yellow | yellow |
| band 3 | white, black from s 3.4 | white, black from t -1.7 | black, white from s 0 | white |

Coloured facade panels between the panes (face, axis position, storey, colour) are listed in `PANELS` in the model.

## Comparison poses

All renders use `node tools/check/views.mjs ... --port <port>` with the free camera. p36, p34 and c1 were solved with a
shift-lens model (pitch 0, vertical shift); the render is made taller and cropped.

| Photo | Camera | Render |
|---|---|---|
| p36 (hk, east, frontal) | go [271.84, 6.13, -356.73], yaw 278.31, pitch 0, fov 42.0 | 1000x1000, rows from 2 |
| p34 (hk, south-east) | go [237.73, 7.86, -333.81], yaw 318.2, pitch 0, fov 56.47 | 1000x1060, rows from 19 |
| c1 (Commons, north-east) | go [243.25, 7.31, -394.75], yaw 228.15, pitch 0, fov 48.76 | 1000x1180, rows from 1 |
| DOP20 crop x 190-235, z -395 to -340 | go [212.5, -367.5], h 150, yaw 0, pitch -89.9, fov 20.77 | 1000x1000 |

The free camera's pitch stops at -88.8 degrees, so a "straight down" view looks about 2% of its height to the north.

## Left out or unsure

- The west face has no photo; its panels and colours follow the pattern of the other faces.
- The pale green columns behind the ground floor glass, the white blinds and all furniture are left out.
- The glass is darker and more even than in the photos, which show reflections.
- The core's projection (0.3 m) is from the laser outline; in c1 it looks deeper.
- The temporary lecture hall that the 2025 aerial photo shows on the forecourt is not modelled (forecourt).
