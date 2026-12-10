// The ledger around the map: the top bar (day, season strip, clock, weather, coins and lease),
// the side panel (Tide Almanac, seed and harvest store, shipping crate, lease and keys) and the
// hotbar (four tools, water, strength and the message line).
import { DAYS_PER_SEASON, FONT, HOTBAR, LEASE_DUE, PALETTE as P, PANEL, SEASONS, TOP_BAR, VIEW, YEAR_DAYS } from '../config.js';
import { clockText, isRainy, seasonDay, seasonName, tideLabel } from '../calendar.js';
import { CROPS, CROP_IDS } from '../crops.js';
import { crateValue, nameOf } from '../economy.js';
import { canCapacity } from '../state.js';
import { TOOLS } from '../tools.js';
import { drawAlmanac } from './almanac.js';
import { drawItemIcon, drawToolShape } from './sprites.js';

export function paper(ctx, x, y, w, h) {
  ctx.fillStyle = P.paper;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = P.paperEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
}

function bar(ctx, x, y, w, h, fraction, color) {
  ctx.fillStyle = P.paperDark;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.round(w * Math.max(0, Math.min(1, fraction))), h);
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

export function coinIcon(ctx, x, y, r) {
  ctx.fillStyle = P.ochre;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#9a6e1e';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#9a6e1e';
  ctx.fillRect(x - 1, y - r * 0.5, 2, r);
}

function sunDial(ctx, x, y, minutes) {
  const t = (minutes - 360) / (18 * 60);
  ctx.strokeStyle = P.inkSoft;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y + 8, 16, Math.PI, Math.PI * 2);
  ctx.stroke();
  const a = Math.PI + t * Math.PI;
  const night = minutes >= 20 * 60;
  ctx.fillStyle = night ? '#d8d2c0' : P.ochre;
  ctx.beginPath();
  ctx.arc(x + Math.cos(a) * 16, y + 8 + Math.sin(a) * 16, 5, 0, Math.PI * 2);
  ctx.fill();
}

function cloud(ctx, x, y, rain) {
  ctx.fillStyle = rain ? '#8c97a0' : P.ochre;
  if (!rain) {
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  for (const [dx, dy, r] of [[-7, 2, 6], [0, -2, 8], [8, 2, 6]]) {
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#4f7f9a';
  for (const dx of [-6, 0, 6]) ctx.fillRect(x + dx, y + 10, 2, 5);
}

export function drawTopBar(ctx, game) {
  ctx.fillStyle = P.paperDark;
  ctx.fillRect(0, 0, VIEW.width, TOP_BAR.height);
  ctx.fillStyle = P.ink;
  ctx.fillRect(0, TOP_BAR.height - 3, VIEW.width, 3);

  ctx.fillStyle = P.ink;
  ctx.font = FONT.big;
  ctx.fillText(`Day ${game.day}`, 16, 37);
  ctx.font = FONT.body;
  ctx.fillText(`${seasonName(game.day)} ${seasonDay(game.day)}/${DAYS_PER_SEASON}`, 118, 36);

  // The year strip: 28 days in four seasons, today marked, the lease day at the end.
  const sx = 232;
  for (let d = 1; d <= YEAR_DAYS; d += 1) {
    const s = Math.floor((d - 1) / DAYS_PER_SEASON);
    const x = sx + (d - 1) * 11 + s * 8;
    ctx.fillStyle = d < game.day ? P.inkSoft : ['#a9b25e', '#d9a441', '#b5583a', '#8c97a0'][s];
    ctx.fillRect(x, 12, 9, 16);
    if (d === game.day) {
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 2, 10, 13, 20);
    }
    if (d === YEAR_DAYS) {
      ctx.fillStyle = P.ink;
      ctx.fillRect(x + 3, 15, 3, 10);
    }
  }
  ctx.font = FONT.small;
  ctx.fillStyle = P.inkSoft;
  SEASONS.forEach((name, s) => ctx.fillText(name, sx + s * (DAYS_PER_SEASON * 11 + 8), 46));

  sunDial(ctx, 596, 22, game.minutes);
  ctx.fillStyle = P.ink;
  ctx.font = FONT.big;
  ctx.fillText(clockText(game.minutes), 620, 37);
  cloud(ctx, 724, 26, isRainy(game.day, game.seed));
  ctx.font = FONT.body;
  ctx.fillStyle = P.ink;
  ctx.fillText(tideLabel(game.day, game.seed), 742, 36);

  coinIcon(ctx, 984, 28, 12);
  ctx.font = FONT.big;
  ctx.fillText(String(game.coins), 1004, 38);
  ctx.font = FONT.small;
  ctx.fillText(`Lease ${Math.min(game.coins, LEASE_DUE)} / ${LEASE_DUE}`, 1094, 24);
  bar(ctx, 1094, 30, 170, 10, game.coins / LEASE_DUE, P.leaf);
}

function storeCell(ctx, x, y, type, count, opts) {
  const size = 46;
  ctx.fillStyle = opts.selected ? '#f7dc9a' : P.paper;
  ctx.fillRect(x, y, size, size);
  ctx.strokeStyle = opts.selected ? P.ink : P.paperEdge;
  ctx.lineWidth = opts.selected ? 3 : 1.5;
  ctx.strokeRect(x, y, size, size);
  ctx.globalAlpha = count > 0 || opts.selected ? 1 : 0.35;
  drawItemIcon(ctx, type, x + size / 2, y + size / 2 - 2, 34, opts.seed);
  ctx.globalAlpha = 1;
  ctx.font = FONT.small;
  ctx.fillStyle = P.ink;
  ctx.textAlign = 'right';
  ctx.lineWidth = 3;
  ctx.strokeStyle = P.paper;
  ctx.strokeText(String(count), x + size - 3, y + size - 4);
  ctx.fillText(String(count), x + size - 3, y + size - 4);
  ctx.textAlign = 'left';
}

export function drawPanel(ctx, game) {
  paper(ctx, PANEL.x, PANEL.y, PANEL.width, PANEL.height);
  const x = PANEL.x + 16;
  const w = PANEL.width - 32;
  let y = PANEL.y + 12;
  y += drawAlmanac(ctx, game, { x, y, w }) + 10;

  ctx.fillStyle = P.paperEdge;
  ctx.fillRect(x, y, w, 2);
  y += 26;
  ctx.fillStyle = P.ink;
  ctx.font = FONT.heading;
  ctx.fillText('Seed', x, y);
  ctx.font = FONT.small;
  ctx.fillStyle = P.inkSoft;
  ctx.textAlign = 'right';
  ctx.fillText(`Q / E: ${CROPS[game.seedType].name}`, x + w, y);
  ctx.textAlign = 'left';
  y += 10;
  CROP_IDS.forEach((id, i) => storeCell(ctx, x + i * 58, y, id, game.seeds[id] ?? 0, { seed: true, selected: id === game.seedType }));
  y += 76;
  ctx.fillStyle = P.ink;
  ctx.font = FONT.heading;
  ctx.fillText('Harvest', x, y);
  y += 10;
  const goods = [...CROP_IDS, 'egg', 'wool'];
  goods.forEach((id, i) => {
    const cx = x + (i % 5) * 58;
    const cy = y + Math.floor(i / 5) * 54;
    storeCell(ctx, cx, cy, id, game.store[id] ?? 0, {});
  });
  ctx.font = FONT.small;
  ctx.fillStyle = P.inkSoft;
  ctx.fillText(`Crate: ${Object.values(game.crate).reduce((a, b) => a + b, 0)} goods,`, x + 120, y + 74);
  ctx.fillText(`sells for ${crateValue(game)} tonight`, x + 120, y + 92);
  y += 118;

  ctx.fillStyle = P.paperEdge;
  ctx.fillRect(x, y, w, 2);
  y += 24;
  ctx.fillStyle = P.ink;
  ctx.font = FONT.body;
  const left = Math.max(0, YEAR_DAYS - game.day);
  ctx.fillText(`Dyke Reeve's lease: ${LEASE_DUE} by Day ${YEAR_DAYS}`, x, y);
  ctx.font = FONT.small;
  ctx.fillStyle = P.inkSoft;
  ctx.fillText(`${left} days left · dyke ${game.farm.dykeLevel + 1}/3 · ducks ${game.animals.ducks.length} · sheep ${game.animals.sheep.length}`, x, y + 20);
  ctx.fillText('WASD walk · click or Space: use tool', x, y + 44);
  ctx.fillText('F load crate · B merchant · Z sleep · H help', x, y + 62);
}

export function drawHotbar(ctx, game, message) {
  ctx.fillStyle = P.paperDark;
  ctx.fillRect(HOTBAR.x, HOTBAR.y, HOTBAR.width, HOTBAR.height);
  ctx.fillStyle = P.ink;
  ctx.fillRect(HOTBAR.x, HOTBAR.y, HOTBAR.width, 3);
  TOOLS.forEach((tool, i) => {
    const x = 12 + i * 66;
    const y = HOTBAR.y + 9;
    const selected = game.selected === tool.id;
    ctx.fillStyle = selected ? '#f7dc9a' : P.paper;
    ctx.fillRect(x, y, 58, 48);
    ctx.strokeStyle = selected ? P.ink : P.paperEdge;
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.strokeRect(x, y, 58, 48);
    ctx.save();
    ctx.translate(x + 29, y + 40);
    if (tool.id === 'seed') drawItemIcon(ctx, game.seedType, 0, -16, 30, true);
    else drawToolShape(ctx, tool.id, 1.25);
    ctx.restore();
    ctx.font = FONT.small;
    ctx.fillStyle = P.ink;
    ctx.fillText(tool.key, x + 4, y + 15);
    if ((tool.id === 'hoe' || tool.id === 'can') && game.tools[tool.id] > 1) {
      ctx.fillStyle = P.rust;
      ctx.fillRect(x + 46, y + 4, 8, 8);
    }
  });
  const bx = 290;
  ctx.font = FONT.small;
  ctx.fillStyle = P.ink;
  ctx.fillText(`Water ${game.can}/${canCapacity(game)}`, bx, HOTBAR.y + 26);
  bar(ctx, bx, HOTBAR.y + 32, 110, 10, game.can / canCapacity(game), '#4f8288');
  ctx.fillText(`Strength ${Math.round(game.player.energy)}`, bx + 126, HOTBAR.y + 26);
  bar(ctx, bx + 126, HOTBAR.y + 32, 110, 10, game.player.energy / 100, P.rust);
  if (message) {
    ctx.font = FONT.body;
    ctx.fillStyle = P.ink;
    ctx.fillText(message, 548, HOTBAR.y + 40);
  }
}

/** The label for a store good, for messages. */
export function goodName(type) {
  return nameOf(type);
}
