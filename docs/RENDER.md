# Garching on Render

One Frankfurt Free web service serves the game and its WebSocket rooms at the same origin. A public launch opens the game to anyone with the URL. Players still choose **O → Online** to join multiplayer. Private invitation links still work.

## Upgrade the existing service

1. Select the tested branch in **Settings → Build & Deploy** on the existing service. Keep the service name and hostname. Keep automatic deploys off.
2. Set **CAMPUS_ACCESS** to **public** and remove **BETA_CODE** in the same edit. Keep other settings. For a Blueprint check the branch and the sync plan before applying changes.
3. Optionally configure the [private report](#private-report) before deploying. Choose **Save, rebuild, and deploy** or manually deploy the latest commit.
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


## Private report

The report is off by default and unavailable in beta mode. For one public web instance, set **ANALYTICS_KEY** in the service's **Environment** to a new randomly generated secret, 32–128 printable ASCII characters without spaces. Use Render's generator or a password manager. Keep a copy in your password manager. Never put the value in code, a URL, a screenshot, a message, build output or a Blueprint.

After deploying, visit **/analytics** on your own HTTPS hostname. The login page is public when enabled. The report and **/analytics/export** both require a valid session. Anyone with the key can log in, including anyone able to read the service's secrets. Use a private Render workspace. Sign out on shared devices. The server expires sessions after 30 minutes. Changing the key and restarting the process invalidates all sessions. To turn off reporting remove the key and redeploy.

### Retention

- With just the key, counts are in memory. A restart, sleep or deploy can clear them. Download an aggregate JSON export before maintenance.
- For persistence, optionally create a dedicated private Upstash Redis database and set **ANALYTICS_REDIS_URL** to its HTTPS REST endpoint and **ANALYTICS_REDIS_TOKEN** to its read/write REST token in Render. Set both before collecting visits. There is no external analytics traffic without this configuration.
- One server writes a single AES-256-GCM encrypted snapshot of hourly aggregates about once a minute when changed. Up to the last minute can be lost on shutdown. The rolling window is 720 hours, with an additional expiry of 30 days after the last successful write. Old unreadable data is never overwritten. Export before key rotation and start the new key with a fresh database. Removing credentials does not delete a previous backup.
- Verify the storage message on the report after a visit. If there is a warning, export and check the REST URL, token, key and single-instance setting. For a persistence check restart the service after a successful save and compare totals. The no-database mode does not restore old counts.

### Interpretation and checks

A page opening is not a unique visitor. Activity counts are sessions that used the feature at least once. The browser sends coarse flags and visible seconds. It stops reporting time when hidden or after two idle minutes. Active means a playing report in the last 45 seconds. Browser memory holds a fresh random ID per load. The server forgets it after 30 minutes of inactivity. Hourly totals are grouped by opening hour. Today uses Berlin local time. Other periods include the current partial hour. LinkedIn counts rely on an available referrer or `utm_source=linkedin`. Unattributed visits, blockers, missing reports and synthetic traffic affect these estimates. No backfill is possible.

Global Privacy Control, Do Not Track and `?stats=off` disable reporting. See the in-game notice in [Credits](../CREDITS.md). Review hosting logs, local privacy requirements and notice obligations before enabling. After building, run `npm run check:analytics` to exercise access control, aggregation and an encrypted restart using local test fixtures.
