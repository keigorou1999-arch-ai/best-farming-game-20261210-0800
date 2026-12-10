// The parchment sheets laid over the map: the title, the merchant's list, the night report,
// the help card and the Dyke Reeve's reckoning at the year's end. Each draw returns the
// clickable rows it drew, so main.js can hit-test clicks against them.
import { FONT, LEASE_DUE, MAP, PALETTE as P, VIEW, YEAR_DAYS } from '../config.js';
import { clockText, highWaterRow, highWaterTime, isRainy, seasonName, tideLabel } from '../calendar.js';
import { CROPS, seasonList } from '../crops.js';
import { buyProblem, costOf, nameOf, SHOP } from '../economy.js';
import { coinIcon, paper } from './hud.js';
import { drawItemIcon, drawToolShape } from './sprites.js';

function sheet(ctx, w, h) {
  const x = Math.round(MAP.x + (MAP.width - w) / 2);
  const y = Math.round(MAP.y + (MAP.height - h) / 2);
  ctx.fillStyle = 'rgba(43,33,24,0.35)';
  ctx.fillRect(MAP.x, MAP.y, MAP.width, MAP.height);
  ctx.fillStyle = 'rgba(43,33,24,0.25)';
  ctx.fillRect(x + 6, y + 6, w, h);
  paper(ctx, x, y, w, h);
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 7, y + 7, w - 14, h - 14);
  return { x, y, w, h };
}

function lines(ctx, list, x, y, gap) {
  list.forEach((text, i) => ctx.fillText(text, x, y + i * gap));
}

export function drawTitle(ctx, hasSave) {
  const box = sheet(ctx, 600, 430);
  const cx = box.x + box.w / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = P.ink;
  ctx.font = FONT.title;
  ctx.fillText('Ebb Acre', cx, box.y + 84);
  ctx.font = FONT.heading;
  ctx.fillStyle = P.rust;
  ctx.fillText('farm the land the tide gives back', cx, box.y + 120);
  ctx.font = FONT.body;
  ctx.fillStyle = P.ink;
  lines(ctx, [
    'You hold 24 acres of reclaimed marsh on lease.',
    'Spring tides flood the saltings below the dyke:',
    'barley and kale burn in salt, samphire needs it.',
    `Read the almanac, plant to the moon, and pay the`,
    `Dyke Reeve ${LEASE_DUE} coins by the end of Day ${YEAR_DAYS}.`,
  ], cx, box.y + 166, 26);
  ctx.font = FONT.heading;
  ctx.fillText(hasSave ? 'Enter: continue      N: new farm' : 'Press Enter or click to begin', cx, box.y + 330);
  ctx.font = FONT.small;
  ctx.fillStyle = P.inkSoft;
  ctx.fillText('WASD walk · mouse aims · click uses tool · 1–4 tools · H help', cx, box.y + 372);
  ctx.textAlign = 'left';
}

export function drawHelp(ctx) {
  const box = sheet(ctx, 640, 470);
  ctx.fillStyle = P.ink;
  ctx.font = FONT.big;
  ctx.fillText('How the marsh works', box.x + 36, box.y + 56);
  ctx.font = FONT.body;
  lines(ctx, [
    'WASD / arrows walk. The mouse aims within reach; click or Space uses the tool.',
    '1 Hoe tills · 2 Can waters (fill it at the well) · 3 Seed bag sows · 4 Sickle cuts.',
    'Q / E or the wheel picks the seed. F at any time loads the harvest into the crate.',
    'The crate sells at night. B opens the merchant. Z sleeps and ends the day.',
    'A crop grows a day for each night it goes to bed watered. Rain waters all.',
    'The almanac shows how far up the saltings each night\'s high water climbs.',
    'Barley, kale and flax die in salt water. Sea beet takes a flood as a watering.',
    'Samphire grows only in the saltings, and only on nights the tide covers it.',
    'Each duck eats one barley from the store at night and lays an egg.',
    'Sheep graze the saltings; shear a full fleece with the sickle every 3 days.',
    'A new dyke turns saltings into safe field, but leaves less for samphire.',
  ], box.x + 36, box.y + 98, 30);
  ctx.font = FONT.small;
  ctx.fillStyle = P.inkSoft;
  ctx.fillText('H or Esc to close · M mutes', box.x + 36, box.y + 444);
}

/** The merchant's list. Returns [{ item, x, y, w, h }] rows for clicking. */
export function drawShop(ctx, game) {
  const box = sheet(ctx, 760, 620);
  ctx.fillStyle = P.ink;
  ctx.font = FONT.big;
  ctx.fillText("Merchant's list", box.x + 32, box.y + 50);
  ctx.font = FONT.small;
  ctx.fillStyle = P.inkSoft;
  ctx.fillText('click a line to buy · B or Esc to close', box.x + 260, box.y + 48);
  coinIcon(ctx, box.x + box.w - 120, box.y + 42, 11);
  ctx.font = FONT.heading;
  ctx.fillStyle = P.ink;
  ctx.fillText(String(game.coins), box.x + box.w - 102, box.y + 50);

  const rows = [];
  let y = box.y + 74;
  for (const item of SHOP) {
    const problem = buyProblem(item, game);
    const h = 46;
    ctx.fillStyle = problem ? 'rgba(184,155,102,0.18)' : 'rgba(217,164,65,0.16)';
    ctx.fillRect(box.x + 24, y, box.w - 48, h - 4);
    ctx.save();
    ctx.translate(box.x + 50, y + 21);
    if (item.kind === 'seed') drawItemIcon(ctx, item.crop, 0, 0, 34, true);
    else if (item.id === 'can' || item.id === 'hoe') {
      ctx.translate(0, 14);
      drawToolShape(ctx, item.id, 1.1);
    } else if (item.id === 'duck' || item.id === 'sheep') drawItemIcon(ctx, item.id === 'duck' ? 'egg' : 'wool', 0, 0, 30);
    else {
      ctx.fillStyle = P.dyke;
      ctx.fillRect(-16, -8, 32, 16);
      ctx.fillStyle = P.grass;
      ctx.fillRect(-16, -8, 32, 5);
    }
    ctx.restore();
    ctx.globalAlpha = problem ? 0.55 : 1;
    ctx.fillStyle = P.ink;
    ctx.font = FONT.body;
    ctx.fillText(item.name, box.x + 84, y + 19);
    ctx.font = FONT.small;
    ctx.fillStyle = P.inkSoft;
    const detail = item.kind === 'seed'
      ? `${CROPS[item.crop].days} days · sells ${CROPS[item.crop].price} x${CROPS[item.crop].yield} · ${seasonList(item.crop)} · ${CROPS[item.crop].note}`
      : item.text;
    ctx.fillText(detail, box.x + 84, y + 37);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'right';
    ctx.font = FONT.heading;
    ctx.fillStyle = problem ? P.inkSoft : P.ink;
    ctx.fillText(problem ?? `${costOf(item, game)}`, box.x + box.w - 36, y + 29);
    ctx.textAlign = 'left';
    rows.push({ item, x: box.x + 24, y, w: box.w - 48, h: h - 4 });
    y += h;
  }
  return rows;
}

export function drawNight(ctx, report, game) {
  const box = sheet(ctx, 680, 560);
  ctx.fillStyle = P.ink;
  ctx.font = FONT.big;
  ctx.fillText(`Night of Day ${report.day}`, box.x + 34, box.y + 56);
  ctx.font = FONT.body;
  const sold = report.sale.lines.length === 0
    ? 'The crate was empty.'
    : `Sold ${report.sale.lines.map((l) => `${l.count} ${nameOf(l.type)}`).join(', ')}: +${report.sale.total}`;
  const reach = Math.max(report.reachRow, game.farm.dykeRow + 1);
  const out = [
    sold,
    `${report.tide}${report.rain ? ' and rain' : ''}: ${reach < 15 ? `the sea covered the saltings to row ${reach}` : 'the sea kept to the mud'}.`,
    `${report.fields.grew} plants grew · ${report.fields.ripe} ripe by morning${report.fields.burnt ? ` · ${report.fields.burnt} burnt by salt` : ''}${report.fields.withered ? ` · ${report.fields.withered} withered with the season` : ''}.`,
  ];
  if (report.animals.fed + report.animals.hungry > 0) {
    out.push(`Ducks: ${report.animals.eggs} eggs laid${report.animals.hungry ? `, ${report.animals.hungry} went hungry (no barley)` : ''}.`);
  }
  if (report.animals.fleeces) out.push(`${report.animals.fleeces} fleece ready to shear.`);
  if (report.seasonTurns) out.push(`The season turns. Out-of-season crops wither.`);
  if (report.lateNight) out.push('You worked past midnight: less strength tomorrow.');
  lines(ctx, out, box.x + 34, box.y + 104, 32);
  if (!report.final) {
    // Tomorrow's page of the almanac, so the next morning can be planned tonight.
    const next = report.day + 1;
    const reachNext = Math.max(highWaterRow(next, game.seed), game.farm.dykeRow + 1);
    const y = box.y + 104 + out.length * 32 + 14;
    ctx.fillStyle = P.paperEdge;
    ctx.fillRect(box.x + 34, y - 18, box.w - 68, 2);
    ctx.font = FONT.heading;
    ctx.fillStyle = P.ink;
    ctx.fillText(`Day ${next}, ${seasonName(next)}`, box.x + 34, y + 12);
    ctx.font = FONT.body;
    lines(ctx, [
      `${tideLabel(next, game.seed)} at ${clockText(highWaterTime(next, game.seed))}: ${reachNext < 15 ? `saltings under water to row ${reachNext}` : 'saltings stay dry'}.`,
      isRainy(next, game.seed) ? 'Rain is due: it waters every tilled tile.' : 'No rain due: carry water from the well.',
      `Purse ${game.coins} of the ${LEASE_DUE} lease, ${YEAR_DAYS - report.day} days to find it.`,
    ], box.x + 34, y + 44, 30);
  }
  ctx.font = FONT.heading;
  ctx.fillStyle = P.rust;
  if (report.final) ctx.fillText('Press Space for the Dyke Reeve', box.x + 34, box.y + box.h - 34);
  else ctx.fillText(`Press Space to wake on Day ${report.day + 1}`, box.x + 34, box.y + box.h - 34);
}

export function drawLedger(ctx, game) {
  const over = game.over;
  const box = sheet(ctx, 620, 440);
  const cx = box.x + box.w / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = P.ink;
  ctx.font = FONT.title;
  ctx.fillText(over.paid ? 'Lease paid' : 'Lease unpaid', cx, box.y + 92);
  ctx.font = FONT.body;
  lines(ctx, over.paid ? [
    `The Dyke Reeve takes ${LEASE_DUE} coins and renews your lease.`,
    `You keep ${over.coins} coins for next year's seed.`,
  ] : [
    `The Dyke Reeve wanted ${LEASE_DUE}; you held ${over.coins}.`,
    'The marsh goes back to the parish. Try another year.',
  ], cx, box.y + 140, 28);
  ctx.textAlign = 'left';
  ctx.font = FONT.body;
  lines(ctx, [
    `Earned at market: ${over.stats.earned}`,
    `Spent on seed and works: ${over.stats.spent}`,
    `Harvested: ${over.stats.harvested} · tiles tilled: ${over.stats.tilled}`,
    `Crops lost to salt: ${over.stats.burnt}`,
  ], box.x + 80, box.y + 226, 30);
  ctx.textAlign = 'center';
  ctx.font = FONT.heading;
  ctx.fillStyle = P.rust;
  ctx.fillText('Press Enter for a new year', cx, box.y + 400);
  ctx.textAlign = 'left';
}

export function drawToastBox(ctx, text) {
  ctx.font = FONT.body;
  const w = ctx.measureText(text).width + 40;
  const x = (VIEW.width - 320 - w) / 2;
  paper(ctx, x, MAP.y + 12, w, 38);
  ctx.fillStyle = P.ink;
  ctx.fillText(text, x + 20, MAP.y + 37);
}
