// layout.js — where everything sits on the 1280x800 canvas. One source of
// truth for geometry: render draws here, input hit-tests here, and the
// probe clicks here, so a button never drifts from its drawing.

export const CANVAS_W = 1280;
export const CANVAS_H = 800;

export const TOP_H = 58;
export const BOTTOM_H = 58;
export const LEFT_W = 224;
export const RIGHT_X = 1008;

export const GARDEN = { x: LEFT_W, y: TOP_H, w: RIGHT_X - LEFT_W, h: CANVAS_H - TOP_H - BOTTOM_H };

// Beds live inside the garden with a margin; the pond sits below them.
export const BED_AREA = { x: GARDEN.x + 20, y: GARDEN.y + 42, w: GARDEN.w - 40, h: 500 };
export const BED_GAP_X = 8;
export const BED_GAP_Y = 14;

export function plotSize() {
  return {
    w: (BED_AREA.w - BED_GAP_X * 5) / 6,
    h: (BED_AREA.h - BED_GAP_Y * 2) / 3,
  };
}

export function plotRect(row, col) {
  const s = plotSize();
  return {
    x: BED_AREA.x + col * (s.w + BED_GAP_X),
    y: BED_AREA.y + row * (s.h + BED_GAP_Y),
    w: s.w,
    h: s.h,
  };
}

export function pointInRect(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

export function plotAtPoint(x, y) {
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 6; col++) {
      const r = plotRect(row, col);
      if (pointInRect(x, y, r)) return { row, col, rect: r };
    }
  }
  return null;
}

// The pond, bottom-right of the garden: click it to refill the can.
export const POND = { x: GARDEN.x + GARDEN.w - 168, y: GARDEN.y + GARDEN.h - 96, w: 148, h: 76 };

// Bottom bar tool buttons, left to right.
export const TOOL_BUTTONS = [
  { id: 'plant', label: 'Plant  [Q]', x: 236, w: 118 },
  { id: 'water', label: 'Water  [W]', x: 362, w: 118 },
  { id: 'harvest', label: 'Harvest  [E]', x: 488, w: 128 },
  { id: 'compost', label: 'Compost  [C]', x: 624, w: 132 },
  { id: 'sell', label: 'Sell basket  [S]', x: 764, w: 148 },
  { id: 'endday', label: 'End day  [Space]', x: 920, w: 160 },
].map((b) => ({ ...b, y: CANVAS_H - BOTTOM_H + 10, h: 38 }));

export function toolButtonAt(x, y) {
  return TOOL_BUTTONS.find((b) => pointInRect(x, y, b)) || null;
}

// Left panel: one seed row per crop, top to bottom. Rows are 68px so
// name, stats and earnings each get a line of their own.
export const SEED_LIST = { x: 12, y: TOP_H + 66, w: LEFT_W - 24, rowH: 68 };
export const CAN_GAUGE = { x: 12, y: TOP_H + 66 + 5 * 68 + 16, w: LEFT_W - 24, h: 54 };
export const COMPOST_ROW = { x: 12, y: TOP_H + 66 + 5 * 68 + 16 + 54 + 12, w: LEFT_W - 24, h: 34 };
export const COMPOST_BUY = { x: 12, y: COMPOST_ROW.y + 30, w: LEFT_W - 24, h: 26 };

export function seedRowAt(x, y) {
  if (x < SEED_LIST.x || x > SEED_LIST.x + SEED_LIST.w) return -1;
  const rel = y - SEED_LIST.y;
  if (rel < 0 || rel >= SEED_LIST.rowH * 5) return -1;
  return Math.floor(rel / SEED_LIST.rowH);
}

// Right panel: calendar grid, 7 columns x 2 rows. Seven cells of 34px
// plus gaps fit inside the 272px panel with room to spare.
export const CALENDAR = { x: RIGHT_X + 12, y: TOP_H + 64, cellW: 34, cellH: 40, gap: 2 };
// The market box sits below the calendar AND the three forecast lines.
export const MARKET_BOX = { x: RIGHT_X + 12, y: TOP_H + 64 + 2 * 40 + 26 + 62, w: 248, h: 118 };
export const GOAL_BOX = { x: RIGHT_X + 12, y: TOP_H + 64 + 2 * 40 + 26 + 62 + 118 + 14, w: 248, h: 92 };

// Title screen + end-of-day + festival overlays.
export const TITLE_CARD = { x: 340, y: 150, w: 600, h: 460 };
export const SUMMARY_CARD = { x: 390, y: 170, w: 500, h: 420 };
export const FESTIVAL_CARD = { x: 330, y: 130, w: 620, h: 520 };
