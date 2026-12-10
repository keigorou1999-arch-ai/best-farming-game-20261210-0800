// Ebb Acre — hand-in program (Node 22, standard library only).
// Copies the static game (game/) and its screenshots (screenshots/) to /output and writes
// /output/dossier.json with the kit's buildDossier. Outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The scorer's caps: four screenshots of at most 256 KiB, 993 game entries, 48 MiB, 1000-byte paths. */
const GATE_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyFolder(name: string): void {
  const from = join(root, name);
  mkdirSync(join(outDir, name), { recursive: true });
  if (existsSync(from)) cpSync(from, join(outDir, name), { recursive: true });
}

mkdirSync(outDir, { recursive: true });
copyFolder('game');
copyFolder('screenshots');

try {
  const dossier = buildDossier(outDir, GATE_CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`main.ts: wrote game/, screenshots/ and dossier.json (${dossier.byteLength} bytes) to ${outDir}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
