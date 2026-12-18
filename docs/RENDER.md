# Garching on Render

One Frankfurt Free web service serves the game and its WebSocket rooms at the same origin. A public launch opens the game to anyone with the URL. Players still choose **O → Online** to join multiplayer. Private invitation links still work.

## Upgrade the existing service

1. Open the existing **garching-campus-beta** service. Keep the service name and URL so that current links keep working. In **Settings → Build & Deploy**, select branch **batch-48-public-launch**. Keep automatic deploys off.
2. In **Environment**, set **CAMPUS_ACCESS** to **public** and remove the **BETA_CODE** variable in the same edit. Save and deploy the latest commit from that branch. The server refuses conflicting settings. Leave the hostname, port and other unrelated settings alone.
3. If the service is managed by a Blueprint, point the existing Blueprint at this branch and review its sync plan. It should update the existing service in place. A previously supplied secret can survive a Blueprint sync. Confirm the environment contains no BETA_CODE before deploying.
4. Verify **Live** and run the checks below. During deployment existing rooms can close. Players should re-create them after a restart.

For a fresh install, use **New → Blueprint** with this repository and branch. Review the Frankfurt Free plan, one instance, and automatic deploys off. Render supplies RENDER_EXTERNAL_HOSTNAME and PORT. A custom domain needs PUBLIC_ORIGIN set to its exact HTTPS origin without a trailing slash.

## Verify the release

- Open the service in a new private window. The illustrated campus cover should appear immediately after startup without a pass. Enter the game. Check **Hold X** at MW, press **B** to aim and **O** to meet a friend.
- Confirm that the health response contains `{"ok":true,"access":"open","protocol":1}`. The configuration value is `public`, the health label is `open`.
- Test a private invitation and a signal with two anonymous clients on the deployed host. This command needs direct HTTPS and WSS connectivity. It creates no traffic in players' public rooms.

```sh
CAMPUS_URL=https://garching-campus-beta.onrender.com npm run check:host -- --public
```

With CAMPUS_URL and BETA_URL unset, run the following checks locally. The public test uses the actual packaged server, six guests in an open room and two in a separate invitation room. The beta test uses a temporary random pass.

```sh
npm ci --include=dev
npm run build:release
npm run check:delivery
npm run check:live
npm run check:host
npm run check:host -- --public
```

To exercise the HUD with Playwright and Chromium installed, run
`CHROMIUM_PATH=/usr/bin/chromium node tools/check/controls.mjs`.

## Operations

- Keep a single process. Rooms, participants and results live in memory. Render can sleep after 15 minutes with no inbound HTTP or WebSocket traffic. Allow for a cold start before a session.
- The server caps private rooms at 8, open rooms at 16 and connections at 256. These are limits. The actual throughput depends on the host and network.
- To reinstate the [private playtest](BETA.md), change CAMPUS_ACCESS to beta and supply a fresh random BETA_CODE in one edit. Generate one locally with `node -p "require('node:crypto').randomBytes(18).toString('base64url')"`. Never commit or include the pass in a URL. After redeploying verify the pass form in a fresh window and check that health reports beta. Publicly downloaded assets cannot be recalled.
- To restore an earlier build, roll back to a known good deployment with matching environment settings. Verify the expected access mode and WebSocket connectivity after the rollback.

See [Render Blueprints](https://render.com/docs/blueprint-spec),
[WebSockets](https://render.com/docs/websocket) and [Free instances](https://render.com/docs/free).
