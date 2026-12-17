# Mensa Meetup

Open **Life** with **U** and choose **Mensa Meetup**. The planner uses actual Munich time even if the simulator is set to a different season or the browser is in a different time zone. Choose a weekday in the next 14 calendar days, an upcoming quarter-hour from 11:00 to 14:00, and the Mensa foyer staircase, the upstairs dining hall or the north U6 entrance. These are suggested meeting times. Check holiday closures, kitchen hours and availability separately.

## An invitation

1. Pick a dish or leave the choice open. The ticket shows the meeting point from the same view as the guide.
2. **Copy invite** includes meetup details, a code and, when hosted, the current page with a fresh `?skip=1&meet=…` link. The share action leaves out other parameters, including private room IDs. On a local file the code replaces the link. If the clipboard is unavailable, the text can be selected manually.
3. Friends can follow the link or paste the code under **Have a meetup code?**. Edited plans become new invitations. **Accept & save** keeps the plan on this device. Use **Unsave** to remove it. Only one plan is saved at a time. **Calendar** downloads a 45-minute iCalendar event encoded in UTC.
4. **Meet here in game** travels to the selected guide stop. Share the same multiplayer room separately if you want to see one another. Saving an invitation does not send an RSVP, book a table or confirm that the kitchen is open.

## Data

Opening the planner requests [TUM-Dev eat-api](https://github.com/TUM-Dev/eat-api) for `mensa-garching`. The client uses its German weekly JSON feed, for example [week 51 of 2026](https://tum-dev.github.io/eat-api/mensa-garching/2026/51.json). Only an exact date match is displayed. The source link and local fetch time appear with the menu. Prices follow the student tier, including dishes that combine a fixed charge and a weight-based component. Check ingredients and allergens on site.

The remote request omits credentials and the referrer. The invitation includes a short dish fingerprint, not arbitrary dish text. If a dish vanishes from the menu, a friend can still see the time and place. A failed request can fall back to the last week fetched on this device for up to 24 hours, labelled with its retrieval time. Without matching data, plan the meetup without a dish and retry later. The same safeguards apply to the single-file build. Storage, network and clipboard access remain optional.

For deployments using a Content Security Policy, add `https://tum-dev.github.io` to the approved `connect-src` list to enable fresh menus. A link on localhost is only reachable on that machine. Use the short code for sharing test sessions elsewhere.

## Checks

Run `node tools/check/mensa.mjs` to exercise local dates, ISO week rollover, DST, deadlines, menu normalization, prices, invite parsing, link isolation, and calendar generation. For an end-to-end check, open an invitation in a second browser profile, accept it, verify the saved date and stop on reopening, then choose **Meet here in game**.
