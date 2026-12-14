Status: researched in batch 5b for a later wave; not modelled yet.

# Center for Quantum Engineering (ZQE)

LoD2: `DEBY_LOD2_108698305` (NavigaTUM 5128, Am Coulombwall 3a) and the bicycle shelter `DEBY_LOD2_108698317` east of it.

## Facts

- Budget approved April 2021, topping-out January 2023, opened October 2026 (TUM press release of 19 October 2026).
- About EUR 35 M from the Free State and EUR 20 M federal (the 2023 release says EUR 53 M in total); about 2,500 m2 of
  laboratories. NavigaTUM floors U2, U1, EG, 01, 02, DG.
- Architect: not found (not named in the press releases or on zqe.tum.de).

## Sources

| Source | Used for | Licence |
|---|---|---|
| LoD2 2026, footprint dated 2026-10-20, roof heights from source 5000 (Bayerische Vermessungsverwaltung) | outline, courtyard, heights | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | roof layout, plant, solar, paths, bicycle shelter | CC BY 4.0 |
| Laser points 2022 and DGM1 (same) | only the construction pit | CC BY 4.0 |
| South elevation drawing on `zqe.tum.de` (front page, "ZQE_Ansicht_Sued") | facade: glazed ground floor, ribbed bands, plant level | reference only |
| TUM press releases (topping-out 2023, opening 2026) | facts | facts only |
| OpenStreetMap | entrances, bicycle shelter, artwork | ODbL |

Photos are reference only; none is in the repository. **Panoramax has no coverage here**, and Commons has no photo of the
finished building ("Znn-garching.jpg", listed under ZQE in `photos.md`, is from 2012 and shows the ZNN or WSI). The TUM
press photos of the opening could not be fetched (the connection was dropped twice); they are the best source to try
next.

## Measurements

World metres: x east, z south, y above 470 m. The real ground around is 3.5-4.3 (east path about 4.2).

**From LoD2** (the laser of 2022 shows only the pit):

- Outline, clockwise from NW: (676.3, -695.0) (708.2, -690.5) (701.6, -643.7) (669.7, -648.2), about 32 x 47 m.
- Main roof 18.33 with an open courtyard: (680.3, -665.3) (696.1, -663.0) (697.5, -672.9) (681.7, -675.1).
- North top block 22.63 (x 678.3-703.3, z -690 to -675.1); a box at 22.93 (x 695-701.8, z -660.5 to -654.3); a box at 21.63
  (x 673.1-676.3, z -663.9 to -657.8).
- LoD2 ground is -1.47 (the pit; wrong), height 24.4: top 22.9.

**From the 2025 aerial photo** (roof layout):

- A white parapet ring around the main roof.
- North top block with six rows of solar panels.
- Brown terrace strips along the west and east edges, x 676-680 and 702-706.
- The open courtyard x 681-698, z -672 to -660.
- Fan rows of five each: x 674-678, z -673 to -665 and x 699-702, z -669 to -662.
- South plant: two groups of six fans at x 678-696, z -658 to -655; a large light grey box at x 695-702, z -657 to -650.
- South solar field, eight rows, z -652 to -644.

**South elevation drawing** (reading): fully glazed ground storey; two upper storeys with window bands between dark grey,
horizontally ribbed metal bands; taller window sections staggered between the floors; a set-back plant storey with a
railing on top.

**East side** (aerial): a dark grating strip along the facade at about x 705.3-707.3; a paved path at x 707-712; a grating
panel at x 709.5-712, z -683 to -673. Entrances reached over metal-grid paths: main (703.4, -652.1), service (704.9, -663.4).

**Bicycle shelter `108698317`**: (710.1, -653.5) (711.6, -663.9) (716.1, -663.2) (714.7, -652.8), roof 7.21, dark grey;
OSM node (712.2, -660.5), 20 bicycles. The aerial shows a second roof at x 711-721, z -671 to -665 that is not in LoD2.
A white technical box at x 717-723, z -677 to -672.

**Artwork**: granite "Formation of a Quantum Henge" (Judith Neunhäuserer) at (654.9, -659.4) (OSM).

## Data problem

DGM1 (and the 2022 laser) still hold the construction pit: about -1.3 to -1.6 at (690, -670), (680, -650), (700, -690),
against 3.5-4.3 around. The LoD2 ground of -1.47 comes from it. Before this building is modelled, the bake must fill the
terrain under and around the footprint to about 4.2 (a site file or a flattening rule), or the model will stand in a hole.

## Photos for the same-angle check

None at ground level yet. Try the TUM press photos of the opening (October 2026) and ask the owner; the south elevation
drawing gives the facade layout but no perspective.

## Modelling plan

- One model `zqe` replacing `108698305` and `108698317`.
- Main block as walls around the outline and around the courtyard, roof `slab` with a hole; ground floor `glassTall`;
  upper floors alternating `ribDark` bands (horizontal ribs would need a turned pattern; see `wsi-znn.md`) and window bands
  (`ribbon` with dark frames), staggered tall windows as `openings`.
- Roof: `gravel` or `bitumen`, white parapet ring, terraces in `plate` or brown (`terracotta` toned down), solar rows
  tilted, fans as short `tube`s with dark tops (22 of them), the plant box, the north top block with railings in `m.thin`.
- East gratings as dark strips; bicycle shelter as a thin roof on posts, both parts.
- Triangles: about 3,500-4,500 (fans and railings are a third of it).
- Hard: no photo of the finished building; the facade comes from one drawing.
- Leave out: the artwork's detail (a few stones as `box`es at most).

## Left out or unsure

- Everything about the facade except the south elevation; the east, west and north sides.
- The height of the plant storey and the fans (LoD2 only).
- The architect.
