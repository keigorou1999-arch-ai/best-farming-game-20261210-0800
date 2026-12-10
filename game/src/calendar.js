// The almanac: which day and season it is, how high tonight's tide climbs the shore, when it
// peaks, and whether it rains. Every answer is fixed by the farm's seed, so the almanac can
// print the next fortnight and it will come true.
import { DAYS_PER_SEASON, LUNAR_DAYS, ROW_SEA, SEASONS, YEAR_DAYS } from './config.js';
import { hash01 } from './random.js';

export function seasonIndex(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function seasonName(day) {
  return SEASONS[seasonIndex(day)];
}

/** Day within its season, 1 to 7. */
export function seasonDay(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function isLastDayOfSeason(day) {
  return day % DAYS_PER_SEASON === 0;
}

/** Moon age in days through a 28-day month: 0 new moon, 14 full moon; both bring spring tides. */
export function moonAge(day, seed) {
  return (day + 2 + (seed % 3)) % (LUNAR_DAYS * 2);
}

/** 0 at neap (the quarter moons), 1 at spring (new and full moon). */
export function tideStrength(day, seed) {
  const age = moonAge(day, seed) % LUNAR_DAYS;
  return (Math.cos((2 * Math.PI * age) / LUNAR_DAYS) + 1) / 2;
}

/** A storm surge lifts the tide one more row; about one day in nine, never on day 1 or 2. */
export function isSurge(day, seed) {
  return day > 2 && hash01(seed, day, 7) < 0.11;
}

/**
 * The highest row the sea reaches tonight: ROW_SEA - 3 (a spring tide over the whole saltings)
 * up to ROW_SEA (a neap tide that only wets the mud), one row higher in a surge.
 */
export function highWaterRow(day, seed) {
  const climb = Math.round(tideStrength(day, seed) * 3) + (isSurge(day, seed) ? 1 : 0);
  return ROW_SEA - climb;
}

/** Minutes after midnight of the day's high water; it comes about 50 minutes later each day. */
export function highWaterTime(day, seed) {
  return (7 * 60 + ((day * 50 + seed * 17) % (12 * 60))) % (24 * 60);
}

export function isRainy(day, seed) {
  if (day <= 1) return false;
  const chance = [0.3, 0.22, 0.28, 0.18][seasonIndex(day)];
  return hash01(seed, day, 3) < chance;
}

export function tideLabel(day, seed) {
  const s = tideStrength(day, seed);
  if (isSurge(day, seed)) return 'Storm surge';
  if (s > 0.85) return 'Spring tide';
  if (s < 0.2) return 'Neap tide';
  return s > 0.5 ? 'Making tide' : 'Taking-off tide';
}

/** The next `count` days from `day` (fewer at the year's end), as the almanac prints them. */
export function forecast(day, seed, count) {
  const days = [];
  for (let d = day; d < day + count && d <= YEAR_DAYS; d += 1) {
    days.push({
      day: d,
      reach: highWaterRow(d, seed),
      time: highWaterTime(d, seed),
      rain: isRainy(d, seed),
      surge: isSurge(d, seed),
      moon: moonAge(d, seed),
      season: seasonIndex(d),
    });
  }
  return days;
}

export function clockText(minutes) {
  const h = Math.floor(minutes / 60) % 24;
  const m = Math.floor(minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
