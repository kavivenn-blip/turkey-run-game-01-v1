// Keyboard and mouse input. One job: turn keys and clicks into the small
// input object the world steps on. Space / Up / click jumps, Shift sprints,
// Down / S hides, Enter starts and restarts.
export function createInput() {
  const input = {
    left: false,
    right: false,
    jump: false,
    sprint: false,
    hide: false,
    enter: false,
    // True for one frame when the player asks to start or restart.
    startPressed: false,
  };

  const keys = new Set();

  function refresh() {
    input.left = keys.has('ArrowLeft') || keys.has('KeyA');
    input.right = keys.has('ArrowRight') || keys.has('KeyD');
    input.jump = keys.has('Space') || keys.has('ArrowUp') || keys.has('KeyW');
    input.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
    input.hide = keys.has('ArrowDown') || keys.has('KeyS');
  }

  window.addEventListener('keydown', (event) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.code === 'Enter') input.startPressed = true;
    if (!event.repeat) keys.add(event.code);
    refresh();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    refresh();
  });
  window.addEventListener('blur', () => {
    keys.clear();
    refresh();
  });

  // A click jumps when a run is going, and starts one otherwise.
  window.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    input.startPressed = true;
    keys.add('Space');
    refresh();
  });
  window.addEventListener('mouseup', () => {
    keys.delete('Space');
    refresh();
  });

  return input;
}
