// Ebb Acre: boot, the frame loop and the screens' controls. Rules live in farm/crops/calendar/
// day/economy/tools; drawing lives in render/. This file only routes input to them and draws.
import { COLS, HOTBAR, MAP, PANEL, ROWS, TILE, VIEW, YEAR_DAYS } from './config.js';
import { addDuck, addSheep, gatherEggs, updateAnimals } from './animals.js';
import { sfx } from './audio.js';
import { seasonIndex } from './calendar.js';
import { CROPS, CROP_IDS, STAGE_NAMES, seasonRoom, stageOf } from './crops.js';
import { endDay, tickClock, tideRowNow } from './day.js';
import { buyProblem, loadCrate, pay, SHOP } from './economy.js';
import { placeAt, reclaim, tileAt } from './farm.js';
import { burst, createFx, floatWord, updateFx } from './fx.js';
import { createInput } from './input.js';
import { aimTile, inReach, startSwing, updateSwing, walkPlayer } from './player.js';
import { floodDays } from './render/almanac.js';
import { drawHotbar, drawPanel, drawTopBar } from './render/hud.js';
import { drawHelp, drawLedger, drawNight, drawShop, drawTitle } from './render/screens.js';
import { drawWorld } from './render/world.js';
import { stageShot } from './scenes.js';
import { canCapacity, clearSave, createGame, hasSave, loadGame, saveGame } from './state.js';
import { TOOLS } from './tools.js';
import { useTool } from './tools.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function toCanvas(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return { x: ((clientX - rect.left) / rect.width) * VIEW.width, y: ((clientY - rect.top) / rect.height) * VIEW.height };
}

const input = createInput(canvas, toCanvas);
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed'));

const ui = {
  mode: 'title',
  game: null,
  report: null,
  shopRows: [],
  message: '',
  messageLeft: 0,
  fx: createFx(),
  time: 0,
  shot: null,
};

function say(text, seconds = 2.4) {
  ui.message = text;
  ui.messageLeft = seconds;
}

function newGame() {
  clearSave();
  ui.game = createGame(Number.isFinite(seedParam) && seedParam > 0 ? seedParam : 1 + Math.floor(Math.random() * 9999));
  ui.mode = 'play';
  ui.fx = createFx();
  say('Day 1 of Thaw. Till a few rows by the path, sow barley, water it at the well.', 5);
}

function startFromTitle(wantNew) {
  sfx.unlock();
  const saved = wantNew ? null : loadGame();
  if (saved === null) newGame();
  else {
    ui.game = saved;
    ui.mode = 'play';
    say(`Welcome back: Day ${saved.day}.`);
  }
}

// ---- play ----

function hoverTile() {
  const m = input.mouse;
  if (!m.inside || m.x < MAP.x || m.y < MAP.y || m.x >= MAP.x + MAP.width || m.y >= MAP.y + MAP.height) return null;
  return { col: Math.floor((m.x - MAP.x) / TILE), row: Math.floor((m.y - MAP.y) / TILE) };
}

/** What the hovered tile is, for the message line: the crop and its nights, or when the tide takes it. */
function describe(game, tile) {
  if (tile === null) return '';
  const place = placeAt(tile.col, tile.row);
  if (place === 'crate') return 'Shipping crate: F or click to load your harvest. Sold at night.';
  if (place === 'well') return 'Well: click with the can to fill it.';
  if (place === 'house') return 'Your cottage: click the door or press Z to sleep.';
  const t = tileAt(game.farm, tile.col, tile.row);
  if (t === null) return '';
  if (t.plant !== null) {
    const def = CROPS[t.plant.type];
    if (t.plant.dead) return `${def.name}: ${t.plant.dead === 'salt' ? 'burnt by salt water' : 'withered'}. Clear it with the sickle.`;
    const stage = STAGE_NAMES[stageOf(t.plant)];
    return `${def.name} (${stage}) ${Math.min(t.plant.growth, def.days)}/${def.days} nights${t.wet ? ', watered' : ''}`;
  }
  if (t.ground === 'marsh' || (t.ground === 'field' && t.row > game.farm.dykeRow)) {
    const days = floodDays(game, t.row);
    return days.length ? `Saltings: tide covers this row on days ${days.slice(0, 7).join(', ')}` : 'Saltings: no flood in the next 14 days';
  }
  if (t.ground === 'dyke') return 'The dyke: everything above it is safe from the sea.';
  if (t.ground === 'field') return t.tilled ? 'Tilled field, safe behind the dyke' : 'Meadow: the hoe turns it to field';
  return '';
}

function land(swing) {
  const game = ui.game;
  const result = useTool(game, swing.tool, swing.col, swing.row);
  if (!result.ok) {
    if (result.fx === 'thud') sfx.thud();
    else sfx.error();
    if (result.text) say(result.text);
    return;
  }
  sfx[result.fx]?.();
  for (const tile of result.tiles ?? [{ col: swing.col, row: swing.row }]) burst(ui.fx, result.fx, tile.col, tile.row, game.rng);
  if (result.text) floatWord(ui.fx, result.text, (swing.col + 0.5) * TILE, swing.row * TILE);
  if (result.warning) say(result.warning, 3.5);
}

function useAt(col, row) {
  const game = ui.game;
  const place = placeAt(col, row);
  if (place === 'crate') return shipHarvest();
  if (place === 'house') return sleep();
  if (place === 'well' && game.selected !== 'can') {
    game.selected = 'can';
  }
  if (!inReach(game, col, row)) {
    say('Too far: walk closer.');
    return;
  }
  startSwing(game, game.selected, col, row);
}

function shipHarvest() {
  const moved = loadCrate(ui.game);
  if (moved > 0) {
    sfx.coin();
    say(`${moved} goods in the crate. They sell tonight.`);
  } else say('Nothing to ship. Barley for the ducks stays in the store.');
}

function sleep() {
  ui.report = endDay(ui.game);
  ui.mode = 'night';
  sfx.tide();
  if (!ui.game.over) saveGame(ui.game);
}

function cycleSeed(step) {
  const game = ui.game;
  const i = CROP_IDS.indexOf(game.seedType);
  game.seedType = CROP_IDS[(i + step + CROP_IDS.length) % CROP_IDS.length];
  game.selected = 'seed';
  const def = CROPS[game.seedType];
  const room = seasonRoom(game.seedType, game.day, seasonIndex, YEAR_DAYS);
  const when = !def.seasons.includes(seasonIndex(game.day)) ? 'out of season' : room.fits ? `cut by Day ${room.last}` : `too late: season ends Day ${room.last}`;
  say(`${def.name} seed (${game.seeds[game.seedType] ?? 0}): ${def.days} nights, ${when}. ${def.note}`, 3.5);
}

function buy(item) {
  const game = ui.game;
  const problem = buyProblem(item, game);
  if (problem !== null) {
    sfx.error();
    say(problem);
    return;
  }
  pay(game, item);
  if (item.kind === 'seed') game.seeds[item.crop] = (game.seeds[item.crop] ?? 0) + item.pack;
  else if (item.id === 'can') {
    game.tools.can = 2;
    game.can = canCapacity(game);
  } else if (item.id === 'hoe') game.tools.hoe = 2;
  else if (item.id === 'duck') addDuck(game.animals, game.rng);
  else if (item.id === 'sheep') addSheep(game.animals, game.farm, game.rng);
  else if (item.id === 'dyke') reclaim(game.farm);
  sfx.coin();
  say(`Bought: ${item.name}`);
}

function panelClick(click) {
  const game = ui.game;
  // Hotbar tool slots.
  if (click.y >= HOTBAR.y && click.x < 12 + TOOLS.length * 66) {
    const i = Math.floor((click.x - 12) / 66);
    if (TOOLS[i]) game.selected = TOOLS[i].id;
    return true;
  }
  // Seed cells in the side panel (row of five under "Seed").
  if (click.x >= PANEL.x + 16 && click.y >= 374 && click.y <= 420) {
    const i = Math.floor((click.x - PANEL.x - 16) / 58);
    if (CROP_IDS[i]) {
      game.seedType = CROP_IDS[i];
      game.selected = 'seed';
    }
    return true;
  }
  return click.x >= PANEL.x || click.y < MAP.y || click.y >= HOTBAR.y;
}

function updatePlay(dt) {
  const game = ui.game;
  for (const code of input.takePresses()) {
    sfx.unlock();
    const tool = TOOLS.find((t) => `Digit${t.key}` === code);
    if (tool) game.selected = tool.id;
    else if (code === 'KeyQ') cycleSeed(-1);
    else if (code === 'KeyE') cycleSeed(1);
    else if (code === 'Space' || code === 'Enter') {
      const aim = aimTile(game, hoverTile());
      useAt(aim.col, aim.row);
    } else if (code === 'KeyF') shipHarvest();
    else if (code === 'KeyB') ui.mode = 'shop';
    else if (code === 'KeyZ') sleep();
    else if (code === 'KeyH' || code === 'Escape') ui.mode = 'help';
    else if (code === 'KeyM') say(sfx.toggleMute() ? 'Sound off' : 'Sound on');
  }
  for (const click of input.takeClicks()) {
    sfx.unlock();
    if (panelClick(click)) continue;
    const hover = hoverTile();
    if (hover !== null) useAt(hover.col, hover.row);
  }
  const wheel = input.takeWheel();
  if (wheel !== 0) cycleSeed(wheel);
  if (ui.mode !== 'play') return;

  const dir = input.direction();
  walkPlayer(game, dir.x, dir.y, dt);
  updateSwing(game, dt, land);
  const eggs = gatherEggs(game.animals, game.player.x, game.player.y, TILE * 0.8);
  if (eggs > 0) {
    game.store.egg = (game.store.egg ?? 0) + eggs;
    floatWord(ui.fx, `+${eggs} Egg`, game.player.x, game.player.y - 50);
    sfx.sow();
  }
  updateAnimals(game.animals, game.farm, dt, game.rng, tideRowNow(game));
  if (tickClock(game, dt)) {
    say('Midnight: you drop where you stand.');
    sleep();
  }
}

// ---- other screens ----

function updateScreens() {
  const presses = input.takePresses();
  const clicks = input.takeClicks();
  const pressed = (...codes) => presses.some((p) => codes.includes(p));
  if (ui.mode === 'title') {
    if (pressed('Enter', 'Space') || clicks.length > 0) startFromTitle(false);
    else if (pressed('KeyN')) startFromTitle(true);
  } else if (ui.mode === 'night') {
    if (pressed('Space', 'Enter') || clicks.length > 0) {
      ui.mode = ui.game.over ? 'ledger' : 'play';
      if (!ui.game.over) say(`Day ${ui.game.day}. Check the almanac before you sow the saltings.`, 3.5);
    }
  } else if (ui.mode === 'ledger') {
    if (pressed('Enter')) newGame();
  } else if (ui.mode === 'help') {
    if (pressed('KeyH', 'Escape', 'Space')) ui.mode = 'play';
  } else if (ui.mode === 'shop') {
    if (pressed('KeyB', 'Escape')) ui.mode = 'play';
    for (const click of clicks) {
      const row = ui.shopRows.find((r) => click.x >= r.x && click.x <= r.x + r.w && click.y >= r.y && click.y <= r.y + r.h);
      if (row) buy(row.item);
    }
  }
  input.takeWheel();
}

// ---- frame ----

function currentAim() {
  if (ui.mode !== 'play' || ui.game === null) return null;
  if (ui.shot) return ui.shot.aim ? { ...ui.shot.aim, ok: true } : null;
  const aim = aimTile(ui.game, hoverTile());
  if (aim.col < 0 || aim.row < 0 || aim.col >= COLS || aim.row >= ROWS) return null;
  return { ...aim, ok: inReach(ui.game, aim.col, aim.row) };
}

function draw() {
  const game = ui.game;
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const tide = ui.shot?.tideOverride ?? tideRowNow(game);
  drawWorld(ctx, game, { time: ui.time, tide, aim: currentAim(), fx: ui.fx });
  drawTopBar(ctx, game);
  drawPanel(ctx, game);
  const hint = ui.mode !== 'play' ? '' : ui.shot ? describe(game, ui.shot.hint ?? null) : describe(game, hoverTile());
  drawHotbar(ctx, game, ui.messageLeft > 0 ? ui.message : hint);
  if (ui.mode === 'title') drawTitle(ctx, hasSave());
  else if (ui.mode === 'shop') ui.shopRows = drawShop(ctx, game);
  else if (ui.mode === 'night') drawNight(ctx, ui.report, game);
  else if (ui.mode === 'help') drawHelp(ctx);
  else if (ui.mode === 'ledger') drawLedger(ctx, game);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  ui.time += dt;
  if (!ui.shot) {
    if (ui.mode === 'play') updatePlay(dt);
    else updateScreens();
    ui.messageLeft -= dt;
    updateFx(ui.fx, dt);
  }
  draw();
  requestAnimationFrame(frame);
}

function boot() {
  const seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : 3;
  if (shotName) {
    const scene = stageShot(shotName, seed);
    ui.shot = scene;
    ui.game = scene.game;
    ui.mode = scene.mode;
    ui.report = scene.report ?? null;
    if (scene.swing >= 0) {
      ui.game.player.swing = { tool: ui.game.selected, col: scene.aim.col, row: scene.aim.row, t: scene.swing * 0.3, landed: true };
      burst(ui.fx, ui.game.selected === 'hoe' ? 'dirt' : 'cut', scene.aim.col, scene.aim.row, ui.game.rng);
      updateFx(ui.fx, 0.08);
    }
    for (const w of scene.words) floatWord(ui.fx, w.text, (w.col + 0.5) * TILE, w.row * TILE);
    ui.time = 2;
  } else {
    // The title sits over a farm in mid-season, the same one the cover shows.
    ui.game = stageShot('farm', seed).game;
    ui.mode = 'title';
  }
  window.ebbAcre = ui;
  requestAnimationFrame((now) => {
    last = now;
    frame(now);
    document.body.dataset.ready = '1';
  });
}

boot();
