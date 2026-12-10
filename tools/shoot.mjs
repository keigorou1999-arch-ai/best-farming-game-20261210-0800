// Dev tool: render each scene listed in shots.json in headless Chrome at 1280x800 and save it
// as JPEG in the given folder (default screenshots/). Prints any page error.
//   node tools/shoot.mjs [outDir]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openBrowser, serveGame } from './browser.mjs';

const outDir = process.argv[2] ?? 'screenshots';
const shots = JSON.parse(readFileSync(new URL('../shots.json', import.meta.url), 'utf8'));
mkdirSync(outDir, { recursive: true });
const port = 8700 + Math.floor(Math.random() * 200);
const server = await serveGame(port);
const browser = await openBrowser(1280, 800);
try {
  for (const shot of shots) {
    await browser.goto(`http://127.0.0.1:${port}/${shot.query}`);
    let quality = 90;
    let bytes = await browser.shot('jpeg', quality);
    while (bytes.length > 250 * 1024 && quality > 50) {
      quality -= 5;
      bytes = await browser.shot('jpeg', quality);
    }
    writeFileSync(join(outDir, shot.name), bytes);
    console.log(`${shot.name}: ${bytes.length} bytes (q${quality})`);
  }
  if (browser.logs.length) console.log(browser.logs.join('\n'));
} finally {
  browser.close();
  server.close();
}
