// The five crops of the saltmarsh and the rules of how they grow. A crop grows one day for
// each night it went to bed watered; how it takes a flood of sea water is its salt habit:
// 'dies' (burnt by salt), 'hardy' (shrugs it off) or 'needs' (grows only on flooded nights).
import { SEASONS } from './config.js';

export const CROP_IDS = ['barley', 'beet', 'samphire', 'kale', 'flax'];

export const CROPS = {
  barley: {
    name: 'Barley', seedCost: 6, price: 13, days: 4, yield: 2, regrow: 0,
    seasons: [0, 1, 2], salt: 'dies', note: 'Quick, cheap; feeds ducks',
  },
  beet: {
    name: 'Sea Beet', seedCost: 12, price: 36, days: 5, yield: 1, regrow: 0,
    seasons: [0, 1, 2, 3], salt: 'hardy', note: 'Takes a flood, any season',
  },
  samphire: {
    name: 'Samphire', seedCost: 15, price: 15, days: 3, yield: 2, regrow: 2,
    seasons: [1, 2], salt: 'needs', note: 'Saltings only; grows on flood nights',
  },
  kale: {
    name: 'Kale', seedCost: 20, price: 62, days: 6, yield: 1, regrow: 0,
    seasons: [2, 3], salt: 'dies', note: 'Frost-hardy, slow',
  },
  flax: {
    name: 'Flax', seedCost: 26, price: 88, days: 7, yield: 1, regrow: 0,
    seasons: [0, 1], salt: 'dies', note: 'Dear; Thaw and Bloom only',
  },
};

/** The harvest goods beyond crops, sold the same way. */
export const GOODS = {
  egg: { name: 'Duck egg', price: 14 },
  wool: { name: 'Fleece', price: 58 },
};

/** Growth stages: 0 seed, 1 shoot, 2 leaf, 3 bud, 4 ripe. */
export const STAGE_NAMES = ['seed', 'shoot', 'leaf', 'bud', 'ripe'];

export function stageOf(plant) {
  if (plant.dead) return 0;
  const def = CROPS[plant.type];
  if (plant.growth >= def.days) return 4;
  return Math.min(3, Math.floor((plant.growth / def.days) * 4));
}

export function isRipe(plant) {
  return !plant.dead && plant.growth >= CROPS[plant.type].days;
}

export function inSeason(type, seasonIndex) {
  return CROPS[type].seasons.includes(seasonIndex);
}

export function seasonList(type) {
  return CROPS[type].seasons.map((s) => SEASONS[s]).join(', ');
}

/**
 * One night for one plant. `watered` is fresh water (can or rain), `flooded` is sea water from
 * tonight's high tide. Returns what happened: 'grew', 'burnt', 'idle' or 'ripe'.
 */
export function growOvernight(plant, watered, flooded) {
  if (plant.dead) return 'idle';
  const def = CROPS[plant.type];
  if (flooded && def.salt === 'dies') {
    plant.dead = 'salt';
    return 'burnt';
  }
  if (isRipe(plant)) return 'ripe';
  const feeds = def.salt === 'needs' ? flooded : watered || (flooded && def.salt === 'hardy');
  if (!feeds) return 'idle';
  plant.growth += 1;
  return isRipe(plant) ? 'ripe' : 'grew';
}

/**
 * The last day a crop sown on `day` can still be cut before its seasons run out (the season
 * turns at the night of day 7, 14, 21, 28), and whether `days` watered nights fit before it.
 */
export function seasonRoom(type, day, seasonOf, yearDays) {
  let last = day;
  while (last < yearDays && CROPS[type].seasons.includes(seasonOf(last + 1))) last += 1;
  return { last, fits: day + CROPS[type].days <= last };
}

export function newPlant(type) {
  return { type, growth: 0, dead: null };
}
