# Garching on Render

The Blueprint creates one Frankfurt Free web service. The HTTPS page, assets and
WSS endpoint share one origin. The service starts in closed beta mode. No player
database, persistent volume, external queue or paid instance is required.

## Create the service

1. Sign in to Render. Give the Render GitHub integration access to this repository.
   Choose **New → Blueprint**, the repository and the tested deployment branch.
   Confirm the branch contains `render.yaml`. The default branch can be older.
2. Check **Frankfurt**, **Free**, one instance and automatic deploys off.
   Supply a new random **BETA_CODE** when prompted. Use 16–96 printable ASCII
   characters without spaces. Generate one locally with
   `node -p "require('node:crypto').randomBytes(18).toString('base64url')"`.
   Keep this secret in Render and share it privately with testers.
3. Apply the Blueprint. Wait for **Live** and open the service URL assigned by
   Render. The hostname is supplied automatically in `RENDER_EXTERNAL_HOSTNAME`.
   Use that host for both the page and multiplayer. A custom domain needs
   `PUBLIC_ORIGIN` set to its exact HTTPS origin without a trailing slash.
4. Verify `/healthz` reports `ok: true`, `access: beta` and `protocol: 1`. In a
   fresh browser, the root page should show the illustrated pass form. A health
   response alone does not confirm live multiplayer. To run the two-device
   smoke test on your deployment, set `BETA_URL` to the origin and `BETA_CODE`
   privately in your shell, then run `npm run check:host`. Clear both afterwards.

The pass is sent by form submission, never as part of an invitation URL. The
server checks a signed, host-only HttpOnly cookie on the game, assets and socket
upgrade. Cookies last 24 hours. Change BETA_CODE in Render and restart to revoke
access. Previously downloaded assets cannot be recalled. Never put the pass in
Git, a URL, a screenshot or the public trailer. This shared pass is for a small
trusted group. No individual accounts or identity checks are involved.

## Operations

- The build uses locked dependencies, the checked-in baked pack, and a small
  release directory with just the current assets and runtime. It checks
  compressed responses, 3D data, rooms, the beta pass and shutdown before startup.
  Node listens on the platform's PORT. HTTPS terminates at Render.
- Keep one instance. Rooms, participants and results live in memory. Healthy
  clients retry brief interruptions. Recreate private rooms after a deploy,
  sleeping instance or process restart. Render can sleep after 15 minutes with
  no inbound HTTP or WebSocket traffic. Allow for a cold start before a session.
- The server caps private rooms at 8, open rooms at 16 and network connections
  at 256. These are limits, not measured capacity. Proxy peers can share the
  same handshake budget. Test on the actual service before promoting the link.
- For a bad deployment, roll back to a known good deployment from the Render
  dashboard. If none exists, suspend the service. Recheck health and the form.
  Use the same environment values. A pass rotation invalidates old cookies.
- Public access is a separate release. Keep the current Blueprint gated during
  beta. A public deployment needs CAMPUS_ACCESS set to public and BETA_CODE
  removed. Do not publish the trailer while visitors still need an invitation.

## Local verification

Run `npm ci --include=dev`, `npm run build:release`, `npm run check:delivery`,
`npm run check:live` and `npm run check:host` with BETA_URL unset. The last
command launches the packaged server locally with an ephemeral pass and simulates
the proxy origin. It does not use public TLS. The optional browser test in
[ONLINE.md](ONLINE.md) exercises the form and both races using Chromium.

See [Render Blueprints](https://render.com/docs/blueprint-spec),
[WebSockets](https://render.com/docs/websocket) and [Free instances](https://render.com/docs/free).
