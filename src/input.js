/**
 * Tracks pointer/touch and keyboard input in logical canvas coordinates
 * with clean focus-loss, visibility, and active-pointer handling.
 */
export class InputManager {
  /**
   * @param {import('./canvas.js').CanvasManager} canvasManager
   */
  constructor(canvasManager) {
    this.canvasManager = canvasManager;
    this.pointer = {
      x: 0,
      y: 0,
      down: false,
      justPressed: false,
      justReleased: false,
      activePointerId: null,
    };
    this.keysDown = new Set();
    this.keysJustPressed = new Set();

    const canvas = canvasManager.canvas;
    const PREVENT_DEFAULT_KEYS = new Set([
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Space',
      'F1',
    ]);

    this._onPointerDown = (e) => {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') {
        return;
      }
      const pos = this.canvasManager.clientToLogical(e.clientX, e.clientY);
      this.pointer.x = pos.x;
      this.pointer.y = pos.y;
      this.pointer.down = true;
      this.pointer.justPressed = true;
      this.pointer.activePointerId = e.pointerId;
      if (canvas.setPointerCapture) {
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {
          // Ignore if pointer capture is unavailable
        }
      }
    };

    this._onPointerMove = (e) => {
      if (
        this.pointer.activePointerId !== null &&
        e.pointerId !== this.pointer.activePointerId
      ) {
        return;
      }
      const pos = this.canvasManager.clientToLogical(e.clientX, e.clientY);
      this.pointer.x = pos.x;
      this.pointer.y = pos.y;
    };

    this._onPointerUp = (e) => {
      if (
        this.pointer.activePointerId !== null &&
        e.pointerId !== this.pointer.activePointerId
      ) {
        return;
      }
      const pos = this.canvasManager.clientToLogical(e.clientX, e.clientY);
      this.pointer.x = pos.x;
      this.pointer.y = pos.y;
      this.pointer.down = false;
      this.pointer.justReleased = true;
      this.pointer.activePointerId = null;
      if (canvas.releasePointerCapture) {
        try {
          canvas.releasePointerCapture(e.pointerId);
        } catch {
          // Ignore if pointer capture was not held
        }
      }
    };

    this._onKeyDown = (e) => {
      if (PREVENT_DEFAULT_KEYS.has(e.code)) {
        e.preventDefault();
      }
      if (!this.keysDown.has(e.code)) {
        this.keysJustPressed.add(e.code);
      }
      this.keysDown.add(e.code);
    };

    this._onKeyUp = (e) => {
      this.keysDown.delete(e.code);
    };

    this._onResetAllInput = () => {
      if (this.pointer.down) {
        this.pointer.justReleased = true;
      }
      this.pointer.down = false;
      this.pointer.activePointerId = null;
      this.keysDown.clear();
      this.keysJustPressed.clear();
    };

    this._onVisibilityChange = () => {
      if (document.hidden) {
        this._onResetAllInput();
      }
    };

    canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onResetAllInput);
    document.addEventListener('visibilitychange', this._onVisibilityChange);
  }

  /**
   * Returns true if a key was pressed during this frame.
   * @param {string} code
   */
  wasKeyPressed(code) {
    return this.keysJustPressed.has(code);
  }

  /**
   * Returns true if either Shift key is currently held.
   */
  isShiftHeld() {
    return this.keysDown.has('ShiftLeft') || this.keysDown.has('ShiftRight');
  }

  /**
   * Sets the CSS cursor on the canvas element.
   * @param {string} cursor
   */
  setCursor(cursor) {
    if (this.canvasManager.canvas.style.cursor !== cursor) {
      this.canvasManager.canvas.style.cursor = cursor;
    }
  }

  /**
   * Clears per-frame edge-triggered input flags at the end of each tick.
   */
  endFrame() {
    this.pointer.justPressed = false;
    this.pointer.justReleased = false;
    this.keysJustPressed.clear();
  }

  destroy() {
    const canvas = this.canvasManager.canvas;
    canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onResetAllInput);
    document.removeEventListener('visibilitychange', this._onVisibilityChange);
  }
}
