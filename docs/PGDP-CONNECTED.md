# PGdP Connected

Open **Life → PGdP Connected** (U) and follow the directions to laptop 1-6-1 in the MI Rechnerhalle. Press **E** to open the practice exam. You can also use **Story → PGdP** (L) or `?visit=pgdp` for another attempt.

The starter method subtracts the number of students from the number of seats. Registration for a simulated lecture in MW 2001 has reached 921 bookings for 894 places. The starter shows −27 free seats. The goal is to fix the method so that it reports zero whenever the room is full or overbooked.

1. Try **Run examples** to see a smaller case that exhibits the same bug. The prompt, hint and supported Java subset are available on the laptop.
2. **Submit** checks the ten practice cases, then runs your solution against a short sequence of simulated bookings. A failed submission leaves any earlier successful version in place.
3. Choose **See MW 2001** after passing. From the front row, watch the monitor on the right of the lecture screen. Bookings change every five seconds of play. Press **E** to stand up and release your own place. The number also changes if you take your seat again and the room has space.
4. You can instead return to the lab. Once linked, **Life → PGdP Connected** takes you straight to the display. For the usual walk down the aisle, use the lift on Faculty Street.

The [room model](buildings/mw2001.md) contains 894 seats. Both the monitor and its reservation data are fictional. The same display is visible before a successful submission, with the faulty starter output. All execution happens locally in the bounded [Java subset](ACTIVITIES.md). The simulator stores only the numeric outputs for the six booking levels with and without your seat, plus the existing exam completion mark. Neither code nor booking data is sent to another player. With storage disabled the link lasts until reload.

Run `node tools/check/connected.mjs` to test the seating cases, persistence, invalid answers, runtime errors and disabled storage. The existing `node tools/check/javaExercise.mjs` checks the Java subset. Use `node tools/check/autumn.mjs --pgdp` with the development server and Chromium to exercise the in-game route.
