import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from './state.js';

/**
 * Manages a responsive, high-DPI HTML5 2D canvas mapped to a fixed logical resolution.
 */
export class CanvasManager {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    if (!this.ctx) {
      throw new Error('Could not initialize 2D canvas context.');
    }

    this.dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.displayWidth = LOGICAL_WIDTH;
    this.displayHeight = LOGICAL_HEIGHT;

    this._onResize = () => this.resize();
    this._resizeObserver = new ResizeObserver(this._onResize);
    if (canvas.parentElement) {
      this._resizeObserver.observe(canvas.parentElement);
    }
    window.addEventListener('resize', this._onResize);
    this.resize();
  }

  /**
   * Recomputes backing store dimensions for crisp high-DPI rendering.
   */
  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const cssWidth = Math.max(1, Math.round(rect.width || LOGICAL_WIDTH));
    const cssHeight = Math.max(1, Math.round(rect.height || LOGICAL_HEIGHT));

    this.dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.displayWidth = cssWidth;
    this.displayHeight = cssHeight;

    const targetWidth = Math.round(cssWidth * this.dpr);
    const targetHeight = Math.round(cssHeight * this.dpr);

    if (this.canvas.width !== targetWidth || this.canvas.height !== targetHeight) {
      this.canvas.width = targetWidth;
      this.canvas.height = targetHeight;
    }
  }

  /**
   * Prepares the 2D context transform for the current frame in logical coordinates.
   * @returns {CanvasRenderingContext2D}
   */
  beginFrame() {
    const scaleX = this.canvas.width / LOGICAL_WIDTH;
    const scaleY = this.canvas.height / LOGICAL_HEIGHT;
    this.ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    return this.ctx;
  }

  /**
   * Converts client pointer coordinates to logical canvas coordinates (0..1280, 0..720).
   * @param {number} clientX
   * @param {number} clientY
   * @returns {{ x: number, y: number }}
   */
  clientToLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const normX = (clientX - rect.left) / Math.max(1, rect.width);
    const normY = (clientY - rect.top) / Math.max(1, rect.height);
    return {
      x: Math.max(0, Math.min(LOGICAL_WIDTH, normX * LOGICAL_WIDTH)),
      y: Math.max(0, Math.min(LOGICAL_HEIGHT, normY * LOGICAL_HEIGHT)),
    };
  }

  destroy() {
    this._resizeObserver.disconnect();
    window.removeEventListener('resize', this._onResize);
  }
}
