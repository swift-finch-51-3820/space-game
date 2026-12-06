// DRIFTWARD — keyboard and mouse. Held keys for flying, edge-triggered
// presses for one-shot actions (scan, survey, screens), and canvas clicks
// reported in page pixels for the game to turn into chart coordinates.

export function createInput(canvas, onClick) {
  const down = new Set();
  const pressed = new Set();

  window.addEventListener('keydown', (ev) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(ev.code)) ev.preventDefault();
    if (!down.has(ev.code)) pressed.add(ev.code);
    down.add(ev.code);
  });
  window.addEventListener('keyup', (ev) => {
    down.delete(ev.code);
  });
  window.addEventListener('blur', () => {
    down.clear();
    pressed.clear();
  });

  canvas.addEventListener('mousedown', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((ev.clientY - rect.top) / rect.height) * canvas.height;
    onClick(x, y);
  });

  return {
    held: (code) => down.has(code),
    wasPressed: (code) => pressed.has(code),
    endFrame: () => pressed.clear(),
  };
}

// The flight keys accept both the letter and the arrow for each action.
export function thrustHeld(input) {
  return input.held('KeyW') || input.held('ArrowUp');
}
export function retroHeld(input) {
  return input.held('KeyS') || input.held('ArrowDown');
}
export function turnHeld(input) {
  const left = input.held('KeyA') || input.held('ArrowLeft');
  const right = input.held('KeyD') || input.held('ArrowRight');
  return (right ? 1 : 0) - (left ? 1 : 0);
}
