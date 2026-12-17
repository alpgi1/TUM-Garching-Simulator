# Private playtest

Start with the [Frankfurt deployment guide](RENDER.md). Use the tested
`batch-46-render` service. Batch 47 adds test tools and documentation and
uses the same game and server. No second Render service is needed.

## Hosting a session

1. Check the actual hosting URL from a new device. The illustrated pass form
   should appear before the download. Verify the pass privately, then press
   **O → Create private room → Copy invitation link**.
2. Stay in the room and invite up to seven friends. Give the guest the beta
   pass separately. Ask them to open the link on a computer, enter the pass
   and choose **Join private room**. The host and friend should see two
   people. The URL fragment disappears after joining.
3. Use **G** to meet at one stop, send a signal and collect two passport
   marks together. Run the U6 to MW course and the 150 m bike sprint.
   Start only after every guest has chosen **Join race**. Compare results.
4. Test a brief disconnect without reloading. Leave explicitly at the end.
   If the service has restarted, create a new room. A private room is not
   a permanent lobby.

[Download the Turkish session organizer](BETA.html). Open the saved HTML file
on your own computer. It prepares the invitation, tracks six checks and exports
a text report locally. Nothing is submitted. Share the invitation only with the
group. Record the device, browser, in-game location, expected behaviour and
result. Omit names, access codes, room URLs and private screenshots.

## Verification

After `npm ci --include=dev` and `npm run build:release`:

- `npm run check:host` verifies the packaged server and its beta admission with
  two clients. Leave BETA_URL unset for a local run. See [hosting](RENDER.md)
  for the separate, two-person hosted check.
- `npm run check:load` runs for 20 seconds per stage. Add `-- --soak` for
  one minute per stage. This starts an isolated server for each run. The load
  client is restricted to loopback and uses a fresh random test pass.
- `CHROMIUM_PATH=/usr/bin/chromium npm run check:invite` tests a real room
  invitation through the form on a fresh browser with progressive delivery.
- `CHROMIUM_PATH=/usr/bin/chromium npm run check:online` tests two Chromium
  contexts, a public room, transfer to a private room, reconnect and both
  races. Both browser checks require Playwright available to Node. The race
  driver stops the presentation loop and advances the real physics on a timer
  for CPU-only test machines. The course rules and server clock are unchanged.
- `node tools/check/courses.mjs` checks all eight starting lanes on both
  courses. `node tools/check/peers.mjs` covers the guest animation lifecycle.

## Local results

Two Chromium contexts reached all five checkpoints on both courses.
The bike times were 24.91 and 25.31 seconds. The foot times were 19.21 and
19.22 seconds. An earlier run with software compositing active timed out
after three bike gates. The passing run disabled GPU compositing in the test
harness and explicitly stopped the render loop before driving physics.
These tests do not establish frame rates on players' devices.

The load client logs in each guest, forms rooms of eight, moves players at
10 Hz, sends signals and pings, retrieves selected initial resources from eight
cold clients and reconnects one player per room. It checks membership, retained
identity, rotated tokens and cross-room isolation. Local checks require at
least 80% of the nominal snapshot count per guest and a p95 pose echo below
250 ms. A pose echo measures the time from sending a position until the first
room update that reflects it. It includes the 100 ms room update cadence.

| Clients | Rooms | Seconds | Pose echo p95 | Update gap p95 | Rejoins | Peak server memory |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 8 | 1 | 60 | 102.28 ms | 111.32 ms | 1 | 72.1 MiB |
| 64 | 8 | 60 | 104.2 ms | 131.02 ms | 8 | 80.1 MiB |

Both runs passed with no detected client errors or room leaks. These are
synthetic local sockets on the cloud workstation. They do not measure
Render capacity, public internet latency or human playtest results. Never
run a high-volume test against the shared free service.
