# Serving the progressive campus

Build from the repository root with Node 22.5 or later and the dependencies in
the lockfile. The baked scene and images in the repository are the inputs.

```sh
npm run build:web
npm run serve:web
```

Open [the local build](http://127.0.0.1:5394/). Set `PORT` to change the port.
For a static host, publish the contents of `dist/web`. No application server,
API key, service worker, remote font service or third-party asset host is needed.

## Delivery

The first region includes every mesh within 95 m of the default spawn using
its full bounding rectangle. This includes MW, Galileo, both U6 entrances,
the forecourt, Exzellenzzentrum and one LoD2 tile. The same player, camera,
swing controller and collision code run from the first view. Terrain height,
ground classes, the map and all tree positions are present from the start.

After the first frame, three workers draw from a queue sorted by current
distance. With each insertion, the scene and collision hierarchy gain the
same geometry. If the player jumps ahead, for instance by using the guide,
simulation waits for solid surfaces within 56 m. This leaves 10 m of margin
beyond web range. Automatic retries and a manual retry allow recovery without
starting a new game. Shared coordinates, guide deep links, other looks,
profiling, debug mode and `?stream=0` load every tile before entering play.

Each model travels with its own baked vertex shading and source fingerprint.
The smaller tree meshes serve as both near and middle detail until the branch
pack arrives. Two background workers restore the close meshes, the remaining
ground edge distances and the original high-resolution texture data. Initial
images occupy their final texture dimensions. This reduces network transfer.
It does not reduce the steady-state GPU texture allocation.

On a progressive launch the 69 ground and facade previews share one WebP
sheet. The index contains byte ranges, so each image can be decoded without
resampling. If decoding fails, the client can fetch its original texture.
An early manifest preload overlaps the WebGPU or WebGL initialization.

## Cache behaviour

- Serve the root and `index.html` with `Cache-Control: no-store`. The HTML maps
  logical paths to content-addressed resources under `res/`.
- Files in `res/` use a SHA-256 prefix and a one-year immutable cache policy.
  Static hosts can keep older assets for sessions loading late tiles. The Node server indexes one release at startup. Restart it after rebuilding and refresh tabs when switching releases.
  A new build in an empty output folder contains the current revision alone.
- Serve precompressed HTML, JavaScript, CSS, JSON and Markdown with Brotli
  or gzip when accepted. The included server supplies `Vary: Accept-Encoding`. On other
  hosts configure compression separately. The app inflates the binary .gz
  packs itself. Serve these verbatim without a Content-Encoding header.
- All resource URLs are relative. Hosting under a path ending in a slash works.

## Verification

```sh
npm run check:delivery
CHROMIUM_PATH=/usr/bin/chromium node tools/check/web.mjs
```

The first check verifies the encoding choices and preview contents, then compares rebuilt typed arrays byte for byte with the original
bakes, checks fingerprinted URLs, simulates a jump to MI and verifies a single
failed tile can be requested again. The second runs an ephemeral loopback
server in Chromium. It holds the refinement queue, checks the interactive
frame and a web cast, moves the player to MI and checks all tiles and a final
render. Sizes are decimal MB of encoded response bodies, excluding HTTP headers.
Keep the separate [device measurements](PERFORMANCE.md) for graphics work.

## Geometry compression

The production web builder uses Meshopt vertex coding for quantised triples
and kit attributes, plus index sequence coding to preserve the solid prefix.
It retains the original bakes for the offline file. The decoder ships inside
the bundle. A site serving the progressive edition needs WebAssembly enabled.

## Batch 45 delivery check

The same 720 × 450 Chromium WebGL test on both builds held back refinement until
the player could swing. Counts include the initial HTML and exclude HTTP headers.

| At first play | Requests | Encoded bytes |
| --- | ---: | ---: |
| Original | 175 | 4,066,694 |
| Packed materials and precompressed index | 107 | 4,025,709 |

The improvement is 68 fewer requests. Time to first frame also depends on
shader compilation, the device and network conditions. Full texture resolution
and the 82 deferred regions are unchanged. The Node process keeps small files
in memory and serves larger ones as cancellable streams so multiplayer updates
can continue during downloads.
