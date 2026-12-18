<p align="center">
  <strong><a href="https://tum-simulator.onrender.com/">Play now</a></strong>
  · <a href="https://github.com/alpgi1/TUM-Garching-Simulator/raw/refs/heads/main/docs/film/Garching-LinkedIn-44-v2.mp4">Trailer (MP4)</a>
  · <a href="#controls">Controls</a>
  · <a href="#run-locally">Run locally</a>
</p>

[![TUM Garching Simulator — a student swings past Mechanical Engineering under the autumn trees](docs/film/Garching-Transport-Cover.jpg)](https://tum-simulator.onrender.com/)

# 45 seconds to class.

It's 07:59:15. You're at the U6 in Garching-Forschungszentrum. The lecturer is in MW 2001. You have the projector cable.

[**Enter campus**](https://tum-simulator.onrender.com/) and choose **Story → Beat the bell**. Run through the open bay, find the blue lift sign and take your seat in the front row. The clock stops when you sit down.

Prefer to skip the lecture? Look up at the roof outside MW and **hold <kbd>X</kbd> to swing**. Release to glide. The timed race is strictly on foot.

## Pick a starting point

Choose where to start in **TUM Garching Simulator**. Each scene opens in your browser without an account.

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="https://tum-simulator.onrender.com/?visit=platform">
        <img src="docs/shots/b18-01-platform.jpg" width="100%" alt="Student on the U6 platform"><br>
        <strong>U6 · Platform</strong>
      </a><br>
      Watch the train pull in, step aboard or head for exit A.
    </td>
    <td width="50%" valign="top">
      <a href="https://tum-simulator.onrender.com/?visit=mi">
        <img src="docs/shots/b36-02-mi.jpg" width="100%" alt="Twin slides crossing the MI atrium"><br>
        <strong>MI · Twin slides</strong>
      </a><br>
      Grab a mat, climb three flights and try the Parabelrutschen.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="https://tum-simulator.onrender.com/?visit=pgdp">
        <img src="docs/shots/b41-04-pgdp.jpg" width="100%" alt="FreeSeats.java in the practice exam"><br>
        <strong>MI · Rechnerhalle</strong>
      </a><br>
      Find laptop 1-6-1. Fix the Java method reporting <strong>−27 free seats</strong>.
    </td>
    <td width="50%" valign="top">
      <a href="https://tum-simulator.onrender.com/?visit=mw2001">
        <img src="docs/shots/b40-01-mw2001.jpg" width="100%" alt="The Rudolf-Diesel-Hörsaal in MW 2001 seen from the back row"><br>
        <strong>MW · Hörsaal 2001</strong>
      </a><br>
      Pass all ten tests in MI and your code runs the seat counter here.
    </td>
  </tr>
</table>

[PGdP Connected](docs/PGDP-CONNECTED.md) runs a small Java subset in your browser. The bookings are fictional. Your solution stays on your device.

## Bring a friend

Press <kbd>O</kbd> for **Online**. Join a public campus with up to 16 players or create a private room for up to eight. Choose **Copy invitation link** and send it to a friend. If you can't see each other, press <kbd>G</kbd> and choose the same stop.

Race from the U6 to the MW lift, sprint 150 metres by bike or split up to find the six hidden [team passport](docs/ONLINE.md#things-to-do-together) stamps.

## Between lectures

- [**Student life**](https://tum-simulator.onrender.com/?life) · Start your [first day](docs/ERSTI.md), meet your classmates or plan lunch with [Mensa Meetup](docs/MENSA-MEETUP.md).
- [**Real or invented?**](https://tum-simulator.onrender.com/?quiz) · Judge five campus scenes in English, German or Turkish.
- [**Campus Passport**](docs/PASSPORT.md) · Collect six classic stamps for a new outfit and six hidden discoveries for a printable souvenir.
- [**Photo mode**](docs/REFERENCE.md#photos-and-postcards) · Visit [MI square at dusk](https://tum-simulator.onrender.com/?visit=square&t=18:30) and send home a postcard.

## Controls

| Action | Keyboard and mouse |
| --- | --- |
| Walk, look, run, jump | <kbd>WASD</kbd> or arrows · drag the mouse · <kbd>Shift</kbd> · <kbd>Space</kbd> |
| Swing from a roof | Hold <kbd>X</kbd> or the right mouse button · <kbd>B</kbd> shows anchors · <kbd>Shift</kbd> reels in · <kbd>Space</kbd> launches you |
| Interact or ride | <kbd>E</kbd> near a door, seat, laptop or bike. Press it in open space to call your bike. |
| Find your way | <kbd>G</kbd> guide · <kbd>M</kbd> map and sound · hold <kbd>R</kbd> if stuck |
| Start something | <kbd>L</kbd> story · <kbd>U</kbd> student life · <kbd>O</kbd> online · <kbd>J</kbd> passport |
| Personalise your visit | <kbd>K</kbd> outfit · <kbd>C</kbd> camera · <kbd>P</kbd> graphics · <kbd>H</kbd> menu and help |

**On a phone**, turn sideways and tap **Play in landscape**. Move with the left stick, drag to look and hold **Swing** to fly. Tap **Use** to interact. Some activities still need a keyboard. If an in-app browser blocks 3D, open the link in Safari or Chrome.

## Run locally

From the repository root, use Node.js 22.5 or newer. The prepared scene, textures and audio are included.

```sh
npm ci
npm run build:web
npm start
```

Open [127.0.0.1:5395](http://127.0.0.1:5395/) in two tabs to try multiplayer. For quick edits to the single-player client, run `npm run dev` and open [localhost:5391](http://localhost:5391/).

**How it's built** · Three.js renders the campus from Bavarian building and terrain data, OpenStreetMap and hand-modelled interiors. The browser loads nearby scenery first. A Node.js WebSocket server handles rooms and races.

[Technical reference](docs/REFERENCE.md) · [Building research](docs/buildings/mi.md) · [Multiplayer](docs/ONLINE.md) · [Hosting](docs/RENDER.md) · [Trailer credits](docs/FILM.md) · [On Time cinematic cut](docs/ON-TIME.md) · [Usage statistics and opt-out](CREDITS.md#optional-usage-statistics)

## Contributing and credits

Found a shortcut we missed? Include the location and how to reproduce it in an issue. For visual changes, a screenshot from the same camera angle helps. Please write issues and pull requests in English. For new assets, use CC0 or CC BY sources available without an account and record their licences in [CREDITS.md](CREDITS.md).

TUM Garching Simulator is an unofficial fan project, unaffiliated with the Technical University of Munich. For real directions, use [NavigaTUM](https://nav.tum.de/).

The simulator code uses the [MIT licence](LICENSE). The [Blender scripts](docs/BLENDER.md) use GPL-3.0-or-later. [Data and asset credits](CREDITS.md#data) include Bayerische Vermessungsverwaltung (CC BY 4.0) and © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL).
