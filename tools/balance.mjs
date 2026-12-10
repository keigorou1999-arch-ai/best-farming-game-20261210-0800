// Dev tool: play a whole year with a simple farmer bot through the game's own rule modules
// (no browser) and print the purse each week, to check the lease is reachable but not free.
// The bot spends at most `budget` strength a day, waters what it planted, cuts what is ripe,
// re-sows the best in-season crop it can afford and widens the field while it has strength.
//   node tools/balance.mjs [seed] [tilesPerDayCap]
import { YEAR_DAYS, LEASE_DUE, PLAYER } from '../game/src/config.js';
import { isRainy, seasonIndex } from '../game/src/calendar.js';
import { CROPS } from '../game/src/crops.js';
import { endDay } from '../game/src/day.js';
import { cut, sow, sowProblem, till, water } from '../game/src/farm.js';
import { loadCrate } from '../game/src/economy.js';
import { createGame } from '../game/src/state.js';

const seed = Number(process.argv[2] ?? 3);
const cap = Number(process.argv[3] ?? 40);
const game = createGame(seed);
const fieldTiles = game.farm.tiles.filter((t) => t.ground === 'field');

function bestCrop(day) {
  const s = seasonIndex(day);
  // A crop must be cut by the last day it stays in season (the season ends with day 7, 14, 21 or 28).
  const lastDay = (c) => {
    let d = day;
    while (d < YEAR_DAYS && CROPS[c].seasons.includes(seasonIndex(d + 1))) d += 1;
    return d;
  };
  const options = ['flax', 'kale', 'beet', 'barley'].filter((c) => CROPS[c].seasons.includes(s) && day + CROPS[c].days <= lastDay(c));
  return options[0] ?? null;
}

for (let day = 1; day <= YEAR_DAYS; day += 1) {
  let strength = PLAYER.energy;
  let acts = 0;
  const rain = isRainy(game.day, game.seed);
  for (const tile of fieldTiles) {
    if (acts >= cap) break;
    if (tile.plant && !tile.plant.dead && tile.plant.growth >= CROPS[tile.plant.type].days) {
      const got = cut(tile);
      if (got?.type) game.store[got.type] = (game.store[got.type] ?? 0) + got.count;
      strength -= 1;
      acts += 1;
    } else if (tile.plant?.dead) {
      cut(tile);
      strength -= 1;
    }
    if (tile.tilled && tile.plant === null) {
      const crop = bestCrop(game.day);
      if (crop && game.coins >= CROPS[crop].seedCost && sowProblem(tile, crop, seasonIndex(game.day)) === null) {
        game.coins -= CROPS[crop].seedCost;
        sow(tile, crop);
      }
    }
    if (tile.plant && !rain && strength >= 2 && water(tile)) {
      strength -= 2;
      acts += 1;
    }
  }
  // Widen the field with what strength is left, if a seed can be afforded for it.
  for (const tile of fieldTiles) {
    if (strength < 5 || acts >= cap) break;
    if (!tile.tilled && game.coins >= 30) {
      till(tile);
      strength -= 3;
      acts += 1;
    }
  }
  loadCrate(game);
  endDay(game);
  if (process.env.TRACE) console.log(day, game.coins, fieldTiles.filter((t) => t.plant).map((t) => `${t.plant.type[0]}${t.plant.growth}${t.plant.dead ? "x" : ""}`).join(" "));
  if (day % 7 === 0 || day === YEAR_DAYS) console.log(`day ${day}: coins ${game.over ? game.over.coins : game.coins}${game.over ? ` lease ${game.over.paid ? 'PAID' : 'UNPAID'} (${LEASE_DUE})` : ''}`);
}
