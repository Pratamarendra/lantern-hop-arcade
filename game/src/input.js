// Keyboard and pointer input. Jump, start and pause are one-shot
// presses, queued as bit flags and taken once by the loop, so a press
// between two frames is never lost and never counted twice. The
// lantern needs every jump press (it can jump twice in the air), so
// jump presses are counted, not just flagged.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const JUMP = new Set(['Space', 'ArrowUp', 'KeyW']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let actions = 0;
  let jumps = 0;

  window.addEventListener('keydown', (event) => {
    if (JUMP.has(event.code)) {
      if (!event.repeat) {
        jumps += 1;
        actions |= ACTION_CONFIRM;
      }
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });
  // A click or tap is a jump too, so the game plays with the mouse alone.
  // It also confirms (starts) the game from the title screen.
  target.addEventListener('pointerdown', () => {
    jumps += 1;
    actions |= ACTION_CONFIRM;
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** How many jump presses happened since the last call. */
    takeJumps() {
      const taken = jumps;
      jumps = 0;
      return taken;
    },
  };
}
