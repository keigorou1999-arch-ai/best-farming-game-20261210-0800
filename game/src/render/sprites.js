// Everything that stands on the land, drawn from shapes: the five crops at each growth stage
// (and dead), the farmer with the tool in hand mid-swing, ducks, sheep, eggs, and the small
// icons the store and hotbar use for seed, harvest and tools.
import { PALETTE as P, TILE } from '../config.js';
import { CROPS, stageOf } from '../crops.js';

const T = TILE;

function stalk(ctx, x, y, height, lean, color, width = 2) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + lean * 0.3, y - height * 0.6, x + lean, y - height);
  ctx.stroke();
}

function leaf(ctx, x, y, length, angle, color, width = 0.42) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -length / 2, length * width, length / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function mound(ctx, x, y, seedColor) {
  ctx.fillStyle = 'rgba(40,22,12,0.45)';
  ctx.beginPath();
  ctx.ellipse(x, y - 2, 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = seedColor;
  ctx.fillRect(x - 4, y - 4, 3, 3);
  ctx.fillRect(x + 2, y - 3, 3, 3);
}

function shoot(ctx, x, y) {
  stalk(ctx, x, y, 8, 0, P.leaf);
  leaf(ctx, x, y - 7, 8, -0.9, P.leafLight);
  leaf(ctx, x, y - 7, 8, 0.9, P.leafLight);
}

const SEED_COLOR = { barley: '#e2c477', beet: '#7a2a2a', samphire: '#7fae4a', kale: '#3f5e4a', flax: '#a0703a' };

function barley(ctx, x, y, stage) {
  const ripe = stage === 4;
  const green = ripe ? '#c99a3a' : P.leaf;
  const n = stage === 2 ? 4 : 6;
  for (let i = 0; i < n; i += 1) {
    const dx = (i - (n - 1) / 2) * 4;
    const h = stage === 2 ? 14 : 24 + (i % 2) * 4;
    stalk(ctx, x + dx, y, h, dx * 0.4 + (ripe ? 3 : 0), green);
    if (stage >= 3) {
      ctx.fillStyle = ripe ? P.ochre : '#9bb85a';
      ctx.save();
      ctx.translate(x + dx + dx * 0.4 + (ripe ? 3 : 0), y - h);
      ctx.rotate(ripe ? 0.5 : 0.15);
      ctx.fillRect(-2, -8, 4, 10);
      if (ripe) {
        ctx.strokeStyle = '#e8cf86';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(3, -15);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}

function beet(ctx, x, y, stage) {
  if (stage === 4) {
    ctx.fillStyle = '#8e2436';
    ctx.beginPath();
    ctx.ellipse(x, y - 4, 9, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b8455a';
    ctx.fillRect(x - 4, y - 8, 3, 3);
  }
  const size = stage === 2 ? 11 : stage === 3 ? 16 : 19;
  const stem = stage >= 3 ? '#a8344a' : P.leaf;
  for (const a of [-0.8, -0.3, 0.25, 0.75]) {
    stalk(ctx, x, y - 6, size * 0.5, a * 10, stem);
    leaf(ctx, x + a * 9, y - 6 - size * 0.4, size, a, stage === 4 ? '#3f7a3a' : P.leaf, 0.5);
  }
}

function samphire(ctx, x, y, stage) {
  const color = stage === 4 ? '#7fc04a' : '#6a9e3e';
  const n = stage === 2 ? 3 : stage === 3 ? 5 : 7;
  for (let i = 0; i < n; i += 1) {
    const dx = (i - (n - 1) / 2) * 4.5;
    const h = 10 + stage * 4 + (i % 2) * 3;
    ctx.fillStyle = color;
    for (let s = 0; s < h; s += 5) {
      ctx.fillRect(x + dx - 2 + (s % 10 === 0 ? 0 : 1), y - s - 5, 4, 4);
    }
    if (stage === 4) {
      ctx.fillStyle = '#b9483e';
      ctx.fillRect(x + dx - 1, y - h - 4, 3, 3);
    }
  }
}

function kale(ctx, x, y, stage) {
  const size = stage === 2 ? 10 : stage === 3 ? 15 : 20;
  const color = stage === 4 ? '#4d7468' : '#5c8466';
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    ctx.fillStyle = i % 2 === 0 ? color : '#6e957a';
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * size * 0.45, y - size * 0.5 + Math.sin(a) * size * 0.3, size * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 4) {
    ctx.strokeStyle = '#7b4a8a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - 2);
    ctx.lineTo(x - 8, y - 16);
    ctx.moveTo(x, y - 2);
    ctx.lineTo(x + 8, y - 16);
    ctx.stroke();
  }
}

function flax(ctx, x, y, stage) {
  const n = 5;
  for (let i = 0; i < n; i += 1) {
    const dx = (i - 2) * 5;
    const h = stage === 2 ? 14 : stage === 3 ? 24 : 30 - (i % 2) * 4;
    stalk(ctx, x + dx, y, h, dx * 0.2, '#6d8f45', 1.5);
    if (stage === 3) {
      ctx.fillStyle = '#8fae5a';
      ctx.fillRect(x + dx + dx * 0.2 - 2, y - h - 3, 4, 4);
    }
    if (stage === 4) {
      const fx = x + dx + dx * 0.2;
      const fy = y - h;
      ctx.fillStyle = '#5b7fc4';
      for (let p = 0; p < 5; p += 1) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(a) * 3, fy + Math.sin(a) * 3, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f2e6c9';
      ctx.fillRect(fx - 1, fy - 1, 2, 2);
    }
  }
}

const DRAW = { barley, beet, samphire, kale, flax };

/** A plant on tile (col, row): drawn standing on the tile's lower third. */
export function drawPlant(ctx, plant, col, row, sway) {
  const x = col * T + T / 2 + sway;
  const y = row * T + T - 7;
  if (plant.dead) {
    ctx.strokeStyle = plant.dead === 'salt' ? '#9b8b6a' : '#7a5a34';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const dx of [-6, -1, 5]) {
      ctx.moveTo(x + dx, y);
      ctx.quadraticCurveTo(x + dx + 2, y - 10, x + dx + 9, y - 8);
    }
    ctx.stroke();
    if (plant.dead === 'salt') {
      ctx.fillStyle = P.salt;
      ctx.fillRect(x - 8, y - 2, 16, 3);
    }
    return;
  }
  const stage = stageOf(plant);
  if (stage === 0) mound(ctx, x, y, SEED_COLOR[plant.type]);
  else if (stage === 1) shoot(ctx, x, y);
  else DRAW[plant.type](ctx, x, y, stage);
  if (stage === 4) {
    // A ripe crop gets a small ochre tag peg so ripeness reads at a glance.
    ctx.fillStyle = P.ink;
    ctx.fillRect(col * T + T - 8, row * T + 4, 2, 10);
    ctx.fillStyle = P.ochre;
    ctx.fillRect(col * T + T - 8, row * T + 4, 6, 5);
  }
}

// ---- tools, as held and as icons ----

export function drawToolShape(ctx, id, scale = 1) {
  ctx.save();
  ctx.scale(scale, scale);
  if (id === 'hoe') {
    ctx.fillStyle = '#8a5a30';
    ctx.fillRect(-1.5, -24, 3, 26);
    ctx.fillStyle = '#7b8288';
    ctx.fillRect(-1.5, -26, 11, 5);
    ctx.fillStyle = '#5b6066';
    ctx.fillRect(7, -26, 3, 9);
  } else if (id === 'can') {
    ctx.fillStyle = '#b8743a';
    ctx.fillRect(-7, -14, 13, 12);
    ctx.fillStyle = '#8e5526';
    ctx.fillRect(-7, -14, 13, 3);
    ctx.strokeStyle = '#8e5526';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(6, -6);
    ctx.lineTo(14, -14);
    ctx.moveTo(-6, -13);
    ctx.quadraticCurveTo(-1, -22, 4, -13);
    ctx.stroke();
  } else if (id === 'seed') {
    ctx.fillStyle = '#b89a62';
    ctx.beginPath();
    ctx.ellipse(0, -8, 8, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8c6c3a';
    ctx.fillRect(-4, -18, 8, 4);
    ctx.fillStyle = '#6d5028';
    ctx.fillRect(-3, -9, 2, 2);
    ctx.fillRect(2, -6, 2, 2);
  } else {
    ctx.fillStyle = '#8a5a30';
    ctx.fillRect(-1.5, -10, 3, 12);
    ctx.strokeStyle = '#9aa1a6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(5, -14, 8, Math.PI * 0.9, Math.PI * 2.15);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * The farmer at (x, y) (feet), facing `face`, mid-swing at `swing` (0..1, or -1), holding `tool`.
 * The tool rotates from raised to struck, towards the way the farmer faces.
 */
/** The tool's angle through a swing: wound back over the first 40%, struck down by 60%, held after. */
function swingAngle(swing) {
  const rest = 0.35;
  const raised = -2.0;
  const struck = 1.45;
  if (swing < 0) return rest;
  if (swing < 0.4) return rest + (raised - rest) * (swing / 0.4);
  if (swing < 0.6) return raised + (struck - raised) * ((swing - 0.4) / 0.2);
  return struck;
}

export function drawFarmer(ctx, player, tool, swing) {
  ctx.save();
  ctx.translate(Math.round(player.x), Math.round(player.y) + 10);
  ctx.scale(1.35, 1.35);
  drawFarmerBody(ctx, player, tool, swing);
  ctx.restore();
}

function drawFarmerBody(ctx, player, tool, swing) {
  const x = 0;
  const y = 0;
  const face = player.face;
  const step = player.walk > 0 ? Math.sin(player.walk * 14) * 2 : 0;
  // Shadow.
  ctx.fillStyle = 'rgba(43,33,24,0.25)';
  ctx.beginPath();
  ctx.ellipse(x, y, 12, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Boots and trousers.
  ctx.fillStyle = '#3b2a1c';
  ctx.fillRect(x - 7, y - 5 + step, 6, 5);
  ctx.fillRect(x + 1, y - 5 - step, 6, 5);
  ctx.fillStyle = '#4e5a3a';
  ctx.fillRect(x - 7, y - 14, 14, 10);
  // Smock.
  ctx.fillStyle = P.rust;
  ctx.fillRect(x - 9, y - 29, 18, 17);
  ctx.fillStyle = '#8e3a24';
  ctx.fillRect(x - 9, y - 16, 18, 3);
  // Head and hat.
  ctx.fillStyle = '#e0b48a';
  ctx.fillRect(x - 6, y - 39, 12, 11);
  if (face.y >= 0 && face.x === 0) {
    ctx.fillStyle = P.ink;
    ctx.fillRect(x - 4, y - 34, 2, 2);
    ctx.fillRect(x + 2, y - 34, 2, 2);
  } else if (face.x !== 0) {
    ctx.fillStyle = P.ink;
    ctx.fillRect(x + face.x * 3, y - 34, 2, 2);
  }
  ctx.fillStyle = P.straw;
  ctx.fillRect(x - 13, y - 41, 26, 4);
  ctx.fillRect(x - 7, y - 47, 14, 7);
  ctx.fillStyle = '#a8482e';
  ctx.fillRect(x - 7, y - 42, 14, 2);

  // Arm and tool.
  const side = face.x !== 0 ? face.x : 1;
  const hand = { x: x + side * 9, y: y - 22 };
  const angle = side * swingAngle(swing);
  if (face.y < 0) hand.y -= 4;
  if (swing >= 0.4 && swing < 0.9) {
    // The motion arc the tool head sweeps through.
    ctx.strokeStyle = `rgba(242,230,201,${0.9 - swing * 0.8})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    const a0 = -Math.PI / 2 + side * -2.0;
    const a1 = -Math.PI / 2 + side * swingAngle(swing);
    ctx.arc(hand.x, hand.y + 2, 26, Math.min(a0, a1), Math.max(a0, a1));
    ctx.stroke();
  }
  ctx.fillStyle = '#e0b48a';
  ctx.fillRect(hand.x - 3, hand.y - 2, 6, 6);
  ctx.save();
  ctx.translate(hand.x, hand.y + 2);
  ctx.rotate(angle);
  drawToolShape(ctx, tool === 'seed' ? 'seed' : tool, 1);
  ctx.restore();
}

export function drawDuck(ctx, duck, time) {
  const x = Math.round(duck.x);
  const y = Math.round(duck.y) + Math.sin(time * 5 + duck.x) * 0.6;
  ctx.fillStyle = 'rgba(43,33,24,0.2)';
  ctx.fillRect(x - 8, y + 6, 16, 3);
  ctx.fillStyle = duck.fed ? '#f4efe2' : '#d9d1bd';
  ctx.beginPath();
  ctx.ellipse(x, y, 9, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + duck.face * 7, y - 6, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = P.ochre;
  ctx.fillRect(x + duck.face * 10 - (duck.face < 0 ? 5 : 0), y - 7, 5, 3);
  ctx.fillStyle = P.ink;
  ctx.fillRect(x + duck.face * 8, y - 8, 2, 2);
}

export function drawSheep(ctx, sheep) {
  const x = Math.round(sheep.x);
  const y = Math.round(sheep.y);
  const fluff = 7 + sheep.fleece * 2;
  ctx.fillStyle = 'rgba(43,33,24,0.2)';
  ctx.fillRect(x - 12, y + 8, 24, 3);
  ctx.fillStyle = '#3b2f28';
  ctx.fillRect(x - 8, y + 2, 3, 8);
  ctx.fillRect(x + 5, y + 2, 3, 8);
  ctx.fillStyle = '#efe6d2';
  for (const [dx, dy] of [[-6, 0], [0, -3], [6, 0], [0, 2]]) {
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, fluff * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#3b2f28';
  ctx.fillRect(x + sheep.face * (fluff + 2) - 4, y - 6, 8, 9);
  if (sheep.fleece >= 3) {
    ctx.fillStyle = P.ochre;
    ctx.fillRect(x - 2, y - fluff - 10, 4, 6);
  }
}

export function drawEgg(ctx, egg) {
  ctx.fillStyle = '#f6f0dc';
  ctx.beginPath();
  ctx.ellipse(egg.x, egg.y, 4, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b89b66';
  ctx.lineWidth = 1;
  ctx.stroke();
}

/** An icon for a crop's harvest, a seed packet, an egg or a fleece, centred at (x, y) in a box of `size`. */
export function drawItemIcon(ctx, type, x, y, size, asSeed = false) {
  const s = size / 40;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (asSeed) {
    ctx.fillStyle = '#e8d8ae';
    ctx.fillRect(-12, -15, 24, 30);
    ctx.strokeStyle = P.inkSoft;
    ctx.lineWidth = 2;
    ctx.strokeRect(-12, -15, 24, 30);
    ctx.save();
    ctx.translate(0, 9);
    ctx.scale(0.55, 0.55);
    DRAW[type]?.(ctx, 0, 0, 4);
    ctx.restore();
  } else if (type === 'egg') {
    drawEgg(ctx, { x: 0, y: 0 });
    ctx.scale(1.6, 1.6);
    drawEgg(ctx, { x: 0, y: 0 });
  } else if (type === 'wool') {
    ctx.fillStyle = '#efe6d2';
    for (const [dx, dy] of [[-7, 2], [0, -5], [7, 2], [0, 6]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = P.inkSoft;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 1.5);
    ctx.stroke();
  } else if (CROPS[type]) {
    ctx.translate(0, 14);
    DRAW[type](ctx, 0, 0, 4);
  }
  ctx.restore();
}
