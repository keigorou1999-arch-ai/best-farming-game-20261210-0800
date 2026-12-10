// Short-lived feedback on the map: clods of earth from the hoe, drops from the can, chaff from
// the sickle, and floating words ("+2 Barley") that rise and fade where a tool landed.
import { TILE } from './config.js';

const COLORS = {
  dirt: ['#6b4226', '#8a5a34', '#4a2c18'],
  splash: ['#9cc3c6', '#d8ecea', '#6fa2a8'],
  sow: ['#e2c477', '#c9a66b'],
  cut: ['#e8cf86', '#8db352', '#c99a3a'],
  shear: ['#efe6d2', '#ffffff'],
  fill: ['#9cc3c6', '#d8ecea'],
};

export function createFx() {
  return { bits: [], words: [] };
}

/** Burst of particles over a tile, in the style of `kind`. */
export function burst(fx, kind, col, row, rng) {
  const palette = COLORS[kind];
  if (!palette) return;
  const cx = (col + 0.5) * TILE;
  const cy = (row + 0.6) * TILE;
  const count = kind === 'splash' ? 14 : 10;
  for (let i = 0; i < count; i += 1) {
    const angle = -Math.PI / 2 + (rng() - 0.5) * 2.4;
    const speed = 50 + rng() * 90;
    fx.bits.push({
      x: cx + (rng() - 0.5) * 16,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.45 + rng() * 0.3,
      color: palette[i % palette.length],
      size: kind === 'splash' ? 3 : 4,
    });
  }
}

export function floatWord(fx, text, x, y, color = '#2b2118') {
  fx.words.push({ text, x, y, life: 1.3, color });
}

export function updateFx(fx, dt) {
  for (const b of fx.bits) {
    b.life -= dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vy += 320 * dt;
  }
  fx.bits = fx.bits.filter((b) => b.life > 0);
  for (const w of fx.words) {
    w.life -= dt;
    w.y -= 26 * dt;
  }
  fx.words = fx.words.filter((w) => w.life > 0);
}

export function drawFx(ctx, fx, font) {
  for (const b of fx.bits) {
    ctx.globalAlpha = Math.min(1, b.life * 3);
    ctx.fillStyle = b.color;
    ctx.fillRect(Math.round(b.x), Math.round(b.y), b.size, b.size);
  }
  ctx.globalAlpha = 1;
  ctx.font = font;
  ctx.textAlign = 'center';
  for (const w of fx.words) {
    ctx.globalAlpha = Math.min(1, w.life * 2);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#f2e6c9';
    ctx.strokeText(w.text, w.x, w.y);
    ctx.fillStyle = w.color;
    ctx.fillText(w.text, w.x, w.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}
