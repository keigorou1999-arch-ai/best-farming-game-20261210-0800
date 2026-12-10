// Money: the merchant's list (seed and upgrades), the shipping crate that is sold each night,
// and the lease owed to the Dyke Reeve at the year's end.
import { LEASE_DUE } from './config.js';
import { CROPS, CROP_IDS, GOODS } from './crops.js';

/** Everything the merchant sells, in the order the shop lists it. */
export const SHOP = [
  ...CROP_IDS.map((id) => ({ id: `seed:${id}`, kind: 'seed', crop: id, name: `${CROPS[id].name} seed, packet of 5`, cost: CROPS[id].seedCost * 5, pack: 5 })),
  { id: 'can', kind: 'tool', name: 'Copper can', cost: 220, text: 'Waters three tiles a pour, holds 40' },
  { id: 'hoe', kind: 'tool', name: 'Broad hoe', cost: 180, text: 'Tills three tiles a swing' },
  { id: 'duck', kind: 'animal', name: 'Duck', cost: 60, text: 'Eats 1 barley, lays 1 egg a day', max: 4 },
  { id: 'sheep', kind: 'animal', name: 'Marsh sheep', cost: 140, text: 'Grazes saltings, fleece every 3 days', max: 3 },
  { id: 'dyke', kind: 'land', name: 'Raise a new dyke', cost: 450, text: 'Reclaims the saltings behind it as field', max: 2 },
];

export function priceOf(type) {
  return CROPS[type]?.price ?? GOODS[type]?.price ?? 0;
}

export function nameOf(type) {
  return CROPS[type]?.name ?? GOODS[type]?.name ?? type;
}

/** The cost of a shop line now: the second dyke costs more than the first. */
export function costOf(item, game) {
  if (item.id === 'dyke') return game.farm.dykeLevel === 0 ? 450 : 650;
  return item.cost;
}

/** Why the line cannot be bought now, or null. */
export function buyProblem(item, game) {
  const cost = costOf(item, game);
  if (item.id === 'can' && game.tools.can > 1) return 'Owned';
  if (item.id === 'hoe' && game.tools.hoe > 1) return 'Owned';
  if (item.id === 'duck' && game.animals.ducks.length >= item.max) return 'Run is full';
  if (item.id === 'sheep' && game.animals.sheep.length >= item.max) return 'Flock is full';
  if (item.id === 'dyke' && game.farm.dykeLevel >= item.max) return 'No more saltings to take';
  if (game.coins < cost) return `Need ${cost - game.coins} more`;
  return null;
}

/** Take the coins; the caller applies what was bought. */
export function pay(game, item) {
  const cost = costOf(item, game);
  game.coins -= cost;
  game.stats.spent += cost;
  return cost;
}

/** Move every harvested good from the store into the crate; returns how many. Barley kept back for the ducks stays. */
export function loadCrate(game) {
  let moved = 0;
  for (const [type, count] of Object.entries(game.store)) {
    const keep = type === 'barley' ? Math.min(count, game.animals.ducks.length) : 0;
    const send = count - keep;
    if (send <= 0) continue;
    game.crate[type] = (game.crate[type] ?? 0) + send;
    game.store[type] = keep;
    moved += send;
  }
  return moved;
}

/** The night's sale of the crate. Returns the lines sold and the total. */
export function sellCrate(game) {
  const lines = [];
  let total = 0;
  for (const [type, count] of Object.entries(game.crate)) {
    if (count <= 0) continue;
    const value = count * priceOf(type);
    lines.push({ type, count, value });
    total += value;
  }
  game.crate = {};
  game.coins += total;
  game.stats.earned += total;
  return { lines, total };
}

export function crateValue(game) {
  let total = 0;
  for (const [type, count] of Object.entries(game.crate)) total += count * priceOf(type);
  return total;
}

export function leaseLeft(game) {
  return Math.max(0, LEASE_DUE - game.coins);
}
