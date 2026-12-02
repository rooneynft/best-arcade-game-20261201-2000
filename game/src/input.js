// Keyboard and pointer input. Held keys give a steering direction; the mouse steers toward
// where it points (a dead zone keeps the ship still when it is already there). One-shot
// presses (start or restart, pause) are queued as bit flags and taken once by the loop, so a
// press between two frames is never lost and never counted twice.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let left = false;
  let right = false;
  let actions = 0;
  let pointerX = null;

  /** Map a client X to the playfield's X: the field is scaled to fit and centred. */
  function toFieldX(clientX) {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    const offsetX = (window.innerWidth - FIELD.width * scale) / 2;
    return (clientX - offsetX) / scale;
  }

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    pointerX = null;
  });
  target.addEventListener('pointerdown', (event) => {
    pointerX = toFieldX(event.clientX);
    actions |= ACTION_CONFIRM;
  });
  target.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'mouse' || event.buttons > 0) pointerX = toFieldX(event.clientX);
  });

  return {
    /**
     * -1 for left, 1 for right, 0 for neither or both. The mouse wins when it has a target:
     * the ship steers toward where it points.
     */
    direction(playerCentreX) {
      if (pointerX !== null && playerCentreX !== undefined) {
        if (pointerX > playerCentreX + 8) return 1;
        if (pointerX < playerCentreX - 8) return -1;
        return 0;
      }
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
