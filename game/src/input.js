// Keyboard and mouse. Held keys give a walking direction; presses and clicks are queued and
// taken once per frame by the loop. The mouse position is kept in canvas coordinates.

const DIRS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

export function createInput(canvas, toCanvas) {
  const held = new Set();
  const presses = [];
  const clicks = [];
  const mouse = { x: -1, y: -1, inside: false };
  let wheel = 0;

  window.addEventListener('keydown', (event) => {
    if (event.code in DIRS) held.add(event.code);
    else if (!event.repeat) presses.push(event.code);
    if (event.code in DIRS || event.code === 'Space' || event.code === 'Tab') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('pointermove', (event) => {
    const p = toCanvas(event.clientX, event.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
  });
  canvas.addEventListener('pointerleave', () => {
    mouse.inside = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toCanvas(event.clientX, event.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
    clicks.push({ x: p.x, y: p.y, button: event.button });
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('wheel', (event) => {
    wheel += Math.sign(event.deltaY);
    event.preventDefault();
  }, { passive: false });

  return {
    mouse,
    direction() {
      let x = 0;
      let y = 0;
      for (const code of held) {
        x += DIRS[code][0];
        y += DIRS[code][1];
      }
      return { x: Math.sign(x), y: Math.sign(y) };
    },
    takePresses() {
      return presses.splice(0, presses.length);
    },
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    takeWheel() {
      const w = wheel;
      wheel = 0;
      return w;
    },
  };
}
