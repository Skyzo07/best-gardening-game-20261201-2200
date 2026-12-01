// input.js — mouse and keyboard for Moonpetal Garden. Clicking is the
// main verb: a click on a bed applies the current tool, a click on the
// pond refills the can, a click on a seed picks it. Keys mirror the
// buttons so the game plays with keyboard alone too.

import { plotAtPoint, toolButtonAt, seedRowAt, pointInRect, POND, CANVAS_W, CANVAS_H } from './layout.js';
import { CROP_IDS } from './crops.js';

export const TOOLS = ['plant', 'water', 'harvest', 'compost'];

export class GardenInput {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.game = game;
    this.mouse = { x: 0, y: 0, inside: false };
    this.onMouseMove = (e) => this.handleMove(e);
    this.onMouseDown = (e) => this.handleClick(e);
    this.onKeyDown = (e) => this.handleKey(e);
    canvas.addEventListener('mousemove', this.onMouseMove);
    canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('keydown', this.onKeyDown);
  }

  // Canvas CSS pixels map 1:1 to game pixels (the canvas is 1280x800
  // and CSS-scaled only by the browser window); scale by bounding rect.
  toGame(e) {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * CANVAS_W,
      y: ((e.clientY - r.top) / r.height) * CANVAS_H,
    };
  }

  handleMove(e) {
    const p = this.toGame(e);
    this.mouse = { x: p.x, y: p.y, inside: true };
    this.game.setHover(p.x, p.y);
  }

  handleClick(e) {
    const p = this.toGame(e);
    this.mouse = { x: p.x, y: p.y, inside: true };
    this.game.clickAt(p.x, p.y);
  }

  handleKey(e) {
    if (e.repeat) return;
    const g = this.game;
    switch (e.code) {
      case 'Digit1':
      case 'Digit2':
      case 'Digit3':
      case 'Digit4':
      case 'Digit5': {
        const i = Number(e.code.slice(5)) - 1;
        if (i < CROP_IDS.length) g.selectSeed(i);
        break;
      }
      case 'KeyQ': g.setTool('plant'); break;
      case 'KeyW': g.setTool('water'); break;
      case 'KeyE': g.setTool('harvest'); break;
      case 'KeyC': g.setTool('compost'); break;
      case 'KeyS': g.sellBasket(); break;
      case 'KeyM': g.toggleMute(); break;
      case 'Space':
      case 'Enter':
        e.preventDefault();
        g.confirmKey();
        break;
      case 'KeyR': g.restart(); break;
      case 'Escape': g.dismissOverlay(); break;
      default: break;
    }
  }

  // Shared hit-testing, used by the game itself: where did a click land?
  static hitTest(x, y) {
    const button = toolButtonAt(x, y);
    if (button) return { kind: 'tool', tool: button.id };
    const plot = plotAtPoint(x, y);
    if (plot) return { kind: 'plot', row: plot.row, col: plot.col };
    if (pointInRect(x, y, POND)) return { kind: 'pond' };
    const seed = seedRowAt(x, y);
    if (seed >= 0) return { kind: 'seed', index: seed };
    return { kind: 'none' };
  }

  detach() {
    this.canvas.removeEventListener('mousemove', this.onMouseMove);
    this.canvas.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('keydown', this.onKeyDown);
  }
}
