// node tools/check/mensa.mjs — deterministic, independent of the menu server.
import assert from 'node:assert/strict';
import {
  menuURL,
  lunchDays,
  lunchTimes,
  munich,
  encodeMeeting,
  readMeeting,
  dayMenu,
  meetLink,
  calendar,
} from '../../src/autumn/mensaPlan.js';

const winter = munich(new Date('2026-12-16T23:10:00Z'));
assert.deepEqual(winter, { date: '2026-12-17', time: '00:10' });
const morning = munich(new Date('2026-07-14T09:10:00Z'));
assert.deepEqual(morning, { date: '2026-07-14', time: '11:10' });
assert.equal(lunchTimes(morning.date, morning)[0], '11:15');
assert.equal(lunchDays({ date: '2026-12-18', time: '14:00' })[0], '2026-12-21');
assert.equal(lunchDays({ date: '2026-12-19', time: '08:00' })[0], '2026-12-21');
assert.match(menuURL('2026-12-17'), /2026\/51\.json$/);
assert.match(menuURL('2027-01-01'), /2026\/53\.json$/);
assert.match(menuURL('2027-01-04'), /2027\/01\.json$/);
assert.match(menuURL('2025-12-29'), /2026\/01\.json$/);

const payload = {
  days: [
    {
      date: winter.date,
      dishes: [
        {
          name: 'Pasta mit Gemüse',
          labels: ['VEGAN', 'VEGETARIAN'],
          prices: { students: { base_price: 0.5, price_per_unit: 0.9, unit: '100g' } },
        },
        { name: 'Pizza', prices: { students: { base_price: 5, price_per_unit: 0, unit: '100g' } } },
        null,
        { name: '' },
      ],
    },
  ],
};
assert.deepEqual(dayMenu(payload, morning.date), []);
assert.throws(() => dayMenu({}, winter.date));
const dishes = dayMenu(payload, winter.date);
assert.equal(dishes.length, 2);
assert.equal(dishes[0].food, 'Vegan');
assert.equal(dishes[0].price, '€0.50 + €0.90/100g');
assert.equal(dishes[1].price, '€5.00');
payload.days[0].dishes.reverse();
assert.equal(dayMenu(payload, winter.date)[1].key, dishes[0].key);

const plan = { date: winter.date, time: '12:30', stop: 'stairs', dish: dishes[0].key };
const code = encodeMeeting(plan);
assert.deepEqual(readMeeting(code, winter), plan);
assert.equal(readMeeting(code, { ...winter, time: '12:30' }), null);
for (const raw of [
  null,
  90,
  code + '.x',
  '2026-12-17.1230.__proto__.any',
  '2026-12-17.1230.u6.<html>',
  '2026-12-18.1158.mensa.any',
  '2026-12-19.1200.u6.any',
  '2030-01-01.1200.stairs.any',
]) {
  assert.equal(readMeeting(raw, winter), null);
}
assert.equal(meetLink('file:///path/to/file.html', code), '');
assert.equal(meetLink('https://example.test/g/?room=private&at=3#info', code), 'https://example.test/g/?skip=1&meet=' + code);
assert.match(calendar(plan), /DTSTART:20261217T113000Z\r\nDTEND:20261217T121500Z/);
assert.match(calendar({ ...plan, date: morning.date }), /DTSTART:20260714T103000Z/);
console.log('Mensa Meetup · dates, local time, menu, invitations, calendar passed');
