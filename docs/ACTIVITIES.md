# The 08:00 demo

Select **Story** in the dock, press **L** or choose **After class** in the **H** menu. Each chapter can start independently. A result offers the next part of the morning. Press **L** during the race or field work to pause, end the activity or switch chapters. Travelling to another location ends a round. Use **Esc** to leave the projector puzzle.

The lecturer, deadline, class and assignment are fictional. Personal bests stay in this browser when storage is available. The old entrance race and this longer route have separate records. The basketball best carries over.

## 01 · Beat the bell

You're carrying the projector cable to the first lecture of the day. The clock starts at 07:59:15. You have 45 seconds of simulation time. The campus lighting stays as you found it.

1. Hold **Shift** and use **WASD**. Drag to turn. Follow the arrow and gold rings across the U6 plaza into the open bay on the right of the MW entrance.
2. Run down Faculty Street. The blue **MW 2001 / 2. OG** lift is on the left beside the illuminated display. Press **E** when prompted.
3. You arrive at the rear of the [Rudolf-Diesel-Hörsaal](buildings/mw2001.md). Walk down the right aisle. Turn left at the front. Press **E** by the reserved place to sit and stop the clock. Riding and swinging cancel the race.

![MW 2001 from the rear entrance](shots/b40-01-mw2001.jpg)

For a quiet visit use **Explore MW 2001**, the lift on the ground floor or `?visit=mw2001`. The two stair aisles and front floor are open. Press **E** again to stand up. Return to either of the two upper doors and press **E**. **L → Return to Faculty Street** also works. Sharing the room takes a visitor to the rear landing. The lift and room heights are estimates for play. For real campus directions use [NavigaTUM](https://nav.tum.de/room/5510.02.001).

## 02 · First light

The projector has lost its signal. Turn the mirrors to send the beam into the blue lens. Try to light all three slides in as few turns as possible. Click or tap a mirror, or move focus with the arrow keys and press **Space** or **Enter**. Use **Z** for undo and **R** to reset the current slide. Finish calibration to see the restored optics lecture. From a free visit, sit in the front place and press **Z** to play.

![The optical bench](shots/b40-02-first-light.jpg)

## 03 · Field notes

Your partner needs three examples of geometry in MI. Follow the bearing to each mark, drag to aim, then press **Z** or tap the shutter when ready. Photograph the hanging sphere, the ix-quadrat windows and the steel slide. In the reduced hall the first two subjects are the stair and bridge. Position, framing, apparent size and visibility matter. The score is the mean of the three shots.

Select any print on the result page to keep that JPEG. Nothing is uploaded. Images are temporary and can only be saved from that result. If canvas export is unavailable, the score still counts.

![Framing the sphere in the MI hall](shots/b40-03-field.jpg)


## PGdP · Java exam

A standalone, untimed practice problem set in the [MI Rechnerhalle](buildings/mi.md).
The question and test cases are original. Completing it leaves the three
morning chapters and their scores unchanged.

1. Choose **Story → PGdP · Java exam** or open `?visit=pgdp`. Walk through
   the doors under the abacus. Turn right beyond the swing of the door,
   then left along the last row. Press **E** beside the open laptop at 1-6-1.
   Alternatively, choose **Visit MI café** or `?visit=coffee` and press **E**
   near the pickup end of the counter to get directions across the hall.
2. Edit the body of `freeSeats(int seats, int students)`. Use **Run examples**
   or **Ctrl/⌘ + Enter** to check the three examples. **Submit** checks ten
   cases in all. A failed check displays the first differing result. The
   **Hint** and **Java subset** buttons give help.
3. **Esc** returns to the aisle and keeps the draft until you reload.
   After passing, **Back to the lab** records a local checkmark when storage
   is available. You can also explore the room directly with `?visit=rechnerhalle`.

![The PGdP editor and example inputs](shots/b41-04-pgdp.jpg)

The offline evaluator parses a small Java method body locally. It supports
32-bit integers, booleans, local variables, assignment, arithmetic, comparisons,
short-circuit logic, if/else, the conditional operator, return and selected
Math functions. It accepts up to 2,000 characters and 512 tokens. Classes,
imports, user functions and loops are outside the subset. No Java installation,
network requests or code uploads are involved.

Run `node tools/check/javaExercise.mjs` for the language tests and add
`--pgdp` to `node tools/check/autumn.mjs` to exercise the in-game route,
editing, interruption, submission and return to walking in Chromium.

## Five at the court

The outdoor court follows [OSM way 479320868](https://www.openstreetmap.org/way/479320868). The two hoops are 3.05 m above the local surface. Linework, chain nets and boards are fitted to the footprint. Hoop dimensions and post placement are estimates. Walk to pick a distance. The nearer basket is selected automatically. Hold Z to raise the ball and release when the indicator reaches the gold band. Score two points inside 6.75 m and three beyond, with five attempts. A fixed substep handles rim, board and ground contacts.

## Calendar

These are dated editions. Each button opens the venue in the existing scene with the current light. The app does not fetch a live calendar.

| Edition | Published dates | In-game destination |
| --- | --- | --- |
| [Campuslauf](https://www.tum.de/aktuelles/veranstaltungen/details/tum-campuslauf-2026) | 6 May 2026 | U6 campus approach |
| [Open House](https://www.tum.de/aktuelles/veranstaltungen/tag-der-offenen-tuer-garching) | 3 October 2026 | MW |
| [hackaTUM](https://hack.tum.de/) | 27–29 November 2026 | MI |
| [GLÜHNIX](https://gluehnix.de/) | 14–16 December 2026 | MW courtyard |
| [GARNIX Open Air](https://garnix-openair.de/) | 14–18 June 2027 | MI square |

Run `node tools/check/activities.mjs` to test the court and traverse the course. After the single-file build, add `--activities` to the `tools/check/autumn.mjs --standalone` browser test for menu navigation, five shots, score persistence, pausing and teleport recovery.

Use `node tools/check/mw2001.mjs`, `node tools/check/lightLab.mjs` and `node tools/check/fieldStudy.mjs` for the room, optics and field routes. Add `--morning` to the standalone check for both entrances, recovery, timeout and retry, the full race, projector, three JPEG downloads and guide reset.
