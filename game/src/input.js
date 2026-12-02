// Lantern Hop — keyboard and mouse input.
// The game reads edges, not held keys: every press lands in a small queue
// the loop consumes once, so a jump fires in the same frame it was asked
// for and never fires twice. Space, ArrowUp and a click (or tap) all jump;
// P pauses, R restarts instantly, M mutes.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.jumpQueue = 0;
    this.pauseQueue = 0;
    this.restartQueue = 0;
    this.anyQueue = 0;
    this.muteQueue = 0;
    this.held = new Set();
    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.onPointer = this.onPointer.bind(this);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    canvas.addEventListener('mousedown', this.onPointer);
    canvas.addEventListener('touchstart', this.onPointer, { passive: true });
  }

  onKeyDown(event) {
    // Space and the arrow keys would scroll the page; the game owns them.
    if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'ArrowDown') {
      event.preventDefault();
    }
    if (event.repeat) return;
    this.held.add(event.code);
    if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') {
      // A jump press is also "anything": it starts the game from the
      // menu and restarts it from the end screens. P, R and M are not:
      // pressing M to mute must not start a run by accident.
      this.jumpQueue++;
      this.anyQueue++;
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      this.pauseQueue++;
    } else if (event.code === 'KeyR') {
      this.restartQueue++;
    } else if (event.code === 'KeyM') {
      this.muteQueue++;
    }
  }

  onKeyUp(event) {
    this.held.delete(event.code);
  }

  onPointer(event) {
    event.preventDefault();
    this.jumpQueue++;
    this.anyQueue++;
  }

  // A click is also a jump, so a mouse-only player can play the whole
  // game without touching the keyboard.
  get pointerJumps() {
    return true;
  }

  // One queued jump, if any. Calling this eats the press.
  consumeJump() {
    if (this.jumpQueue > 0) {
      this.jumpQueue--;
      return true;
    }
    return false;
  }

  // One queued pause toggle, if any.
  consumePause() {
    if (this.pauseQueue > 0) {
      this.pauseQueue--;
      return true;
    }
    return false;
  }

  // One queued instant restart, if any.
  consumeRestart() {
    if (this.restartQueue > 0) {
      this.restartQueue--;
      return true;
    }
    return false;
  }

  // Any key or click at all: for "press anything to start" screens.
  consumeAny() {
    if (this.anyQueue > 0) {
      this.anyQueue = 0;
      this.jumpQueue = 0;
      return true;
    }
    return false;
  }

  // One queued mute toggle, if any.
  consumeMute() {
    if (this.muteQueue > 0) {
      this.muteQueue--;
      return true;
    }
    return false;
  }

  // Drop every queued press, e.g. right after a state change, so a stale
  // jump from the menu cannot fire on the first frame of a run.
  clearQueues() {
    this.jumpQueue = 0;
    this.pauseQueue = 0;
    this.restartQueue = 0;
    this.anyQueue = 0;
    this.muteQueue = 0;
  }
}
