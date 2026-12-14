Status: researched in batch 5b for a later wave; not modelled yet.

# Ingeborg Ortner Children's House (Kinderhaus)

LoD2 `DEBY_LOD2_8486676` (the building) and `DEBY_LOD2_41731357`, `41731359`, `41731361`, `41731363` (the roof overhangs
along the verandas, flagged as canopies). Lichtenbergstraße 9, NavigaTUM 5531. Place `kinderhaus`.

A one-storey timber building in two offset wings joined by a foyer, under a thin flat green roof that overhangs on
slender dark steel posts as verandas. Walls of untreated vertical boards and floor-to-ceiling glass; board-marked concrete
walls, a concrete tower and a screen of concrete fins at the edges. Hermann Kaufmann ZT GmbH with aichner kazzer
architekten (Munich) for TUM; completed 2010 (opened September 2010), run by the Studierendenwerk. Glulam walls, beamed
ceilings (40/240 mm at 250 mm), cross-laminated timber in foyer and corridors, round skylight domes that open
automatically; 600 m² usable, 850 m² gross; Holzbaupreis Bayern 2010 and Vorarlberg 2011 (architect's project page).

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022 (Bayerische Vermessungsverwaltung) | outline, roof and overhang heights, skylights | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | green roof, skylights, overhangs, forecourt, garden | CC BY 4.0 |
| LoD2 2023 (same) | footprint of building and overhangs | CC BY 4.0 |
| Architect's project page, hkarchitekten.at "Kinderhaus Garching" (text, plans, photos) | facts, plan, section, facades | facts only; plans and photos reference only |
| NavigaTUM images `5531_0`, `5531_1` (photos Astrid Eckert) | facades | TUM press photos, reference only |
| OpenStreetMap (way 179269044; entrance; forecourt wall 1359636129; garden fences) | entrance, forecourt | ODbL |

No Panoramax coverage. Photos and plans are reference only; none is in the repository.

**Photos to fetch later** (Commons): "Garching Lichtenbergstrasse 9 kindergarten.jpg" (CC BY-SA 4.0, 2022), the only
openly licensed view; "Garching Lichtenbergstrasse 6.jpg" (CC BY-SA 4.0) may show it at the edge.

## Measurements

World metres: x east, z south, y above 470 m. Local frame: origin (-155.5, -448.2), u along bearing 98.1 degrees (east),
v at right angles (south).

**Outline** (LoD2 building with its overhangs; laser agrees within 0.3 m), local (u, v) and world (x, z):

| Point | local | world |
|---|---|---|
| west wing, south-west | (3.6, 53.7) | (-159.5, -394.5) |
| west wing, west face north end | (5.0, 22.1), overhang to (3.9, 15.9) | (-153.7, -425.6), (-153.9, -431.9) |
| north edge of the west wing and foyer | (3.9, 15.9) to (19.2, 15.85) | (-153.9, -431.9) to (-138.7, -429.8) |
| east wing, west face | (19.2, 15.85) to (19.2, -1.9) | (-138.7, -429.8) to (-136.2, -447.4) |
| east wing, north edge | (19.2, -1.9) to (32.2, -2.6) | (-136.2, -447.4) to (-123.3, -446.2) |
| east wing, east face | (30.0, -1.9) to (30.0, 29.2), overhang to u 32.1 | (-125.4, -445.8) to (-129.9, -415.1) |
| south edge of the east wing | (32.1, 29.8) to (21.2, 29.8), step to (21.9, 28.0), (16.1, 27.9) | (-127.9, -414.2) to (-138.7, -415.7), (-137.8, -417.4), (-143.5, -418.3) |
| west wing, east face | (16.1, 27.9) to (16.0, 53.2), overhang to u 18 | (-143.5, -418.3) to (-147.2, -393.3) |

So: the west wing runs from v 16 to 53.7 between u 5 and 16; the east wing from v -2 to 29.8 between u 19-21 and 30;
where they overlap (v 16 to 28) the building spans u 5 to 30 (foyer and hall). Overhangs (the four canopy parts): along the
west face of the west wing (u 3.6-5, v 22-53.7), along its east face (u 16-18, v 28-53.7), along the north edge of the west
part and the west face of the east wing (`41731361`), along the east face of the east wing (u 30-32.1).

**Heights.** Ground 5.0-5.2 around the building (garden and forecourt). Green roof 8.8-8.85; the overhang edges 8.3-8.5
(the roof slab without the soil build-up), so the fascia is a thin line about 3.3-3.5 m above the ground. Round skylight
domes at 9.1-9.3: one row of about eight down the middle of each wing (west wing near u 9.5-10.5, v 30-52; east wing near
u 23.5-24.5, v -1 to 25). A vent box on the roof near the foyer (photo).

**Facades** (photo reading). Untreated vertical spruce or fir boards in storey-high panels alternating with
floor-to-ceiling glass in slim dark frames; full-height wooden doors. Verandas: paved terraces under the overhang with
slender dark steel posts about 3 m apart, light timber soffit, fabric awnings that drop vertically between the posts. On
the north forecourt a screen of square board-marked concrete fins (about 0.25 m, gaps about 0.25 m) in front of the
glazing, a concrete tower-like block at a wing end, and low board-marked concrete walls closing the garden; the lettering
"INGEBORG ORTNER-KINDERHAUS" sits on a concrete wall (photo reading, position not measured). A colourful wall of large toy
bricks lines the forecourt (photo reading).

**Entrance and grounds.** Entrance (OSM) at (-143.2, -432.0) on the north edge near the foyer, from a forecourt of light
concrete slabs and gravel with concrete benches and pines, bounded by a wall (OSM 1359636129: (-153.2, -437.9),
(-151.5, -450.5), (-141.4, -449.0)). The garden with play areas lies south and east, fenced (OSM 1067299285, 1067299286).
OSM says `building:levels=2`; the building has one storey (the architect's section and the laser agree).

## Modelling plan

`tools/models/kinderhaus.mjs`, replacing all five LoD2 parts.

- Walls: `wall` around both wings, 5.1-8.3, with `openings` for the glass panels (a list from the plan: the architect's
  ground plan shows where glass and timber alternate). A new surface **timberBoards**: vertical boards about 12 cm, light
  silver-brown (the 2022 Commons photo will show the weathered colour); shared with the Manchot larch (horizontal) if the
  texture can be turned.
- Roof: one thin `slab` over both wings and the overhangs (edge 8.3-8.5), `sedum` on top inside the parapet line, about
  16 skylight domes (`glassWhite`, low half-spheres).
- Verandas: dark steel `column`s about every 3 m, soffit in timber, awnings left out or as a few flat fabric panels.
- Concrete: the fin screen (`box` per fin, about 20 fins), tower block, garden walls in a new **boardConcrete** surface
  (`concrete` with a horizontal board-mark pattern) or plain `concrete`.
- Forecourt: slabs and gravel in `tools/sites/`, benches, pines from the tree system; the toy-brick wall as a strip of
  coloured blocks (`yellow`, `orange`, `blue`, `green` and a new red) if time allows.
- Triangles: about 4,000-6,000.

**Hard parts.** The alternating glass and timber panels (needs the plan); the thin roof edge must stay thin; fins and posts
add many small parts.

**Leave out.** The playground equipment, awnings, interior.

## Left out or unsure

- Exact panel rhythm of glass and timber per face (read from the architect's ground plan in a later wave).
- Position and size of the lettering and of the toy-brick wall.
- Whether the forecourt fins stand on the north or the west side (photo reading only).
