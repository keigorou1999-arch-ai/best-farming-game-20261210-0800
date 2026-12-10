// The day loop: the clock runs from 06:00 to midnight; sleeping (or midnight) ends the day and
// runs the night in order — sell the crate, the tide and rain on the fields, the animals — then
// opens the next morning, or the Dyke Reeve's reckoning after day 28.
import { DAY_END, DAY_START, LEASE_DUE, MINUTES_PER_SECOND, PLAYER, ROW_SEA, YEAR_DAYS } from './config.js';
import { highWaterRow, highWaterTime, isLastDayOfSeason, isRainy, seasonIndex, tideLabel } from './calendar.js';
import { passNight } from './farm.js';
import { animalsNight } from './animals.js';
import { sellCrate } from './economy.js';
import { canCapacity } from './state.js';

/** Run the clock; returns true when midnight has come. */
export function tickClock(game, dt) {
  game.minutes = Math.min(DAY_END, game.minutes + dt * MINUTES_PER_SECOND);
  return game.minutes >= DAY_END;
}

/** Where the sea stands now, as a row (fractional): ROW_SEA + 0.7 at low water, the day's reach at high water. */
export function tideRowNow(game) {
  const high = highWaterRow(game.day, game.seed);
  const low = ROW_SEA + 0.7;
  const period = 12.42 * 60;
  const phase = (2 * Math.PI * (game.minutes - highWaterTime(game.day, game.seed))) / period;
  const f = (Math.cos(phase) + 1) / 2;
  return low + (high - low) * f;
}

/** End the day. Returns the morning report the night screen shows. */
export function endDay(game) {
  const day = game.day;
  const reachRow = highWaterRow(day, game.seed);
  const rain = isRainy(day, game.seed);
  const seasonTurns = isLastDayOfSeason(day) && day < YEAR_DAYS;
  const sale = sellCrate(game);
  const fields = passNight(game.farm, { reachRow, rain, seasonTurns, nextSeason: seasonIndex(day + 1) });
  game.stats.burnt += fields.burnt;
  const animals = animalsNight(game.animals, game.store, game.rng);

  const report = {
    day,
    tide: tideLabel(day, game.seed),
    reachRow,
    rain,
    sale,
    fields,
    animals,
    seasonTurns,
    lateNight: game.minutes >= DAY_END,
  };

  if (day >= YEAR_DAYS) {
    const paid = game.coins >= LEASE_DUE;
    if (paid) game.coins -= LEASE_DUE;
    game.over = { paid, coins: game.coins, stats: { ...game.stats } };
    report.final = game.over;
    return report;
  }

  game.day = day + 1;
  game.minutes = DAY_START;
  // Midnight in the fields costs the morning's strength.
  game.player.energy = report.lateNight ? Math.round(PLAYER.energy * 0.7) : PLAYER.energy;
  game.player.swing = null;
  if (isRainy(game.day, game.seed)) game.can = canCapacity(game);
  return report;
}
