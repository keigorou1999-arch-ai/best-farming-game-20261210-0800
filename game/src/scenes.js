// The screenshot scenes behind ?shot=farm|tide|shop|night. Each plays a fixed plan of a real
// season forward from a fresh farm through the game's own rules (till, sow, water, cut, buy,
// sleep), so every frame is a state the game reaches in play, and the same seed always gives
// the same frame.
import { TILE } from './config.js';
import { highWaterTime } from './calendar.js';
import { addDuck, addSheep } from './animals.js';
import { endDay } from './day.js';
import { cut, reclaim, sow, tileAt, till, water } from './farm.js';
import { loadCrate, SHOP, pay } from './economy.js';
import { createGame } from './state.js';

function block(game, c0, c1, r0, r1, fn) {
  for (let row = r0; row <= r1; row += 1) {
    for (let col = c0; col <= c1; col += 1) {
      const tile = tileAt(game.farm, col, row);
      if (tile !== null) fn(tile);
    }
  }
}

const sowBlock = (type, c0, c1, r0, r1) => (game) => block(game, c0, c1, r0, r1, (tile) => {
  till(tile);
  if (tile.plant === null) {
    sow(tile, type);
    game.stats.spent += 0;
  }
});

const tillBlock = (c0, c1, r0, r1) => (game) => block(game, c0, c1, r0, r1, (tile) => till(tile));

const cutBlock = (c0, c1, r0, r1) => (game) => block(game, c0, c1, r0, r1, (tile) => {
  const got = cut(tile);
  if (got && got.type) {
    game.store[got.type] = (game.store[got.type] ?? 0) + got.count;
    game.stats.harvested += got.count;
  }
});

const buy = (id) => (game) => {
  const item = SHOP.find((s) => s.id === id);
  pay(game, item);
  if (id === 'duck') addDuck(game.animals, game.rng);
  else if (id === 'sheep') addSheep(game.animals, game.farm, game.rng);
  else if (id === 'dyke') reclaim(game.farm);
  else game.tools[id] = 2;
};

/** A diligent farmer waters every tilled field tile behind the dyke each day. */
function waterFields(game) {
  for (const tile of game.farm.tiles) if (tile.ground === 'field') water(tile);
}

/** Days 1 to 9: the plan the cover and the other scenes share. */
const PLAN = {
  1: [sowBlock('barley', 2, 7, 5, 5), sowBlock('beet', 2, 7, 6, 6)],
  3: [sowBlock('flax', 10, 14, 5, 5)],
  4: [sowBlock('flax', 10, 14, 6, 6), buy('duck')],
  5: [cutBlock(2, 7, 5, 5), sowBlock('barley', 2, 7, 5, 5)],
  6: [cutBlock(2, 7, 6, 6), sowBlock('beet', 2, 7, 6, 6), buy('duck')],
  7: [sowBlock('barley', 10, 14, 7, 7), sowBlock('samphire', 3, 9, 12, 13)],
  8: [sowBlock('barley', 2, 7, 7, 7), sowBlock('samphire', 12, 17, 12, 13), buy('sheep')],
  9: [sowBlock('barley', 16, 19, 5, 7), tillBlock(2, 4, 8, 8)],
  10: [sowBlock('beet', 5, 7, 8, 8)],
  11: [cutBlock(2, 7, 5, 5), cutBlock(10, 14, 5, 5), sowBlock('kale', 2, 7, 5, 5)],
  12: [cutBlock(3, 9, 12, 13), buy('dyke'), sowBlock('beet', 2, 9, 10, 11)],
};

function play(seed, untilDay) {
  const game = createGame(seed);
  game.coins = 300;
  game.seeds = { barley: 9, beet: 4, samphire: 6, kale: 0, flax: 2 };
  while (game.day < untilDay) {
    for (const act of PLAN[game.day] ?? []) act(game);
    waterFields(game);
    loadCrate(game);
    endDay(game);
  }
  for (const act of PLAN[game.day] ?? []) act(game);
  return game;
}

function place(game, col, row, face) {
  game.player.x = (col + 0.5) * TILE;
  game.player.y = (row + 0.45) * TILE;
  game.player.face = face;
}

/**
 * Build the named scene. Returns { game, mode, report, aim, swing, words } for main.js to show.
 */
export function stageShot(name, seed) {
  if (name === 'tide') {
    const game = play(seed, 11);
    game.minutes = highWaterTime(game.day, game.seed);
    if (game.minutes < 8 * 60 || game.minutes > 18 * 60) game.minutes = 12 * 60;
    game.selected = 'sickle';
    place(game, 5, 10, { x: 0, y: 1 });
    waterFields(game);
    // Flood tide: the flock has climbed onto the dyke, as updateAnimals sends it.
    game.animals.sheep.forEach((sheep, i) => {
      sheep.x = (15 + i * 2.5) * TILE;
      sheep.y = (game.farm.dykeRow + 0.4) * TILE;
    });
    return { game, mode: 'play', aim: { col: 5, row: 11 }, swing: 0.15, tideOverride: 11.6, words: [] };
  }
  if (name === 'shop') {
    const game = play(seed, 13);
    game.minutes = 9 * 60 + 20;
    place(game, 8, 3, { x: 0, y: -1 });
    game.coins += 260;
    return { game, mode: 'shop', aim: null, swing: -1, words: [] };
  }
  if (name === 'night') {
    const game = play(seed, 11);
    game.minutes = 22 * 60 + 40;
    loadCrate(game);
    const report = endDay(game);
    place(game, 3, 3, { x: 0, y: -1 });
    return { game, mode: 'night', report, aim: null, swing: -1, words: [] };
  }
  // The cover: Day 10, mid-morning in Bloom, the farmer swinging a hoe into fresh ground.
  const game = play(seed, 10);
  // Mid-afternoon, an hour before high water: the tide is creeping over the saltings.
  game.minutes = highWaterTime(game.day, game.seed) - 50;
  game.selected = 'hoe';
  waterFields(game);
  block(game, 2, 7, 7, 8, (tile) => {
    tile.wet = false;
  });
  // The morning's work so far: two tiles of barley and two of flax cut, the eggs picked up.
  cutBlock(2, 3, 5, 5)(game);
  cutBlock(13, 14, 5, 5)(game);
  const eggs = game.animals.eggs.length;
  game.store.egg = (game.store.egg ?? 0) + eggs;
  game.animals.eggs = [];
  game.animals.sheep.forEach((sheep, i) => {
    sheep.x = (10.5 + i * 3) * TILE;
    sheep.y = (game.farm.dykeRow + 1.6) * TILE;
  });
  place(game, 9, 8, { x: -1, y: 0 });
  return {
    game, mode: 'play', aim: { col: 8, row: 8 }, swing: 0.62,
    words: eggs > 0 ? [{ text: `+${eggs} Egg${eggs > 1 ? 's' : ''}`, col: 21, row: 4 }] : [],
    hint: { col: 1, row: 13 },
  };
}
