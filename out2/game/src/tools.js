// What each tool does where it lands: the hoe tills, the can waters (or fills at the well),
// the seed bag sows, the sickle cuts ripe crops and shears full fleeces. Each use returns a
// result the caller turns into words, sound and sparks.
import { TILE, YEAR_DAYS } from './config.js';
import { seasonIndex } from './calendar.js';
import { CROPS, seasonRoom } from './crops.js';
import { canTill, cut, placeAt, sow, sowProblem, tileAt, till, water } from './farm.js';
import { sheepToShear } from './animals.js';
import { canCapacity } from './state.js';

export const TOOLS = [
  { id: 'hoe', key: '1', name: 'Hoe', energy: 3 },
  { id: 'can', key: '2', name: 'Can', energy: 2 },
  { id: 'seed', key: '3', name: 'Seed bag', energy: 0 },
  { id: 'sickle', key: '4', name: 'Sickle', energy: 1 },
];

export function toolById(id) {
  return TOOLS.find((tool) => tool.id === id);
}

/** The tiles a swing covers: the aimed one, and with an upgraded tool the two beside it across the swing. */
function swept(game, col, row, wide, face) {
  const tiles = [tileAt(game.farm, col, row)];
  if (wide) {
    const across = Math.abs(face.x) > Math.abs(face.y) ? { c: 0, r: 1 } : { c: 1, r: 0 };
    tiles.push(tileAt(game.farm, col - across.c, row - across.r), tileAt(game.farm, col + across.c, row + across.r));
  }
  return tiles.filter((tile) => tile !== null);
}

/**
 * Apply `toolId` at tile (col, row). Returns { ok, text, fx, tiles } where fx names the effect
 * ('dirt', 'splash', 'sow', 'cut', 'fill', 'shear', 'none').
 */
export function useTool(game, toolId, col, row) {
  const tool = toolById(toolId);
  const player = game.player;
  if (player.energy < tool.energy) return { ok: false, text: 'Too tired. Sleep (Z) to get your strength back.', fx: 'none' };

  if (toolId === 'hoe') {
    const tiles = swept(game, col, row, game.tools.hoe > 1, player.face).filter(canTill);
    if (tiles.length === 0) {
      const tile = tileAt(game.farm, col, row);
      return { ok: false, text: tile?.tilled ? 'Already tilled' : 'The hoe bites only field and saltings', fx: 'thud' };
    }
    for (const tile of tiles) till(tile);
    game.stats.tilled += tiles.length;
    player.energy -= tool.energy;
    return { ok: true, text: null, fx: 'dirt', tiles };
  }

  if (toolId === 'can') {
    if (placeAt(col, row) === 'well') {
      game.can = canCapacity(game);
      return { ok: true, text: `Can filled (${game.can})`, fx: 'fill' };
    }
    if (game.can <= 0) return { ok: false, text: 'The can is empty: fill it at the well', fx: 'none' };
    const tiles = swept(game, col, row, game.tools.can > 1, player.face).filter((tile) => water(tile));
    if (tiles.length === 0) return { ok: false, text: 'Nothing here wants water', fx: 'none' };
    game.can -= 1;
    player.energy -= tool.energy;
    return { ok: true, text: null, fx: 'splash', tiles };
  }

  if (toolId === 'seed') {
    const type = game.seedType;
    if ((game.seeds[type] ?? 0) <= 0) return { ok: false, text: `No ${CROPS[type].name} seed left: buy more (B)`, fx: 'none' };
    const tile = tileAt(game.farm, col, row);
    const problem = sowProblem(tile, type, seasonIndex(game.day));
    if (problem !== null) return { ok: false, text: problem, fx: 'none' };
    sow(tile, type);
    game.seeds[type] -= 1;
    const room = seasonRoom(type, game.day, seasonIndex, YEAR_DAYS);
    const warning = room.fits ? null : `Risky: ${CROPS[type].name} needs ${CROPS[type].days} nights, its season ends after Day ${room.last}`;
    return { ok: true, text: null, warning, fx: 'sow', tiles: [tile] };
  }

  // The sickle: a full fleece near the aim first, then the crop on the tile.
  const sheep = sheepToShear(game.animals, (col + 0.5) * TILE, (row + 0.5) * TILE, TILE * 0.9);
  if (sheep !== null) {
    sheep.fleece = 0;
    game.store.wool = (game.store.wool ?? 0) + 1;
    player.energy -= tool.energy;
    return { ok: true, text: '+1 Fleece', fx: 'shear' };
  }
  const tile = tileAt(game.farm, col, row);
  const got = cut(tile);
  if (got === null) return { ok: false, text: tile?.plant ? 'Not ripe yet' : 'Nothing to cut', fx: 'none' };
  player.energy -= tool.energy;
  if (got.type === null) return { ok: true, text: 'Cleared', fx: 'cut', tiles: [tile] };
  game.store[got.type] = (game.store[got.type] ?? 0) + got.count;
  game.stats.harvested += got.count;
  return { ok: true, text: `+${got.count} ${CROPS[got.type].name}`, fx: 'cut', tiles: [tile] };
}
