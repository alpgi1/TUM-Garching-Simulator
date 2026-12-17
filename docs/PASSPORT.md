# Campus passport

Press **J** to open the passport. **Classics** contains the original six activities, the Summit outfit reward and the stamps used by the photo studio. **Hidden places** has six extra discoveries. Open **Life → Campus Passport** to go straight to this collection.

Choose a stamp with the arrow keys or a click. **Start nearby** moves you to the nearest starting view and activates your compass. Travelling ends any active story round. **Track from here** keeps you where you are. The arrow shows the straight-line bearing relative to your camera. Go around obstacles and follow the clue. Press **J** to read it again or stop tracking. You can also discover any of the six places without choosing a clue first.

A stamp is awarded on foot, on the right floor. Biking or flying over a location does not count. All six earn a printable illustrated sheet. Choose **Save print** to download a self-contained SVG. Open it in your browser and choose Print.

The hidden collection stores only stamp IDs in local storage under `garching.hidden-places.1`, separately from the classics. Storage is specific to the browser and site. If saving fails, the stamps remain available for the current session. Nothing is sent to a server. Diagnostic builds with missing interiors or detail switched off disable affected stops.

## Verification

Run `node tools/check/journal.mjs` for the classics and `node tools/check/passport.mjs` for all six new routes. The latter walks from the guide spawns to the hidden points with the packed world, the interiors and the player collision controller. It also checks floor isolation, free camera and ride exclusions, unique prints, completion, persistence and recovery when storage is denied.
