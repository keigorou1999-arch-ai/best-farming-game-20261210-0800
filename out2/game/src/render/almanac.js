// The Tide Almanac in the side panel: the next fortnight's high water drawn as columns over a
// cross-section of the shore (dyke, saltings, mud), with rain and the moon above and below, so
// a player can see which nights will flood which rows before choosing what to sow there.
import { FONT, PALETTE as P, ROW_SEA } from '../config.js';
import { clockText, forecast, tideLabel } from '../calendar.js';

const TOP_ROW = 9.6;
const BOTTOM_ROW = ROW_SEA + 0.8;

function rowY(box, row) {
  return box.y + ((row - TOP_ROW) / (BOTTOM_ROW - TOP_ROW)) * box.h;
}

function drop(ctx, x, y) {
  ctx.fillStyle = '#4f7f9a';
  ctx.beginPath();
  ctx.moveTo(x, y - 6);
  ctx.quadraticCurveTo(x + 5, y + 1, x, y + 3);
  ctx.quadraticCurveTo(x - 5, y + 1, x, y - 6);
  ctx.fill();
}

/** The moon's face for a day: age 0 new (dark), 14 full (bright); the lit side grows from the right. */
function moon(ctx, x, y, age) {
  const r = 5;
  ctx.fillStyle = '#3b3328';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  const theta = (2 * Math.PI * age) / 28;
  const lit = (1 - Math.cos(theta)) / 2;
  const light = '#efe3bf';
  const dark = '#3b3328';
  // The lit half (right while waxing, left while waning), then the terminator: an ellipse that
  // adds light past half (gibbous) or takes it back before half (crescent).
  const waxing = age < 14;
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.arc(x, y, r, -Math.PI / 2, Math.PI / 2, !waxing);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = lit > 0.5 ? light : dark;
  ctx.beginPath();
  ctx.ellipse(x, y, r * Math.abs(Math.cos(theta)), r, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Draw the almanac into `area` ({x, y, w}); returns the height used. */
export function drawAlmanac(ctx, game, area) {
  const days = forecast(game.day, game.seed, 14);
  ctx.fillStyle = P.ink;
  ctx.font = FONT.heading;
  ctx.fillText('Tide Almanac', area.x, area.y + 20);
  ctx.font = FONT.small;
  ctx.fillStyle = P.inkSoft;
  ctx.fillText('Each night’s high water up the shore', area.x, area.y + 40);

  const box = { x: area.x + 62, y: area.y + 64, w: area.w - 62, h: 112 };
  // The shore in section: dyke, saltings, mud.
  const dykeTop = rowY(box, game.farm.dykeRow);
  const dykeBottom = rowY(box, game.farm.dykeRow + 1);
  ctx.fillStyle = '#b9a173';
  ctx.fillRect(box.x, box.y, box.w, dykeTop - box.y);
  ctx.fillStyle = P.dyke;
  ctx.fillRect(box.x, dykeTop, box.w, dykeBottom - dykeTop);
  ctx.fillStyle = '#9aa06a';
  ctx.fillRect(box.x, dykeBottom, box.w, rowY(box, ROW_SEA) - dykeBottom);
  ctx.fillStyle = '#a2906c';
  ctx.fillRect(box.x, rowY(box, ROW_SEA), box.w, box.y + box.h - rowY(box, ROW_SEA));

  ctx.font = FONT.small;
  ctx.fillStyle = P.inkSoft;
  ctx.textAlign = 'right';
  ctx.fillText('dyke', box.x - 6, (dykeTop + dykeBottom) / 2 + 5);
  ctx.fillText('saltings', box.x - 6, (dykeBottom + rowY(box, ROW_SEA)) / 2 + 5);
  ctx.fillText('mud', box.x - 6, rowY(box, ROW_SEA) + 14);
  ctx.textAlign = 'left';

  const colW = box.w / 14;
  days.forEach((d, i) => {
    const x = box.x + i * colW;
    const top = Math.max(d.reach, game.farm.dykeRow + 1);
    const y = rowY(box, top);
    ctx.fillStyle = d.surge ? 'rgba(47,89,96,0.92)' : 'rgba(63,110,115,0.82)';
    ctx.fillRect(x + 2, y, colW - 4, box.y + box.h - y);
    ctx.fillStyle = P.foam;
    ctx.fillRect(x + 2, y, colW - 4, 2);
    if (d.rain) drop(ctx, x + colW / 2, box.y - 8);
    moon(ctx, x + colW / 2, box.y + box.h + 10, d.moon);
    if (i % 2 === 0) {
      ctx.fillStyle = i === 0 ? P.ink : P.inkSoft;
      ctx.font = FONT.small;
      ctx.textAlign = 'center';
      ctx.fillText(String(d.day), x + colW / 2, box.y + box.h + 32);
      ctx.textAlign = 'left';
    }
  });
  // Today.
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(box.x + 0.5, box.y - 18, colW, box.h + 56);
  ctx.font = FONT.small;
  ctx.fillStyle = P.inkSoft;
  ctx.fillText('day', area.x, box.y + box.h + 32);
  ctx.strokeStyle = P.paperEdge;
  ctx.lineWidth = 1;
  ctx.strokeRect(box.x, box.y, box.w, box.h);

  const today = days[0];
  const reachTop = Math.max(today.reach, game.farm.dykeRow + 1);
  const rows = reachTop < ROW_SEA ? `floods saltings to row ${reachTop}` : 'stays on the mud';
  ctx.fillStyle = P.ink;
  ctx.font = FONT.body;
  ctx.fillText(`Today: ${tideLabel(game.day, game.seed)}`, area.x, box.y + box.h + 60);
  ctx.font = FONT.small;
  ctx.fillStyle = P.inkSoft;
  ctx.fillText(`High water ${clockText(today.time)}, ${rows}`, area.x, box.y + box.h + 80);
  return box.y + box.h + 84 - area.y;
}

/** The days in the next fortnight whose tide reaches `row`. */
export function floodDays(game, row) {
  return forecast(game.day, game.seed, 14)
    .filter((d) => row > game.farm.dykeRow && row < ROW_SEA && row >= d.reach)
    .map((d) => d.day);
}
