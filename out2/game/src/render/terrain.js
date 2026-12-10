// The land drawn tile by tile: yard grass, the farm path, meadow, tilled and watered soil,
// the dyke, saltings, mud and the sea, the tide climbing over the saltings, then the fixed
// buildings (house, well, shipping crate, barn, pond, duck run fence).
import { COLS, DUCK_RUN, JETTY, PALETTE as P, PLACES, ROWS, TILE } from '../config.js';
import { hash01 } from '../random.js';

const T = TILE;

function tufts(ctx, col, row, color, count, height) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < count; i += 1) {
    const x = col * T + 4 + hash01(col, row, i * 2 + 1) * (T - 8);
    const y = row * T + 6 + hash01(col, row, i * 2 + 2) * (T - 10);
    ctx.moveTo(x - 2, y + height);
    ctx.lineTo(x - 1, y);
    ctx.moveTo(x + 2, y + height);
    ctx.lineTo(x + 2, y + 1);
  }
  ctx.stroke();
}

function speckle(ctx, col, row, color, count, size) {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i += 1) {
    const x = col * T + 3 + hash01(col, row, i + 40) * (T - 6);
    const y = row * T + 3 + hash01(col, row, i + 60) * (T - 6);
    ctx.fillRect(Math.round(x), Math.round(y), size, size);
  }
}

function drawSoil(ctx, tile) {
  const x = tile.col * T;
  const y = tile.row * T;
  const marsh = tile.ground === 'marsh';
  ctx.fillStyle = tile.wet ? P.soilWet : marsh ? '#6a5a40' : P.soil;
  ctx.fillRect(x + 1, y + 1, T - 2, T - 2);
  ctx.fillStyle = tile.wet ? '#3c2214' : marsh ? '#56482f' : P.furrow;
  for (let i = 0; i < 3; i += 1) ctx.fillRect(x + 4, y + 8 + i * 11, T - 8, 3);
  ctx.fillStyle = tile.wet ? 'rgba(170,200,210,0.35)' : 'rgba(255,230,180,0.18)';
  for (let i = 0; i < 3; i += 1) ctx.fillRect(x + 4, y + 11 + i * 11, T - 8, 1);
  if (tile.salt > 0) speckle(ctx, tile.col, tile.row, 'rgba(240,236,222,0.8)', 7, 2);
}

function drawGround(ctx, tile, time) {
  const { col, row } = tile;
  const x = col * T;
  const y = row * T;
  switch (tile.ground) {
    case 'yard':
      ctx.fillStyle = (col + row) % 2 === 0 ? P.grass : '#8a954a';
      ctx.fillRect(x, y, T, T);
      tufts(ctx, col, row, P.grassLight, 2, 5);
      break;
    case 'path':
      ctx.fillStyle = P.path;
      ctx.fillRect(x, y, T, T);
      speckle(ctx, col, row, P.pathDark, 6, 3);
      ctx.fillStyle = P.grassDark;
      ctx.fillRect(x, y, T, 3);
      ctx.fillRect(x, y + T - 3, T, 3);
      break;
    case 'field':
      ctx.fillStyle = (col + row) % 2 === 0 ? '#9aa255' : '#949c50';
      ctx.fillRect(x, y, T, T);
      if (!tile.tilled) tufts(ctx, col, row, P.grassDark, 3, 6);
      break;
    case 'dyke':
      ctx.fillStyle = P.dyke;
      ctx.fillRect(x, y, T, T);
      ctx.fillStyle = P.grass;
      ctx.fillRect(x, y, T, 12);
      tufts(ctx, col, row, P.grassDark, 1, 4);
      ctx.fillStyle = P.stone;
      for (let i = 0; i < 2; i += 1) {
        const off = (row + i) % 2 === 0 ? 0 : 10;
        for (let s = -10; s < T; s += 20) ctx.fillRect(x + s + off + 1, y + 15 + i * 12, 18, 10);
      }
      ctx.fillStyle = 'rgba(43,33,24,0.25)';
      ctx.fillRect(x, y + T - 3, T, 3);
      break;
    case 'marsh':
      ctx.fillStyle = (col * 3 + row) % 4 === 0 ? P.marshDark : P.marsh;
      ctx.fillRect(x, y, T, T);
      if (!tile.tilled) {
        tufts(ctx, col, row, '#a7a46a', 3, 9);
        // Sea lavender in flower here and there.
        if (hash01(col, row, 98) < 0.3) speckle(ctx, col, row, '#9a7fa8', 3, 3);
        // A shallow creek pan holding the last tide.
        if (hash01(col, row, 99) < 0.08) {
          ctx.fillStyle = 'rgba(70,104,100,0.55)';
          ctx.beginPath();
          ctx.ellipse(x + T / 2, y + T / 2 + 4, 14, 5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    default: {
      // Sea: the deep channel, with slow wave dashes and a paler shallow edge.
      ctx.fillStyle = row >= ROWS - 1 ? P.seaDeep : P.sea;
      ctx.fillRect(x, y, T, T);
      if (row === ROWS - 2) {
        ctx.fillStyle = 'rgba(160,190,180,0.22)';
        ctx.fillRect(x, y, T, 12);
      }
      ctx.fillStyle = 'rgba(233,226,207,0.35)';
      const drift = (time * 9 + row * 13) % T;
      ctx.fillRect(x + ((drift + hash01(col, row, 5) * T) % T), y + 12 + (row % 2) * 10, 10, 2);
    }
  }
  if (tile.tilled) drawSoil(ctx, tile);
}

/**
 * The tide over the saltings: everything below the dyke and under `level` (a fractional row) is
 * under water, drawn see-through so the crops show beneath, with a foam edge.
 */
export function drawTide(ctx, dykeRow, level, time) {
  const top = Math.max(level, dykeRow + 1);
  const seaTop = 15;
  if (top >= seaTop) {
    // Low water: a band of wet mud along the sea's edge.
    ctx.fillStyle = 'rgba(110,98,74,0.55)';
    ctx.fillRect(0, seaTop * T - 10, COLS * T, 10);
    return;
  }
  const y = top * T;
  ctx.fillStyle = 'rgba(63,110,115,0.62)';
  ctx.fillRect(0, y, COLS * T, seaTop * T - y);
  ctx.strokeStyle = 'rgba(233,226,207,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= COLS * T; x += 8) {
    const wave = Math.sin(x / 23 + time * 1.7) * 2.5;
    if (x === 0) ctx.moveTo(x, y + wave);
    else ctx.lineTo(x, y + wave);
  }
  ctx.stroke();
}

function drawHouse(ctx) {
  const r = PLACES.house;
  const x = r.col * T;
  const y = r.row * T;
  const w = r.w * T;
  // Walls with timber framing.
  ctx.fillStyle = P.wall;
  ctx.fillRect(x + 8, y + 50, w - 16, 66);
  ctx.fillStyle = P.timber;
  ctx.fillRect(x + 8, y + 50, w - 16, 5);
  ctx.fillRect(x + 8, y + 50, 5, 66);
  ctx.fillRect(x + w - 13, y + 50, 5, 66);
  ctx.fillRect(x + 60, y + 50, 4, 66);
  ctx.fillRect(x + 96, y + 50, 4, 66);
  // Roof of clay tiles.
  ctx.fillStyle = P.roof;
  ctx.beginPath();
  ctx.moveTo(x, y + 54);
  ctx.lineTo(x + 22, y + 6);
  ctx.lineTo(x + w - 22, y + 6);
  ctx.lineTo(x + w, y + 54);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = P.roofDark;
  for (let i = 0; i < 4; i += 1) ctx.fillRect(x + 12 - i * 3, y + 16 + i * 10, w - 24 + i * 6, 3);
  ctx.fillStyle = P.stone;
  ctx.fillRect(x + w - 46, y - 4, 14, 22);
  // Door and windows.
  ctx.fillStyle = P.timber;
  ctx.fillRect(x + 68, y + 74, 24, 42);
  ctx.fillStyle = P.ochre;
  ctx.fillRect(x + 86, y + 94, 3, 3);
  ctx.fillStyle = '#f2d48a';
  ctx.fillRect(x + 22, y + 70, 28, 22);
  ctx.fillRect(x + 110, y + 70, 28, 22);
  ctx.fillStyle = P.timber;
  ctx.fillRect(x + 35, y + 70, 2, 22);
  ctx.fillRect(x + 123, y + 70, 2, 22);
  ctx.fillRect(x + 22, y + 80, 28, 2);
  ctx.fillRect(x + 110, y + 80, 28, 2);
}

function drawBarn(ctx) {
  const r = PLACES.barn;
  const x = r.col * T;
  const y = r.row * T;
  const w = r.w * T;
  ctx.fillStyle = '#9a5a34';
  ctx.fillRect(x + 6, y + 44, w - 12, 72);
  ctx.fillStyle = '#86492a';
  for (let px = x + 12; px < x + w - 8; px += 12) ctx.fillRect(px, y + 44, 2, 72);
  ctx.fillStyle = '#5b5248';
  ctx.beginPath();
  ctx.moveTo(x - 2, y + 48);
  ctx.lineTo(x + w / 2, y + 4);
  ctx.lineTo(x + w + 2, y + 48);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6d6459';
  ctx.fillRect(x + 10, y + 36, w - 20, 4);
  // Big doors with cross bracing.
  ctx.fillStyle = P.straw;
  ctx.fillRect(x + 50, y + 70, 60, 46);
  ctx.strokeStyle = '#7a5a2a';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 50, y + 70, 60, 46);
  ctx.beginPath();
  ctx.moveTo(x + 50, y + 70);
  ctx.lineTo(x + 80, y + 116);
  ctx.lineTo(x + 110, y + 70);
  ctx.moveTo(x + 80, y + 70);
  ctx.lineTo(x + 80, y + 116);
  ctx.stroke();
  // A bale by the door.
  ctx.fillStyle = P.straw;
  ctx.fillRect(x + 14, y + 98, 26, 18);
  ctx.fillStyle = '#c9ad62';
  ctx.fillRect(x + 14, y + 104, 26, 2);
}

function drawWell(ctx) {
  const r = PLACES.well;
  const x = r.col * T;
  const y = r.row * T;
  ctx.fillStyle = P.stone;
  ctx.fillRect(x + 4, y + 18, 32, 20);
  ctx.fillStyle = '#6e6354';
  for (let i = 0; i < 3; i += 1) ctx.fillRect(x + 4, y + 22 + i * 6, 32, 1);
  ctx.fillStyle = P.seaDeep;
  ctx.fillRect(x + 8, y + 18, 24, 5);
  ctx.fillStyle = P.timber;
  ctx.fillRect(x + 5, y - 6, 3, 26);
  ctx.fillRect(x + 32, y - 6, 3, 26);
  ctx.fillStyle = P.roof;
  ctx.fillRect(x + 1, y - 10, 38, 7);
}

function drawCrate(ctx, full) {
  const r = PLACES.crate;
  const x = r.col * T;
  const y = r.row * T;
  ctx.fillStyle = '#b07a3e';
  ctx.fillRect(x + 3, y + 8, 34, 30);
  ctx.fillStyle = '#8c5d2c';
  ctx.fillRect(x + 3, y + 8, 34, 4);
  ctx.fillRect(x + 3, y + 21, 34, 3);
  ctx.fillRect(x + 3, y + 8, 3, 30);
  ctx.fillRect(x + 34, y + 8, 3, 30);
  if (full) {
    ctx.fillStyle = P.straw;
    ctx.fillRect(x + 8, y + 3, 10, 7);
    ctx.fillStyle = '#9e2f3a';
    ctx.fillRect(x + 20, y + 4, 10, 6);
  }
}

function drawPond(ctx, time) {
  const r = PLACES.pond;
  const cx = (r.col + r.w / 2) * T;
  const cy = (r.row + r.h / 2) * T;
  ctx.fillStyle = '#6f6a4a';
  ctx.beginPath();
  ctx.ellipse(cx, cy, (r.w * T) / 2 - 2, (r.h * T) / 2 - 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4f8288';
  ctx.beginPath();
  ctx.ellipse(cx, cy, (r.w * T) / 2 - 8, (r.h * T) / 2 - 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(233,226,207,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx - 10, cy + 2, 10 + Math.sin(time * 2) * 2, 4, 0, 0, Math.PI * 2);
  ctx.stroke();
  tufts(ctx, r.col, r.row, P.leafDark, 3, 12);
}

function drawRunFence(ctx) {
  const x = DUCK_RUN.col * T;
  const y = DUCK_RUN.row * T;
  const w = DUCK_RUN.w * T;
  const h = DUCK_RUN.h * T;
  ctx.fillStyle = P.timber;
  for (let px = x + 2; px <= x + w; px += 20) {
    ctx.fillRect(px, y + h - 14, 4, 14);
  }
  for (let py = y + 4; py <= y + h; py += 20) ctx.fillRect(x + 2, py, 4, 14);
  ctx.fillRect(x + 2, y + h - 10, w - 2, 3);
  ctx.fillRect(x + 4, y + 4, 2, h - 40);
}

function drawScarecrow(ctx, time) {
  const r = PLACES.scarecrow;
  const x = r.col * T + T / 2;
  const y = r.row * T + T;
  const lean = Math.sin(time * 1.3) * 0.04;
  ctx.save();
  ctx.translate(x, y - 2);
  ctx.rotate(lean);
  ctx.fillStyle = P.timber;
  ctx.fillRect(-2, -44, 4, 44);
  ctx.fillRect(-18, -34, 36, 4);
  ctx.fillStyle = '#6e7f8c';
  ctx.fillRect(-12, -36, 24, 18);
  ctx.fillStyle = P.straw;
  ctx.fillRect(-20, -33, 4, 6);
  ctx.fillRect(16, -33, 4, 6);
  ctx.fillRect(-4, -20, 8, 6);
  ctx.fillStyle = '#e8d8ae';
  ctx.beginPath();
  ctx.arc(0, -44, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = P.inkSoft;
  ctx.fillRect(-12, -54, 24, 4);
  ctx.fillRect(-6, -60, 12, 7);
  ctx.restore();
}

/** The sluice in the dyke: a timber frame with a gate that lets field water out at low tide. */
function drawSluice(ctx, dykeRow) {
  const x = 12 * T;
  const y = dykeRow * T;
  ctx.fillStyle = '#5a4a36';
  ctx.fillRect(x + 6, y + 8, 28, 30);
  ctx.fillStyle = '#7d6446';
  ctx.fillRect(x + 10, y + 14, 20, 22);
  ctx.fillStyle = P.timber;
  ctx.fillRect(x + 4, y + 2, 4, 36);
  ctx.fillRect(x + 32, y + 2, 4, 36);
  ctx.fillRect(x + 2, y + 2, 36, 5);
  ctx.fillStyle = '#9aa1a6';
  ctx.fillRect(x + 18, y - 6, 4, 10);
  ctx.fillRect(x + 12, y - 8, 16, 3);
}

/** The jetty, the boat that floats at the tide's height beside it, and gulls on the mud at low water. */
export function drawShore(ctx, game, time, tideLevel) {
  const jx = JETTY.col * T + 8;
  ctx.fillStyle = '#5f4630';
  for (let i = 0; i < JETTY.length; i += 1) {
    ctx.fillRect(jx - 2, (JETTY.row + i) * T + 30, 4, 12);
    ctx.fillRect(jx + 22, (JETTY.row + i) * T + 30, 4, 12);
  }
  ctx.fillStyle = '#9b7a52';
  ctx.fillRect(jx, JETTY.row * T, 24, JETTY.length * T);
  ctx.fillStyle = '#7f6242';
  for (let py = JETTY.row * T + 6; py < (JETTY.row + JETTY.length) * T; py += 8) ctx.fillRect(jx, py, 24, 2);

  // The boat sits on the water: it rises with the tide and grounds on the mud at low water.
  const waterRow = Math.min(tideLevel, ROWS - 1.2);
  const by = Math.max(waterRow, 13.6) * T + 22 + Math.sin(time * 1.4) * 1.5;
  const bx = jx + 32;
  ctx.fillStyle = '#7a3b2a';
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(bx + 52, by);
  ctx.lineTo(bx + 44, by + 12);
  ctx.lineTo(bx + 6, by + 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8d8ae';
  ctx.fillRect(bx + 4, by - 2, 44, 3);
  ctx.fillStyle = P.timber;
  ctx.fillRect(bx + 22, by - 30, 3, 30);

  if (tideLevel > 14.6) {
    // Gulls feed on the exposed mud.
    for (let i = 0; i < 3; i += 1) {
      const gx = (4 + i * 5.3) * T + Math.sin(time * 0.7 + i) * 6;
      const gy = 15 * T - 6 + (i % 2) * 4;
      ctx.fillStyle = '#f2efe6';
      ctx.fillRect(gx - 6, gy - 4, 12, 6);
      ctx.fillStyle = '#7d8790';
      ctx.fillRect(gx - 4, gy - 5, 8, 3);
      ctx.fillStyle = P.ochre;
      ctx.fillRect(gx + 6, gy - 3, 3, 2);
    }
  }
}

/** The whole map at map coordinates (the caller translates to the map's place on the canvas). */
export function drawTerrain(ctx, game, time, tideLevel) {
  for (const tile of game.farm.tiles) drawGround(ctx, tile, time);
  return { tideLevel };
}

export function drawBuildings(ctx, game, time) {
  drawSluice(ctx, game.farm.dykeRow);
  drawScarecrow(ctx, time);
  drawPond(ctx, time);
  drawRunFence(ctx);
  drawHouse(ctx);
  drawBarn(ctx);
  drawWell(ctx);
  drawCrate(ctx, Object.values(game.crate).some((n) => n > 0));
}
