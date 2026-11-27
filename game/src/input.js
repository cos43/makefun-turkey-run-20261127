// Keyboard and mouse, kept in one place. Keys are tracked as a live set so
// the game can ask "is jump held?" every frame; clicks report the canvas
// position so menus can hit-test their buttons.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set(); // edge-triggered: cleared by the game each frame
  let click = null; // {x, y} in canvas pixels, consumed by the game
  let mouse = { x: -1, y: -1 };

  const KEYMAP = {
    ArrowUp: 'jump',
    KeyW: 'jump',
    Space: 'jump',
    ArrowDown: 'slide',
    KeyS: 'slide',
    ShiftLeft: 'dash',
    ShiftRight: 'dash',
    KeyX: 'dash',
    Enter: 'confirm',
    KeyP: 'pause',
    KeyM: 'mute',
    KeyR: 'restart',
  };

  function onKeyDown(e) {
    const action = KEYMAP[e.code];
    if (!action) return;
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(action);
    keys.add(action);
  }
  function onKeyUp(e) {
    const action = KEYMAP[e.code];
    if (action) keys.delete(action);
  }
  function onClick(e) {
    const rect = canvas.getBoundingClientRect();
    const sx = canvas.width / rect.width;
    const sy = canvas.height / rect.height;
    click = { x: (e.clientX - rect.left) * sx, y: (e.clientY - rect.top) * sy };
  }
  function onMove(e) {
    const rect = canvas.getBoundingClientRect();
    mouse = {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('click', onClick);
  canvas.addEventListener('mousemove', onMove);

  return {
    held(action) {
      return keys.has(action);
    },
    // True once per physical press; the game calls this and then clears it.
    wasPressed(action) {
      return pressed.has(action);
    },
    takeClick() {
      const c = click;
      click = null;
      return c;
    },
    mouse() {
      return mouse;
    },
    endFrame() {
      pressed.clear();
    },
  };
}
