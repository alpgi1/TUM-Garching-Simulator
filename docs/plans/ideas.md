# Ideas from other campus simulators

From a study of two other browser campus simulators (December 2026), played and read to learn techniques. Nothing of
either was copied: no code, no assets. Each idea below is to be built our own way, at realistic scale, and only after the
owner agrees.

## What they do well

- **Around the buildings, not on them.** Our windows (rooms behind the glass) are already better. Theirs win on what
  surrounds a facade: a door on the street side with steps or a porch, a plinth, band courses, copings and cornices, plant on
  the roofs kept clear of the edges, shop signs and inscriptions, and lit windows at night per floor and bay.
- **Movement feel comes from layers:** a critically damped velocity spring; a short grace time after leaving an edge
  (about 0.12 s) and a buffered jump press (about 0.15 s); a lower jump when the key is let go early; landing springs.
- **Camera feel:** looking ahead of the player, limits on how far the camera lags, field of view that widens with speed,
  small kicks and shakes on landing, a follow distance that changes with the stride.
- **Web swinging:** one game reels the player in like a grapple (the rope only shortens, sideways speed dies fast); the other
  is a real pendulum with full gravity, scored anchors and a "fun mode" switch that is off by default, which suits a
  realistic campus. Both use aim assist, snap a wall hit to the roof edge and widen the field of view with speed.
- **Records per building:** one keeps a style record with a source note for every building.

## Ranked proposals

| Rank | Proposal | Files | Effort | Frame-time risk |
|---|---|---|---|---|
| 1 | P1 camera feel | `camera.js` | 0.5-1 day | none |
| 2 | B1 entrances, plinths, roof detail, for the kit and the LoD2 facades | `kit.mjs`, `kitmaterials.js`, `bake.mjs`, `facade.js` | 2-3 days | low |
| 3 | P2 movement feel at realistic speeds | `body.js`, `input.js`, `avatar.js` | 1-2 days | none |
| 4 | W1 web swinging in a fun mode, off by default (prototype on branch `prototype-swing`) | `swing.js`, `body.js`, `input.js`, `avatar.js` | 3-5 days | low, none when off |
| 5 | P3 vault and climb over 0.4-1.3 m | `body.js`, `avatar.js` | 2 days | none |
| 6 | B2 style records per building | a style table, the bake, `facade.js` | 1 day, then minutes each | none |
| 7 | L1 loading: collision tree in a worker, shaders compiled ahead, errors shown, disclaimer and credits | `main.js`, `collision.js` | 1 day | faster start |
| 8 | Q1 quality: shadow cascades updated every few frames, a cap when idle, GPU timestamps | `quality.js`, `sun.js` | 1 day | better |
| 9 | B3 lit windows at night, lamp light on walls | `facade.js`, `kit.js` | 0.5 day | very low |
| 10 | U1 compass strip, minimap, prompts and one-time hints | with 4b | part of 4b | very low |
| 11 | B4 lettering from a canvas atlas | `kit.js` | 0.5 day | none |
| 12 | P4 dust, flecks, footstep effects | with 4b | 1 day | very low |

Suggested order, each its own batch: P1 and P2 together ("feel"); B1 and B2 before wave 5d (tooling that every remaining
building uses); W1 only after the owner has tried `?swing`.
