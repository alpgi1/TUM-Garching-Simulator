# After class

Open **L** or choose **After class** in **H**. Start either game on foot. Open L again to pause, end the game or switch to the other one. Placing the player in another location cancels the game. The two personal bests use the browser's local storage when it is available. There is no account, upload or leaderboard.

## The 8 am dash

Run from the U6 approach across the square and through the open MW doors. Follow the arrow and gold ground rings in order. Move with WASD, turn by dragging and hold Shift to run. The clock starts at 07:59:30 and allows 30 simulation seconds. No need to change the sunlight or system clock. Swinging and riding end the run.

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
