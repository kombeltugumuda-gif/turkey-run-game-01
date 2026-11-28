// Keyboard and mouse input. Keys are edge-triggered through a queue the main loop drains
// once a step, so a quick tap is never lost between frames.
export const ACTION_JUMP = 'jump';
export const ACTION_SLIDE = 'slide';
export const ACTION_DASH = 'dash';
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';
export const ACTION_RESTART = 'restart';

const KEY_ACTIONS = {
  Space: ACTION_JUMP,
  ArrowUp: ACTION_JUMP,
  KeyW: ACTION_JUMP,
  ArrowDown: ACTION_SLIDE,
  KeyS: ACTION_SLIDE,
  ShiftLeft: ACTION_DASH,
  ShiftRight: ACTION_DASH,
  KeyX: ACTION_DASH,
  Enter: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyM: ACTION_MUTE,
  KeyR: ACTION_RESTART,
};

export function createInput(canvas, onPointer) {
  const queue = [];
  const held = new Set();

  function push(action) {
    queue.push(action);
  }

  function onKeyDown(event) {
    const action = KEY_ACTIONS[event.code];
    if (!action) return;
    event.preventDefault();
    if (event.repeat) return;
    held.add(action);
    push(action);
  }

  function onKeyUp(event) {
    const action = KEY_ACTIONS[event.code];
    if (action) held.delete(action);
  }

  function onPointerDown(event) {
    event.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 1280;
    const y = ((event.clientY - rect.top) / rect.height) * 720;
    if (onPointer) onPointer(x, y);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** Drain the actions pressed since the last call, in order. */
    drain() {
      if (queue.length === 0) return [];
      const out = queue.splice(0, queue.length);
      return out;
    },
    isHeld(action) {
      return held.has(action);
    },
    /** Queue a jump (used by the on-screen tap / click during play). */
    tapJump() {
      push(ACTION_JUMP);
    },
    /** Queue a confirm (used by clicking a menu button). */
    tapConfirm() {
      push(ACTION_CONFIRM);
    },
  };
}
