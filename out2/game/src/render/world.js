// The map view in draw order: ground, crops, the tide over the saltings, the aimed tile,
// eggs, animals and the farmer sorted by depth, sparks and words, then rain and evening light.
import { FONT, MAP, PALETTE as P, TILE } from '../config.js';
import { isRainy } from '../calendar.js';
import { drawFx } from '../fx.js';
import { swingProgress } from '../player.js';
import { drawBuildings, drawShore, drawTerrain, drawTide } from './terrain.js';
import { drawDuck, drawEgg, drawFarmer, drawPlant, drawSheep } from './sprites.js';

function drawAim(ctx, aim, ok) {
  const x = aim.col * TILE;
  const y = aim.row * TILE;
  ctx.strokeStyle = ok ? 'rgba(242,230,201,0.95)' : 'rgba(168,72,46,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 2, y + 2, TILE - 4, TILE - 4);
  ctx.fillStyle = P.ink;
  for (const [cx, cy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    ctx.fillRect(x + cx * (TILE - 8), y + cy * (TILE - 8), 8, 2);
    ctx.fillRect(x + cx * (TILE - 2), y + cy * (TILE - 8), 2, 8);
  }
}

function drawRain(ctx, time) {
  ctx.strokeStyle = 'rgba(200,214,220,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < 90; i += 1) {
    const x = (i * 137 + time * 60) % MAP.width;
    const y = (i * 71 + time * 420) % MAP.height;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y + 12);
  }
  ctx.stroke();
}

/** Evening and night shade the map: none before 17:00, deepest after 22:00. */
function dusk(minutes) {
  return Math.max(0, Math.min(1, (minutes - 17 * 60) / (5 * 60))) * 0.42;
}

/**
 * Draw the map. `view` carries the frame's time, the tide level (fractional row), the aim
 * ({col,row,ok} or null) and the fx store.
 */
export function drawWorld(ctx, game, view) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(MAP.x, MAP.y, MAP.width, MAP.height);
  ctx.clip();
  ctx.translate(MAP.x, MAP.y);

  drawTerrain(ctx, game, view.time, view.tide);
  const sway = Math.sin(view.time * 1.6) * 0.8;
  for (const tile of game.farm.tiles) {
    if (tile.plant !== null) drawPlant(ctx, tile.plant, tile.col, tile.row, sway * ((tile.col + tile.row) % 2 ? 1 : -1));
  }
  drawTide(ctx, game.farm.dykeRow, view.tide, view.time);
  drawShore(ctx, game, view.time, view.tide);
  drawBuildings(ctx, game, view.time);
  if (view.aim !== null) drawAim(ctx, view.aim, view.aim.ok);

  for (const egg of game.animals.eggs) drawEgg(ctx, egg);
  const actors = [
    ...game.animals.ducks.map((d) => ({ y: d.y, draw: () => drawDuck(ctx, d, view.time) })),
    ...game.animals.sheep.map((s) => ({ y: s.y, draw: () => drawSheep(ctx, s) })),
    { y: game.player.y + 10, draw: () => drawFarmer(ctx, game.player, game.selected, swingProgress(game)) },
  ].sort((a, b) => a.y - b.y);
  for (const actor of actors) actor.draw();
  drawFx(ctx, view.fx, FONT.body);

  if (isRainy(game.day, game.seed)) drawRain(ctx, view.time);
  const shade = dusk(game.minutes);
  if (shade > 0) {
    ctx.fillStyle = `rgba(36,40,72,${shade})`;
    ctx.fillRect(0, 0, MAP.width, MAP.height);
  }
  ctx.restore();
}
