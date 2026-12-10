// The whole game in one plain object, how a new farm starts, and how it is saved to and loaded
// from the browser's localStorage each morning.
import { DAY_START, PLAYER, START, TILE } from './config.js';
import { createAnimals } from './animals.js';
import { createFarm } from './farm.js';
import { createRandom } from './random.js';

const SAVE_KEY = 'ebb-acre-save-v1';

export function createPlayer() {
  return {
    x: 7.5 * TILE,
    y: 3.6 * TILE,
    face: { x: 0, y: 1 },
    walk: 0,
    swing: null,
    energy: PLAYER.energy,
  };
}

export function createGame(seed) {
  const game = {
    seed,
    rng: createRandom(seed * 7919 + 1),
    day: 1,
    minutes: DAY_START,
    coins: START.coins,
    seeds: { barley: 0, beet: 0, samphire: 0, kale: 0, flax: 0, ...START.seeds },
    store: {},
    crate: {},
    tools: { hoe: 1, can: 1 },
    can: START.can,
    selected: 'hoe',
    seedType: 'barley',
    farm: createFarm(),
    animals: createAnimals(),
    player: createPlayer(),
    stats: { earned: 0, spent: 0, harvested: 0, tilled: 0, burnt: 0 },
    over: null,
  };
  return game;
}

export function canCapacity(game) {
  return game.tools.can > 1 ? 40 : 20;
}

export function saveGame(game) {
  try {
    const { rng, ...rest } = game;
    localStorage.setItem(SAVE_KEY, JSON.stringify(rest));
  } catch {
    // Private windows may refuse storage; the game plays on unsaved.
  }
}

export function loadGame() {
  try {
    const text = localStorage.getItem(SAVE_KEY);
    if (!text) return null;
    const data = JSON.parse(text);
    data.rng = createRandom(data.seed * 7919 + data.day);
    data.player = { ...createPlayer(), energy: data.player?.energy ?? PLAYER.energy };
    return data;
  } catch {
    return null;
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Nothing saved, nothing to clear.
  }
}

export function hasSave() {
  try {
    return localStorage.getItem(SAVE_KEY) !== null;
  } catch {
    return false;
  }
}
