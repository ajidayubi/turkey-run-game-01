// Gobble Getaway — keyboard + mouse input. Jump is edge-triggered (a press
// counts once, consumed by the game loop); slide is held. Clicks report
// their canvas coordinates so title / end-screen buttons work with a mouse.
export function createInput() {
  return {
    jumpPressed: false,
    slideHeld: false,
    click: null, // {x, y} of the latest click, consumed by the loop
    keys: new Set(),
  };
}

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE_KEYS = new Set(['ArrowDown', 'KeyS']);

export function attachInput(input, canvas, hooks) {
  window.addEventListener('keydown', (e) => {
    if (JUMP_KEYS.has(e.code)) {
      if (!input.keys.has(e.code)) input.jumpPressed = true;
      e.preventDefault();
    }
    if (SLIDE_KEYS.has(e.code)) {
      input.slideHeld = true;
      e.preventDefault();
    }
    input.keys.add(e.code);
    if (hooks.onKey) hooks.onKey(e.code);
  });
  window.addEventListener('keyup', (e) => {
    if (SLIDE_KEYS.has(e.code)) input.slideHeld = false;
    input.keys.delete(e.code);
  });
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.click = {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
    if (hooks.onPointerDown) hooks.onPointerDown();
  });
  // A click on the canvas also jumps while playing (mouse play).
  canvas.addEventListener('click', () => {
    if (hooks.onCanvasClick) hooks.onCanvasClick();
  });
}

export function inRect(p, rect) {
  return p && p.x >= rect.x && p.x <= rect.x + rect.w && p.y >= rect.y && p.y <= rect.y + rect.h;
}
