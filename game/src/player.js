// The farmer on the map: walking with collision against buildings and the sea, choosing the
// tile a tool will land on (the mouse within reach, else the tile ahead), and the swing whose
// impact frame is the moment the tool acts.
import { COLS, PLAYER, ROWS, TILE } from './config.js';
import { isBlocked } from './farm.js';

const RADIUS = 11;

function blockedAt(game, x, y) {
  const points = [[x - RADIUS, y], [x + RADIUS, y], [x, y - RADIUS * 0.5], [x, y + RADIUS]];
  return points.some(([px, py]) => isBlocked(game.farm, Math.floor(px / TILE), Math.floor(py / TILE)));
}

/** Walk by (dx, dy) in -1..1 for dt seconds, sliding along walls. */
export function walkPlayer(game, dx, dy, dt) {
  const player = game.player;
  if (player.swing !== null) return;
  if (dx === 0 && dy === 0) {
    player.walk = 0;
    return;
  }
  const len = Math.hypot(dx, dy);
  const step = (PLAYER.speed * dt) / len;
  const nx = Math.min(COLS * TILE - RADIUS, Math.max(RADIUS, player.x + dx * step));
  const ny = Math.min(ROWS * TILE - RADIUS, Math.max(RADIUS, player.y + dy * step));
  if (!blockedAt(game, nx, player.y)) player.x = nx;
  if (!blockedAt(game, player.x, ny)) player.y = ny;
  player.face = Math.abs(dx) >= Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) };
  player.walk += dt;
}

export function playerTile(game) {
  return { col: Math.floor(game.player.x / TILE), row: Math.floor(game.player.y / TILE) };
}

/** Is tile (col, row) within the farmer's reach? */
export function inReach(game, col, row) {
  const cx = (col + 0.5) * TILE;
  const cy = (row + 0.5) * TILE;
  return Math.hypot(cx - game.player.x, cy - game.player.y) <= PLAYER.reach * TILE;
}

/** The tile a tool would land on: the hovered tile when it is in reach, else the one the farmer faces. */
export function aimTile(game, hover) {
  if (hover !== null && inReach(game, hover.col, hover.row)) return { ...hover, fromMouse: true };
  const here = playerTile(game);
  return { col: here.col + game.player.face.x, row: here.row + game.player.face.y, fromMouse: false };
}

/** Turn to face a tile. */
export function faceTile(game, col, row) {
  const dx = (col + 0.5) * TILE - game.player.x;
  const dy = (row + 0.5) * TILE - game.player.y;
  if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
  game.player.face = Math.abs(dx) >= Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) };
}

/** Begin a swing of `tool` at a tile; ignored while one is under way. */
export function startSwing(game, tool, col, row) {
  if (game.player.swing !== null) return false;
  faceTile(game, col, row);
  game.player.swing = { tool, col, row, t: 0, landed: false };
  return true;
}

/**
 * Advance the swing. Calls `land(swing)` once, at the impact frame (55% through), and clears the
 * swing when it ends.
 */
export function updateSwing(game, dt, land) {
  const swing = game.player.swing;
  if (swing === null) return;
  swing.t += dt;
  if (!swing.landed && swing.t >= PLAYER.swing * 0.55) {
    swing.landed = true;
    land(swing);
  }
  if (swing.t >= PLAYER.swing) game.player.swing = null;
}

/** 0 to 1 through the swing, or -1 when not swinging. */
export function swingProgress(game) {
  const swing = game.player.swing;
  return swing === null ? -1 : Math.min(1, swing.t / PLAYER.swing);
}
