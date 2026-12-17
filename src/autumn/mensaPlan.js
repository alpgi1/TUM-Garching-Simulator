// Invitations contain an allow-listed stop and a dish fingerprint, never user
// text. The recipient resolves the choice against that day's published menu.
export const meetingPoints = {
  stairs: 'Mensa foyer · main staircase',
  mensa: 'Mensa upstairs · dining hall',
  u6: 'U6 · north entrance',
};
const dayMs = 86400000;
const pad = (n) => String(n).padStart(2, '0');
const local = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Berlin',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hourCycle: 'h23',
  hour: '2-digit',
  minute: '2-digit',
});
export function munich(now = new Date()) {
  const values = Object.fromEntries(local.formatToParts(now).map(({ type, value }) => [type, value]));
  return { date: values.year + '-' + values.month + '-' + values.day, time: values.hour + ':' + values.minute };
}

export function lunchDays(now = munich()) {
  const days = [];
  for (let i = 0; i < 14; i++) {
    const d = new Date(Date.parse(now.date) + i * dayMs);
    if (d.getUTCDay() % 6 && (i || now.time < '14:00')) days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

export function lunchTimes(date, now = munich()) {
  return Array.from({ length: 13 }, (_, i) => 11 + Math.floor(i / 4) + ':' + pad((i % 4) * 15)).filter(
    (time) => date > now.date || (date === now.date && time > now.time),
  );
}

export function menuURL(date) {
  // ISO weeks belong to the year of their Thursday, including at New Year.
  const day = new Date(date);
  day.setUTCDate(day.getUTCDate() + 4 - (day.getUTCDay() || 7));
  const year = day.getUTCFullYear();
  const week = 1 + Math.floor((day - Date.UTC(year, 0, 1)) / (7 * dayMs));
  return 'https://tum-dev.github.io/eat-api/mensa-garching/' + year + '/' + pad(week) + '.json';
}

function dishKey(name) {
  let key = 2166136261;
  for (let i = 0; i < name.length; i++) key = Math.imul(key ^ name.charCodeAt(i), 16777619);
  return (key >>> 0).toString(16).padStart(8, '0');
}

function studentPrice(prices) {
  const { base_price: base, price_per_unit: rate, unit } = prices?.students ?? {};
  const euro = (n) => '€' + n.toFixed(2);
  if (!Number.isFinite(base) || base < 0 || !Number.isFinite(rate) || rate < 0) return '';
  if (rate && !['100g', 'kg', 'piece'].includes(unit)) return '';
  return [base && euro(base), rate && euro(rate) + '/' + unit].filter(Boolean).join(' + ');
}

export function dayMenu(data, date) {
  if (!Array.isArray(data?.days)) throw Error('Invalid menu');
  const list = data.days.find((d) => d?.date === date)?.dishes;
  if (!Array.isArray(list)) return [];
  const dishes = new Map();
  for (const dish of list.slice(0, 60)) {
    if (typeof dish?.name !== 'string') continue;
    const name = dish.name.replace(/\s+/g, ' ').trim().slice(0, 220);
    if (!name) continue;
    const key = dishKey(name);
    const labels = Array.isArray(dish.labels) ? dish.labels : [];
    const food = labels.includes('VEGAN') ? 'Vegan' : labels.includes('VEGETARIAN') ? 'Vegetarian' : '';
    dishes.set(key, { name, key, food, price: studentPrice(dish.prices) });
  }
  return [...dishes.values()];
}

export function encodeMeeting({ date, time, stop, dish }) {
  return [date, time.replace(':', ''), stop, dish || 'any'].join('.');
}

export function readMeeting(code, now = munich()) {
  if (typeof code !== 'string' || code.length > 40) return null;
  const fields = code.split('.');
  if (fields.length !== 4) return null;
  const [date, hhmm, stop, dish] = fields;
  const time = hhmm.slice(0, 2) + ':' + hhmm.slice(2);
  if (!Object.hasOwn(meetingPoints, stop) || !/^(?:any|[0-9a-f]{8})$/.test(dish)) return null;
  if (!lunchDays(now).includes(date) || !lunchTimes(date, now).includes(time)) return null;
  return { date, time, stop, dish };
}

export function meetLink(base, code) {
  const url = new URL(base);
  if (!['http:', 'https:'].includes(url.protocol)) return '';
  url.search = '';
  url.hash = '';
  url.searchParams.set('skip', '1');
  url.searchParams.set('meet', code);
  return url.href;
}

export function calendar(plan, now = new Date()) {
  // Noon is unambiguous in Berlin. Convert to UTC so foreign calendars display
  // the correct local time even across the summer/winter clock change.
  const approx = Date.parse(plan.date + 'T' + plan.time + ':00Z');
  const localTime = munich(new Date(approx));
  const start = 2 * approx - Date.parse(localTime.date + 'T' + localTime.time + ':00Z');
  const stamp = (date) => new Date(date).toISOString().slice(0, 19).replace(/[-:]/g, '') + 'Z';
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Garching Simulator//Mensa Meetup//EN',
    'BEGIN:VEVENT',
    'UID:' + encodeMeeting(plan) + '@garching.invalid',
    'DTSTAMP:' + stamp(now),
    'DTSTART:' + stamp(start),
    'DTEND:' + stamp(start + 45 * 60 * 1000),
    'SUMMARY:Mensa Meetup · Garching',
    'LOCATION:' + meetingPoints[plan.stop] + ' · Garching',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}
