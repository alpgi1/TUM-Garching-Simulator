# Autumn LoD2 elevations and rooflines

The autumn renderer reads the same Bavarian LoD2 walls as the collision world. City details attach once when a chunk
becomes available. `src/autumn/citySites.js` dispatches by stable GML suffix, so a change of building order does not
move features to a neighbour. `src/autumn/cityDetails.js` batches the trim in one near mesh per tile. The tower skin is
visible at all ranges. The only adjusted collision surface is the tower's coarse proxy. Its positions are copied before
editing. Thin trim, screens and roof lights have no independent collision surfaces.

## What the sources support

The linked campus dossiers give the survey provenance, photography credits, dates and uncertainties. The new geometry
uses measurements from those notes. No reference photograph is shipped as a texture.

| Group | Changes in this pass | Still to check |
| --- | --- | --- |
| 5d.3 | [Cyclotron](zyklotron.md) light metal ridge and finish on the surveyed shallow gable. Edge trim on the auxiliary halls and IAZ. | The outer faces lack photographs. Panel spacing is an approximation. |
| 5d.4 | [MSB](msb.md) blockwork rotunda, wraparound glazing, curved fascia and terrace. [Interim Audimax](interim-audimax.md) horizontal spruce, eleven east panes and entrance bank. [MPCDF](rechenzentrum-garching.md) metal panels, brick, wall lettering and louvred roof housing. Hall 17 receives eaves and standard hardware. | The west MSB block, auditorium rear, Hall 17 and other computer hall faces need more images. |
| 5d.5 | [IPP](ipp.md) hall profiles, cappings on the HS1, HS2/3 and NI2 ridges, selected vertical seams and shared eave details across the estate. The current pack already has pitched elevations on those three sheds. | Exterior treatment on most buildings is procedural. Individual reconstructions of the full inventory remain open. |
| 5d.6 | [ECE](ece.md) frames, six roof lights and dark screen. [SAP](sap.md) paired fin spacings, glazed lobby, cafe film, folded crown and lettering. [Siemens](siemens.md) 11 + 13 upper bays, wide pier, covered entrance and lettering. [Weather tower](oskar-von-miller-turm.md) tapering overlapping rings, booms and instrument mast. [Library](speicherbibliothek.md) distinct grids on early and later wings. [Newton and unnamed west](west-others.md) storey rhythm on Newton and shared trim elsewhere. | The crown height, exact entry setbacks, roof terraces, tower display, west building cladding and library corner glazing remain approximate or absent. |

## Photographs checked against the public elevations

| View | Credit | What changed |
| --- | --- | --- |
| [Auditorium 5620](https://nav.tum.de/cdn/lg/5620_0.webp) | Frank Elsinga, CC0 | Horizontal boards and broad dark reveals on the eastern face. Earlier notes inferred vertical boarding from the distant dusk view. |
| [MSB 5701](https://nav.tum.de/cdn/lg/5701_0.webp) | David Bonello, CC0 | Warm masonry below a continuous window band and above the projecting name fascia. The uprights and climbing plants already live in [planting](planting.md). |
| [Siemens 5932](https://nav.tum.de/cdn/lg/5932_0.webp), [SAP 5933](https://nav.tum.de/cdn/lg/5933_0.webp) | Alexander Pach, CC BY 4.0 per NavigaTUM metadata | Connected bays across LoD2 face splits, contrasting glazed ground floors, column rhythm and sign positions. The letters use a simple stroke alphabet. |
| [D2B](https://commons.wikimedia.org/wiki/File:Garching_campus_D2B_MPCDF.jpg) | JiriMatejicek, CC BY-SA 4.0 | The long south elevation has turquoise accent panels and warm exposed brick. No institutional seal reproduced. |
| [Library 1](https://commons.wikimedia.org/wiki/File:Speicherbibliothek-Garching_2016-08-15_1.jpg), [library 2](https://commons.wikimedia.org/wiki/File:Speicherbibliothek-Garching_2016-08-15_2.jpg) | Ghost writ0r, CC BY 4.0 | The older halls have a white structural grid. The newer walls have smaller vertical divisions. |

## Shared rules

- Downpipes use roughly 15 m spans on wide enough ground-level elevations. A dark shoe meets the terrain. Glazed
  showcase fronts are excluded. Lamps sit beside mapped entrance openings where there is room on the same elevation.
  There is no survey of individual fixtures, emergency signs, key boxes or cameras. The latter three are omitted.
- The generator in `tools/bake/mesh.mjs` places roof plant with an edge margin. Fan covers use the actual cap corners of
  those generated boxes. The three soft autumn condensation plumes are atmospheric details on ordinary buildings.
  They share wind direction and speed with the leaves. They do not represent observations of emissions.
- The SAP and Siemens photovoltaic zones come from the DOP20 notes. Modules must fit with a 2.2 m edge allowance
  on the main roof triangles. An extra clearance check ignores cells near taller equipment. There are 176 generated
  modules in this pack. Neither their exact count nor their manufacturer is documented.
- Run `node tools/check/exteriors.mjs` to validate all chunks, check that source positions remain byte-identical,
  ray-test the weather tower and build GLSL and WGSL sources for the new materials. A live visual pass is still needed
  to evaluate source matching and transitions at walking and roof height.
