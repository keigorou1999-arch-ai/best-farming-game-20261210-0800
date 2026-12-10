// Dev tool: play Ebb Acre in headless Chrome with real key and mouse events, from the title
// through tilling, sowing, watering, buying, shipping and sleeping, checking the state after
// each step and saving frames to the given folder. Exits 1 on a failed check or page error.
//   node tools/playtest.mjs [frameDir]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openBrowser, serveGame } from './browser.mjs';

const frameDir = process.argv[2] ?? '/tmp/ebb-playtest';
mkdirSync(frameDir, { recursive: true });
const port = 8900 + Math.floor(Math.random() * 90);
const server = await serveGame(port);
const b = await openBrowser(1280, 800);
let failures = 0;
const check = (label, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${detail ? ` (${detail})` : ''}`);
  if (!ok) failures += 1;
};
const state = (expr) => b.eval(`(() => { const ui = window.ebbAcre; const g = ui.game; return ${expr}; })()`);
const frame = async (name) => writeFileSync(join(frameDir, `${name}.jpg`), await b.shot('jpeg', 80));
/** Canvas pixel of a map tile's centre (the page is 1280x800, so the canvas is 1:1). */
const tileXY = (col, row) => [col * 40 + 20, 56 + row * 40 + 20];
const walk = async (code, ms) => b.key(code, ms);

try {
  await b.goto(`http://127.0.0.1:${port}/?seed=5`);
  check('title shows', (await state('ui.mode')) === 'title');
  await frame('00-title');
  await b.key('Enter');
  await b.sleep(150);
  check('new game starts on day 1', (await state('ui.mode + g.day')) === 'play1');

  // Walk down from the path into the field: the farmer starts at col 7, row 3.
  await walk('KeyS', 450);
  const pos = await state('[Math.floor(g.player.x / 40), Math.floor(g.player.y / 40)]');
  check('farmer walked south', pos[1] >= 4, `tile ${pos}`);

  // Till three tiles next to the farmer with the mouse.
  const [pc, pr] = pos;
  const targets = [[pc - 1, pr], [pc + 1, pr], [pc, pr + 1]];
  for (const [c, r] of targets) {
    await b.click(...tileXY(c, r));
    await b.sleep(380);
  }
  const tilled = await state(`[${targets.map(([c, r]) => `g.farm.tiles[${r} * 24 + ${c}].tilled`).join(',')}]`);
  check('hoe tilled the clicked tiles', tilled.every(Boolean), JSON.stringify(tilled));
  await frame('01-tilled');

  // Sow barley (tool 3) and water (tool 2).
  await b.key('Digit3');
  for (const [c, r] of targets) {
    await b.click(...tileXY(c, r));
    await b.sleep(380);
  }
  const sown = await state(`[${targets.map(([c, r]) => `g.farm.tiles[${r} * 24 + ${c}].plant?.type`).join(',')}]`);
  check('seed bag sowed barley', sown.every((t) => t === 'barley'), JSON.stringify(sown));
  check('three seeds used', (await state('g.seeds.barley')) === 3);
  await b.key('Digit2');
  for (const [c, r] of targets) {
    await b.click(...tileXY(c, r));
    await b.sleep(380);
  }
  check('can watered them', (await state(`g.farm.tiles[${pr} * 24 + ${pc - 1}].wet`)) === true);
  check('can used water', (await state('g.can')) === 17);
  await frame('02-sown-watered');

  // Seed switching with Q / E.
  await b.key('KeyE');
  check('E picks the next seed', (await state('g.seedType')) === 'beet');
  await b.key('KeyQ');

  // The merchant: buy a packet of barley.
  const coins = await state('g.coins');
  await b.key('KeyB');
  check('merchant opens', (await state('ui.mode')) === 'shop');
  await frame('03-merchant');
  const row = await state('ui.shopRows[0]');
  await b.click(row.x + 40, row.y + 20);
  await b.sleep(100);
  check('bought a barley packet', (await state('g.seeds.barley')) === 8 && (await state('g.coins')) === coins - 30);
  await b.key('Escape');
  check('merchant closes', (await state('ui.mode')) === 'play');

  // Sleep through four nights, watering each morning; the barley should ripen.
  for (let night = 0; night < 4; night += 1) {
    await b.key('Digit2');
    for (const [c, r] of targets) {
      await b.click(...tileXY(c, r));
      await b.sleep(360);
    }
    await b.key('KeyZ');
    await b.sleep(120);
    check(`night ${night + 1} report`, (await state('ui.mode')) === 'night');
    if (night === 0) await frame('04-night');
    await b.key('Space');
    await b.sleep(120);
  }
  const growth = await state(`g.farm.tiles[${pr} * 24 + ${pc - 1}].plant?.growth`);
  check('barley grew a night for each watered night', growth === 4, `growth ${growth}`);
  check('day advanced to 5', (await state('g.day')) === 5);

  // Harvest with the sickle and ship.
  await b.key('Digit4');
  for (const [c, r] of targets) {
    await b.click(...tileXY(c, r));
    await b.sleep(380);
  }
  check('sickle cut 6 barley', (await state('g.store.barley')) === 6, `store ${await state('JSON.stringify(g.store)')}`);
  await frame('05-harvest');
  await b.key('KeyF');
  check('crate loaded', (await state('g.crate.barley')) === 6);
  const before = await state('g.coins');
  await b.key('KeyZ');
  await b.sleep(100);
  check('crate sold at night', (await state('g.coins')) === before + 6 * 13, `coins ${await state('g.coins')}`);
  await b.key('Space');

  // Help card.
  await b.key('KeyH');
  check('help opens', (await state('ui.mode')) === 'help');
  await frame('06-help');
  await b.key('KeyH');

  // Hover a saltings tile: the message line reads its flood days.
  await b.move(...tileXY(6, 13));
  await b.sleep(2600);
  await frame('07-hover-saltings');

  // Reload: the title offers to continue the saved farm.
  const savedDay = await state('g.day');
  await b.goto(`http://127.0.0.1:${port}/?seed=5`);
  await b.key('Enter');
  check('continue restores the saved day', (await state('g.day')) === savedDay, `day ${await state('g.day')}`);

  // Sleep through the rest of the year to the Dyke Reeve's reckoning.
  for (let guard = 0; guard < 90 && (await state('ui.mode')) !== 'ledger'; guard += 1) {
    if ((await state('ui.mode')) === 'play') await b.key('KeyZ');
    else await b.key('Space');
  }
  check('year ends at the ledger', (await state('ui.mode')) === 'ledger', `mode ${await state('ui.mode')} day ${await state('g.day')}`);
  check('lease unpaid with a bare farm', (await state('g.over.paid')) === false);
  await frame('08-ledger');
  await b.key('Enter');
  check('a new year starts', (await state('ui.mode + g.day')) === 'play1');

  check('no page errors', b.logs.length === 0, b.logs.join(' | '));
} finally {
  b.close();
  server.close();
}
console.log(failures === 0 ? 'PLAYTEST PASSED' : `PLAYTEST FAILED: ${failures}`);
process.exit(failures === 0 ? 0 : 1);
