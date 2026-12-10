// The land itself: a grid of tiles from the yard down to the sea, and what can be done to
// each one (till, water, sow, cut, reclaim). Ground kinds: yard, path, field (tillable,
// behind the dyke), dyke, marsh (tillable saltings, open to the tide), sea.
import { COLS, DUCK_RUN, DYKE_STEPS, PLACES, ROWS, ROW_FIELD_TOP, ROW_PATH, ROW_SEA } from './config.js';
import { CROPS, growOvernight, isRipe, newPlant } from './crops.js';

function inRect(col, row, rect) {
  return col >= rect.col && col < rect.col + rect.w && row >= rect.row && row < rect.row + rect.h;
}

function groundFor(row, dykeRow) {
  if (row < ROW_PATH) return 'yard';
  if (row === ROW_PATH) return 'path';
  if (row < dykeRow) return 'field';
  if (row === dykeRow) return 'dyke';
  if (row < ROW_SEA) return 'marsh';
  return 'sea';
}

export function createFarm() {
  const dykeRow = DYKE_STEPS[0];
  const tiles = [];
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      tiles.push({ col, row, ground: groundFor(row, dykeRow), tilled: false, wet: false, plant: null, salt: 0 });
    }
  }
  // The duck run is fenced grass, not field.
  for (const tile of tiles) if (inRect(tile.col, tile.row, DUCK_RUN)) tile.ground = 'yard';
  return { tiles, dykeLevel: 0, dykeRow };
}

export function tileAt(farm, col, row) {
  if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return null;
  return farm.tiles[row * COLS + col];
}

/** The fixed place (house, well, crate, barn, pond) standing on a tile, if any. */
export function placeAt(col, row) {
  for (const [name, rect] of Object.entries(PLACES)) if (inRect(col, row, rect)) return name;
  return null;
}

export function isBlocked(farm, col, row) {
  const tile = tileAt(farm, col, row);
  if (tile === null || tile.ground === 'sea') return true;
  const place = placeAt(col, row);
  return place !== null;
}

export function isDuckRun(col, row) {
  return inRect(col, row, DUCK_RUN);
}

export function canTill(tile) {
  return tile !== null && !tile.tilled && (tile.ground === 'field' || tile.ground === 'marsh') && !placeAt(tile.col, tile.row);
}

export function till(tile) {
  if (!canTill(tile)) return false;
  tile.tilled = true;
  return true;
}

export function water(tile) {
  if (tile === null || !tile.tilled || tile.wet) return false;
  tile.wet = true;
  return true;
}

/** Why a seed cannot go in this tile, or null when it can. */
export function sowProblem(tile, type, season) {
  if (tile === null || !tile.tilled) return 'Till the ground first';
  if (tile.plant !== null) return 'Something is growing there';
  const def = CROPS[type];
  if (!def.seasons.includes(season)) return `${def.name} will not take in this season`;
  if (def.salt === 'needs' && tile.ground !== 'marsh') return 'Samphire wants the saltings, below the dyke';
  return null;
}

export function sow(tile, type) {
  tile.plant = newPlant(type);
}

/** Cut a ripe crop (or clear a dead one). Returns { type, count } of what came up, or null. */
export function cut(tile) {
  if (tile === null || tile.plant === null) return null;
  const plant = tile.plant;
  if (plant.dead) {
    tile.plant = null;
    return { type: null, count: 0 };
  }
  if (!isRipe(plant)) return null;
  const def = CROPS[plant.type];
  if (def.regrow > 0) plant.growth = def.days - def.regrow;
  else tile.plant = null;
  return { type: plant.type, count: def.yield };
}

/** Is this tile open to the sea, and does tonight's tide reach it? */
export function floodsAt(farm, row, reachRow) {
  return row > farm.dykeRow && row < ROW_SEA && row >= reachRow;
}

/**
 * The night: rain wets every tilled tile, the tide floods the rows it reaches, then every plant
 * takes its night (crops.growOvernight) and the soil dries for morning. Out-of-season crops
 * wither when `seasonTurns`. Returns counts for the morning report.
 */
export function passNight(farm, { reachRow, rain, seasonTurns, nextSeason }) {
  const report = { grew: 0, ripe: 0, burnt: 0, withered: 0, flooded: 0 };
  for (const tile of farm.tiles) {
    const flooded = floodsAt(farm, tile.row, reachRow);
    if (flooded) report.flooded += 1;
    if (tile.plant !== null) {
      const result = growOvernight(tile.plant, tile.wet || rain, flooded);
      if (result === 'grew') report.grew += 1;
      else if (result === 'burnt') report.burnt += 1;
      if (result === 'ripe' || (result === 'grew' && isRipe(tile.plant))) report.ripe += 1;
      if (seasonTurns && !tile.plant.dead && !CROPS[tile.plant.type].seasons.includes(nextSeason)) {
        tile.plant.dead = 'season';
        report.withered += 1;
      }
    }
    tile.salt = flooded ? 2 : Math.max(0, tile.salt - 1);
    tile.wet = false;
  }
  return report;
}

/** Raise the next dyke: the old bank and the saltings behind the new one become field. */
export function reclaim(farm) {
  const next = DYKE_STEPS[farm.dykeLevel + 1];
  if (next === undefined) return false;
  for (const tile of farm.tiles) {
    if (tile.row >= farm.dykeRow && tile.row < next) {
      if (tile.ground === 'dyke') {
        tile.tilled = false;
        tile.plant = null;
      }
      tile.ground = 'field';
    } else if (tile.row === next) {
      tile.ground = 'dyke';
      tile.tilled = false;
      tile.wet = false;
      tile.plant = null;
    }
  }
  farm.dykeLevel += 1;
  farm.dykeRow = next;
  return true;
}

export function fieldRows() {
  return { top: ROW_FIELD_TOP };
}

export function countPlants(farm) {
  let growing = 0;
  let ripe = 0;
  for (const tile of farm.tiles) {
    if (tile.plant === null || tile.plant.dead) continue;
    if (isRipe(tile.plant)) ripe += 1;
    else growing += 1;
  }
  return { growing, ripe };
}
