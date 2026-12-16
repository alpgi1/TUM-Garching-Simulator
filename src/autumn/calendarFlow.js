// Local civil days, not instants. Source notes and modelling assumptions are
// in docs/buildings/public-routes.md. Ranges include both dates.
const terms = [
  ['2026-01-07', '2026-02-06'],
  ['2026-04-13', '2026-07-17'],
  ['2026-10-12', '2027-02-05'],
  ['2027-04-12', '2027-07-16'],
  ['2027-10-18', '2028-02-11'],
  ['2028-04-24', '2028-07-28'],
];
const breaks = [
  ['2026-05-23', '2026-05-26'],
  ['2026-12-24', '2027-01-06'],
  ['2027-05-15', '2027-05-18'],
  ['2027-12-24', '2028-01-06'],
  ['2028-06-03', '2028-06-06'],
];
// The last StuBistro closure includes an extra day after the Christmas break.
const closures = [
  ['2026-12-24', '2027-01-06'],
  ['2027-12-24', '2028-01-07'],
];
const fixedHolidays = new Set(['01-01', '01-06', '05-01', '08-15', '10-03', '11-01', '12-25', '12-26']);
const movableHolidays = new Set([
  '2026-04-03',
  '2026-04-06',
  '2026-05-14',
  '2026-05-25',
  '2026-06-04',
  '2027-03-26',
  '2027-03-29',
  '2027-05-06',
  '2027-05-17',
  '2027-05-27',
  '2028-04-14',
  '2028-04-17',
  '2028-05-25',
  '2028-06-05',
  '2028-06-15',
]);
// Assemblies are 10:00–11:30 in Garching. The central campus starts earlier.
// A partial suspension affects lecture changes, never the kitchen timetable.
const meetings = new Set([
  '2026-04-22',
  '2026-05-12',
  '2026-10-28',
  '2026-11-10',
  '2027-04-28',
  '2027-05-11',
  '2027-11-03',
  '2027-11-16',
  '2028-05-10',
  '2028-05-23',
]);
const dies = new Set(['2026-12-03', '2027-12-02']);
const sustainability = new Set(['2026-04-29', '2028-05-10']);
const welcome = new Set(['2026-10-12', '2027-10-18']);
const within = (date, ranges) => ranges.some(([from, to]) => date >= from && date <= to);

// Called at startup and once per simulated midnight. UTC operations here
// advance the Munich calendar label without applying a second timezone offset.
export function campusDay(weekday, date, offset = 0) {
  if (date && offset) date = new Date(Date.parse(date) + offset * 86400000).toISOString().slice(0, 10);
  weekday = (weekday + offset) % 7;
  const known = !!date && date >= '2026-01-01' && date <= '2028-09-30';
  const holiday = known && (fixedHolidays.has(date.slice(5)) || movableHolidays.has(date));
  const closed = known && within(date, closures);
  const workday = weekday >= 1 && weekday <= 5 && !holiday;
  // Undated clocks (including timing fixtures) retain the teaching-week model.
  const term = !known || (within(date, terms) && !within(date, breaks));
  const lunchEnd = !workday || closed ? 0 : weekday === 5 || !term ? 14 : 15;
  return { date, weekday, known, holiday, closed, workday, term, lunchEnd };
}

export function servingLunch(seconds, weekday, date) {
  return lunchHour(campusDay(weekday, date, Math.floor(seconds / 86400)), (seconds / 3600) % 24);
}

export function lunchHour(day, hour) {
  return hour >= 10.75 && hour < day.lunchEnd;
}

// 0 during cancelled teaching and 1 on normal teaching days. Welcome@TUM
// excuses first-years only, so some lectures still exchange students.
export function lectureActivity(day, hour) {
  if (!day.workday || !day.term) return 0;
  if (meetings.has(day.date) && hour >= 10 && hour < 11.5) return 0;
  if (dies.has(day.date) && hour >= 10 && hour < 13) return 0;
  if (sustainability.has(day.date) && hour >= 12) return 0;
  return welcome.has(day.date) && hour >= 15 ? 0.75 : 1;
}

// The station audio and animated platform share their own train clock.
// Scale its passenger pulses using the winter MVG headway pattern. These
// are game headcounts, not passenger measurements or exact departure times.
export function waveSize(day, slotStart) {
  const h = (slotStart / 3600) % 24;
  if (h >= 1 && h < 5) return 0;
  if (h < 6 || h >= 23) return 2;
  if (!day.workday || (day.closed && !day.term)) return 5;
  if (h >= 20) return 6;
  if (!day.term) return 10;
  if ((h >= 7 && h < 9 + 20 / 60) || (h >= 16 + 50 / 60 && h < 19 + 10 / 60)) return 22;
  return 16;
}

// Overlapping comfortable speeds. Synthetic age bands use the existing
// serial and speed draw, independent of avatar, clothing and route choices.
export function gaitProfile(serial, draw) {
  const band = (serial * 37 + 7) % 100;
  const ageBand = band < 75 ? '20–39' : band < 94 ? '40–59' : '60–79';
  const mean = band < 75 ? 1.36 : band < 94 ? 1.39 : 1.29;
  return { ageBand, speed: mean + (draw - 0.5) * 0.6 };
}

// Fixed groups are chosen once when furnishing the scene. The same seat
// stays occupied throughout a session even if time crosses a threshold.
// Dining is handled separately, so a tray never loses its owner.
export function campusCast(person, clock) {
  if (!person) return null;
  const day = campusDay(clock.weekday, clock.date);
  const h = clock.seconds / 3600;
  let density = day.holiday || (day.closed && !day.term) ? 0.16 : !day.workday ? 0.36 : !day.term ? 0.61 : 1;
  if (h < 6.5 || h >= 22) density *= 0.08;
  else if (h < 8 || h >= 19) density *= 0.52;
  if (density === 1) return person;
  return (kit, id, x, y, z, ...args) => {
    // Hash the pose and seat, independent of the order groups are built.
    let key =
      Math.imul(Math.round(x * 100), 73856093) ^
      Math.imul(Math.round(z * 100), 19349663) ^
      Math.imul(Math.round(y * 100), 83492791) ^
      id;
    key = Math.imul(key ^ (key >>> 16), 0x45d9f3b);
    if (((key ^ (key >>> 16)) >>> 0) / 4294967296 < density) person(kit, id, x, y, z, ...args);
  };
}
