// Ducks and sheep. Ducks live in the run by the pond: each morning one eats a sheaf of barley
// from the store and lays an egg; unfed, it lays nothing. Sheep graze the saltings for free and
// grow a fleece every three days; on a flood tide they climb onto the dyke.
import { DUCK_RUN, TILE } from './config.js';
import { floodsAt } from './farm.js';

export const FLEECE_DAYS = 3;

function runPoint(rng) {
  return {
    x: (DUCK_RUN.col + 0.3 + rng() * (DUCK_RUN.w - 0.6)) * TILE,
    y: (DUCK_RUN.row + 0.3 + rng() * (DUCK_RUN.h - 0.6)) * TILE,
  };
}

function marshPoint(farm, rng, avoidFlood, reachRow) {
  const top = farm.dykeRow + 1;
  let row = top + Math.floor(rng() * Math.max(1, 14 - top + 1));
  if (avoidFlood && floodsAt(farm, row, reachRow)) row = farm.dykeRow;
  const col = 1 + Math.floor(rng() * 22);
  return { x: (col + 0.5) * TILE, y: (row + 0.5) * TILE };
}

export function addDuck(animals, rng) {
  const p = runPoint(rng);
  animals.ducks.push({ x: p.x, y: p.y, tx: p.x, ty: p.y, wait: rng() * 2, fed: true, face: 1 });
}

export function addSheep(animals, farm, rng) {
  const p = marshPoint(farm, rng, false, 99);
  animals.sheep.push({ x: p.x, y: p.y, tx: p.x, ty: p.y, wait: rng() * 3, fleece: 1, face: 1 });
}

export function createAnimals() {
  return { ducks: [], sheep: [], eggs: [] };
}

function walk(beast, dt, speed, pick, rng) {
  if (beast.wait > 0) {
    beast.wait -= dt;
    return;
  }
  const dx = beast.tx - beast.x;
  const dy = beast.ty - beast.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 2) {
    const p = pick();
    beast.tx = p.x;
    beast.ty = p.y;
    beast.wait = 0.8 + rng() * 2.5;
    return;
  }
  const step = Math.min(dist, speed * dt);
  beast.x += (dx / dist) * step;
  beast.y += (dy / dist) * step;
  if (Math.abs(dx) > 1) beast.face = dx > 0 ? 1 : -1;
}

/** Animals wander; sheep keep off the rows the sea is covering now. */
export function updateAnimals(animals, farm, dt, rng, tideRowNow) {
  for (const duck of animals.ducks) walk(duck, dt, 28, () => runPoint(rng), rng);
  for (const sheep of animals.sheep) {
    if (floodsAt(farm, Math.floor(sheep.ty / TILE), tideRowNow)) {
      sheep.ty = (farm.dykeRow + 0.5) * TILE;
      sheep.wait = 0;
    }
    walk(sheep, dt, 18, () => marshPoint(farm, rng, true, tideRowNow), rng);
  }
}

/**
 * The animals' night. Ducks eat barley from `store` (one each, while it lasts) and fed ducks lay
 * an egg in the run; sheep grow fleece. Returns { fed, hungry, eggs, fleeces }.
 */
export function animalsNight(animals, store, rng) {
  const report = { fed: 0, hungry: 0, eggs: 0, fleeces: 0 };
  for (const duck of animals.ducks) {
    if ((store.barley ?? 0) > 0) {
      store.barley -= 1;
      duck.fed = true;
      report.fed += 1;
      const p = runPoint(rng);
      animals.eggs.push({ x: p.x, y: p.y });
      report.eggs += 1;
    } else {
      duck.fed = false;
      report.hungry += 1;
    }
  }
  for (const sheep of animals.sheep) {
    if (sheep.fleece < FLEECE_DAYS) {
      sheep.fleece += 1;
      if (sheep.fleece === FLEECE_DAYS) report.fleeces += 1;
    }
  }
  return report;
}

/** Pick up every egg within `radius` pixels of (x, y); returns how many. */
export function gatherEggs(animals, x, y, radius) {
  const before = animals.eggs.length;
  animals.eggs = animals.eggs.filter((egg) => Math.hypot(egg.x - x, egg.y - y) > radius);
  return before - animals.eggs.length;
}

/** The sheep with a full fleece nearest (x, y) within `radius`, or null. */
export function sheepToShear(animals, x, y, radius) {
  let best = null;
  let bestDist = radius;
  for (const sheep of animals.sheep) {
    const d = Math.hypot(sheep.x - x, sheep.y - y);
    if (sheep.fleece >= FLEECE_DAYS && d <= bestDist) {
      best = sheep;
      bestDist = d;
    }
  }
  return best;
}
