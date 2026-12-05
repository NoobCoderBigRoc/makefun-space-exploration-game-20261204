// Spiral Reach Survey - keyboard and mouse input.
// Keeps a live set of held keys, exposes thrust axes and one-shot key
// presses (pause, restart, mute, confirm), and collects mouse clicks with
// their stage coordinates so menus can be clicked as well as keyed.

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const clicks = [];
  let mouse = { x: 0, y: 0 };

  function stagePos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!held.has(event.code)) pressed.add(event.code);
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('mousemove', (event) => { mouse = stagePos(event); });
  canvas.addEventListener('mousedown', (event) => { clicks.push(stagePos(event)); });

  return {
    // Continuous thrust axes in -1..1 from WASD or the arrow keys.
    axes() {
      const x = (held.has('KeyD') || held.has('ArrowRight') ? 1 : 0)
        - (held.has('KeyA') || held.has('ArrowLeft') ? 1 : 0);
      const y = (held.has('KeyS') || held.has('ArrowDown') ? 1 : 0)
        - (held.has('KeyW') || held.has('ArrowUp') ? 1 : 0);
      return { x, y };
    },
    brake() { return held.has('Space'); },
    scanHeld() { return held.has('Space'); },
    // One-shot press check: true only on the frame after the key went down.
    wasPressed(code) {
      if (pressed.has(code)) { pressed.delete(code); return true; }
      return false;
    },
    anyConfirm() {
      return this.wasPressed('Enter') || this.wasPressed('Space');
    },
    takeClicks() {
      const out = clicks.slice();
      clicks.length = 0;
      return out;
    },
    mousePos() { return mouse; },
    clearPresses() { pressed.clear(); },
  };
}
