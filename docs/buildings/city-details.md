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
| 5d.4 | [MSB](msb.md) three floor bands, small lower windows and raised screens. [Interim Audimax](interim-audimax.md) dark timber wave, upper windows, pale coping and twin raised roof fields. [MPCDF](rechenzentrum-garching.md) four south roof lights. Hall 17 receives eaves and standard hardware. | The MSB east terrace, the auditorium's exact pane positions, Hall 17 and computer hall cladding still need comparison photographs. |
| 5d.5 | [IPP](ipp.md) hall profiles, cappings on the HS1, HS2/3 and NI2 ridges, selected vertical seams and shared eave details across the estate. The current pack already has pitched elevations on those three sheds. | Exterior treatment on most buildings is procedural. Individual reconstructions of the full inventory remain open. |
| 5d.6 | [ECE](ece.md) champagne frames, six roof lights and dark screen. [SAP](sap.md) two fin pitches, white storey bands and crown. [Siemens](siemens.md) aluminium and 25 cm window reveals with a 2.7 m module. [Weather tower](oskar-von-miller-turm.md) tapering overlapping rings, booms and instrument mast. [Library](speicherbibliothek.md) hall windows and coping. [Newton and unnamed west](west-others.md) storey rhythm on Newton and shared trim elsewhere. | The crown height is an estimate. Terraces, recessed entrances, signs, exact west facade colours, tower display and sky-level walkability remain open. |

## Shared rules

- Downpipes use roughly 15 m spans on wide enough ground-level elevations. A dark shoe meets the terrain. Glazed
  showcase fronts are excluded. Lamps sit beside mapped entrance openings where there is room on the same elevation.
  There is no survey of individual fixtures, emergency signs, key boxes or cameras. The latter three are omitted.
- The generator in `tools/bake/mesh.mjs` places roof plant with an edge margin. Fan covers use the actual cap corners of
  those generated boxes. The three soft autumn condensation plumes are atmospheric details on ordinary buildings.
  They share wind direction and speed with the leaves. They do not represent observations of emissions.
- Run `node tools/check/exteriors.mjs` to validate all chunks, check that source positions remain byte-identical,
  ray-test the weather tower and build GLSL and WGSL sources for the new materials. A live visual pass is still needed
  to evaluate source matching and transitions at walking and roof height.
