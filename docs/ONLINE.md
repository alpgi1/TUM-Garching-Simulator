# A shared campus

Choose **Online** or press **O**. Enter the public campus or create a private room. Use **Copy invitation link** to share a private room yourself. A friend opens the same site, checks the invitation and presses **Join private room**. You can also paste the link or the 16-character code into Online. Links to the ordinary map, quiz and lunch planner leave the room code out.

Public campuses have up to 16 simultaneous guests per room. The next arrivals get another room. Private rooms fit eight. Moving from a public campus to a private room leaves the public room. Open the guide with **G** and pick the same stop if you are far apart. Other students in the same room become visible within 110 metres on the same level. Labels appear within 44 metres. Nearby characters share the in-game position, orientation, travel mode, coat colour at connection and an optional web anchor. Rider poses, slide motion, steering and web gestures are approximated locally. Each guest has their own map, campus clock, traffic, solo activities and other non-player characters.

## Things to do together

- Choose a quick signal. The other guests see it for about three seconds. **Mute signals**, **Hide** and **Leave room** are local controls. Hidden players can still see you. Leave to stop sharing your position.
- **Team passport** is a room-wide hunt. With two or more guests present, split up and find the six places on foot. Each tile opens its clue in your passport. A mark records the first finder in the room. The personal print still requires finding all six yourself.
- Offer a run from the U6 to the lift for MW 2001 or a 150 m bike sprint. Another player chooses **Join race**. With 2–8 participants the host can select **Start together**. Starting replaces your solo round and brings all racers to the line. Hold **Shift + W**, steer with **A/D** on the bike or drag to turn on foot. Pass through all five rings in order. Press **O** for results, a rematch or to withdraw. The clock keeps running with a menu open.
- In the solo story, Beat the bell continues inside MW 2001 to the reserved seat. The shorter multiplayer course finishes at the lift.

## Run locally

From the repository root with Node 22.5 or later, run `npm ci`, `npm run build:web`, then `npm start`. Open http://127.0.0.1:5395/ in separate tabs. The release archive already contains the web build and its runtime dependency. From the extracted directory, run `node server.mjs`.

The single HTML download works offline for solo play. Multiplayer needs the server. A static upload on its own cannot coordinate other guests. If a browser cannot connect, it can keep playing solo. Menu refresh needs the external TUM-Dev feed.

## Hosting

The [closed beta on Render](RENDER.md) uses one WebSocket service with a pass
for site access. In production set CAMPUS_ACCESS to beta with a strong
BETA_CODE. The host name comes from Render or PUBLIC_ORIGIN. For development,
`npm start` without production variables remains local and open.


Use one long-running Node process with HTTP and WebSocket upgrade support on the same origin. Serve the root path. The default bind address is 127.0.0.1 and port 5395. Set HOST to 0.0.0.0 inside a container and PORT to your service's port. For public access, terminate TLS at the host, forward WebSocket upgrades for /live and set PUBLIC_ORIGIN to the exact HTTPS origin without a trailing slash. The proxy should keep connections open for at least 60 seconds. Configure per-client rate limits at the edge if using a reverse proxy. The in-process handshake limit uses the immediate peer address. Run one replica until rooms are coordinated across processes.

A room code is a bearer invitation. Keep it private. There is no account database, open chat, real-world geolocation, public ranking or saved network history. Room positions and a temporary reconnection key live in server memory. A disconnected player has about 12 seconds to resume. Empty private rooms expire about a minute later. A server restart clears rooms. Infrastructure providers may log network metadata. The server checks payloads, progression, movement bounds and deadlines. Clients still simulate their own movement. Times are for friendly games, and connections or low frame rates can affect them. Test latency and capacity on the intended host before announcing a link.

## Repeat the checks

- `npm run check:live` opens real sockets on a loopback port and uses a controllable race clock.
- `node tools/check/courses.mjs` walks and rides the real collision courses in all eight lanes.
- `node tools/check/peers.mjs` checks guest rendering, motion, layers and cleanup.
- After the web build, run `node tools/check/online.mjs` with Playwright available and CHROMIUM_PATH set if needed. Two separate browser contexts switch rooms, reconnect and finish both races. The test drives game physics on a timer and samples frames separately for software renderers.

For a private test session, see the [playtest procedure and local results](BETA.md)
and the [offline organizer in Turkish](BETA.html).
