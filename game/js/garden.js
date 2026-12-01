// garden.js — the beds themselves: plots, soil moisture and fertility,
// planting, watering, harvesting, compost, and what one night does to a
// crop. The garden owns no drawing and no input; it only owns state.

import { CROP_DEFS, isMature } from './crops.js';

export const BED_ROWS = 3;
export const BED_COLS = 6;
export const MAX_MOISTURE = 3;
export const MAX_FERTILITY = 3;
export const CAN_CAPACITY = 10;
export const WILT_DRY_NIGHTS = 2;

// One plot of soil. crop: a crop id or null. progress: watered nights so
// far. dryNights: consecutive nights at zero moisture (wilting clock).
// moisture: 0..3, fertility: 0..3.
export function emptyPlot() {
  return { crop: null, progress: 0, dryNights: 0, moisture: 1, fertility: MAX_FERTILITY, wilted: false, slowBank: false };
}

export class Garden {
  constructor() {
    this.plots = [];
    for (let r = 0; r < BED_ROWS; r++) {
      for (let c = 0; c < BED_COLS; c++) this.plots.push(emptyPlot());
    }
    this.canWater = CAN_CAPACITY;
    this.compost = 3;
  }

  plotAt(row, col) {
    if (row < 0 || row >= BED_ROWS || col < 0 || col >= BED_COLS) return null;
    return this.plots[row * BED_COLS + col];
  }

  plotIndex(row, col) {
    return row * BED_COLS + col;
  }

  // Plant a seed. Seeds are bought in the pouch and counted there; the
  // garden only checks the bed. Returns { ok, reason } so the HUD can
  // say why not.
  plant(row, col, cropId) {
    const plot = this.plotAt(row, col);
    if (!plot) return { ok: false, reason: 'No bed there.' };
    if (plot.crop) return { ok: false, reason: 'Something already grows here.' };
    if (plot.wilted) return { ok: false, reason: 'Clear the wilted plant first.' };
    const def = CROP_DEFS[cropId];
    if (!def) return { ok: false, reason: 'Unknown seed.' };
    plot.crop = cropId;
    plot.progress = 0;
    plot.dryNights = 0;
    return { ok: true };
  }

  // Pour one measure of water. The can empties; refill it at the pond.
  water(row, col) {
    const plot = this.plotAt(row, col);
    if (!plot) return { ok: false, reason: 'No bed there.' };
    if (this.canWater <= 0) return { ok: false, reason: 'The can is empty — refill at the pond.' };
    if (plot.moisture >= MAX_MOISTURE) return { ok: false, reason: 'This soil is soaked already.' };
    this.canWater -= 1;
    plot.moisture = Math.min(MAX_MOISTURE, plot.moisture + 1);
    plot.dryNights = 0;
    return { ok: true };
  }

  // Harvest a mature crop (or clear a wilted one, which yields compost).
  harvest(row, col) {
    const plot = this.plotAt(row, col);
    if (!plot) return { ok: false, reason: 'No bed there.' };
    if (plot.wilted) {
      plot.crop = null;
      plot.progress = 0;
      plot.wilted = false;
      plot.dryNights = 0;
      plot.slowBank = false;
      this.compost += 1;
      return { ok: true, cleared: true, compost: 1 };
    }
    if (!plot.crop) return { ok: false, reason: 'Nothing to harvest here.' };
    const def = CROP_DEFS[plot.crop];
    if (!isMature(def, plot.progress)) {
      return { ok: false, reason: `${def.name} is not ripe yet.` };
    }
    const cropId = plot.crop;
    const amount = def.yield;
    plot.crop = null;
    plot.progress = 0;
    plot.dryNights = 0;
    plot.slowBank = false;
    plot.fertility = Math.max(0, plot.fertility - 1);
    return { ok: true, crop: cropId, amount };
  }

  // Feed a plot compost: +2 fertility, up to the cap.
  compostPlot(row, col) {
    const plot = this.plotAt(row, col);
    if (!plot) return { ok: false, reason: 'No bed there.' };
    if (this.compost <= 0) return { ok: false, reason: 'No compost left — clear wilted plants to make more.' };
    if (plot.fertility >= MAX_FERTILITY) return { ok: false, reason: 'This soil is rich already.' };
    this.compost -= 1;
    plot.fertility = Math.min(MAX_FERTILITY, plot.fertility + 2);
    return { ok: true };
  }

  refillCan() {
    if (this.canWater >= CAN_CAPACITY) return { ok: false, reason: 'The can is already full.' };
    this.canWater = CAN_CAPACITY;
    return { ok: true };
  }

  // One night passes. Rain adds moisture before growth is judged. A crop
  // drinks when the plot holds at least its water need; thirsty soil
  // dries the crop out, and two dry nights in a row wilt it. Poor soil
  // (fertility 0) grows at half speed: a night only counts every other
  // time. Moisture dries by one each night.
  overnight(rain) {
    const events = [];
    for (let i = 0; i < this.plots.length; i++) {
      const plot = this.plots[i];
      if (rain) plot.moisture = Math.min(MAX_MOISTURE, plot.moisture + 2);
      if (!plot.crop || plot.wilted) {
        plot.moisture = Math.max(0, plot.moisture - 1);
        continue;
      }
      const def = CROP_DEFS[plot.crop];
      if (plot.moisture >= def.water) {
        if (plot.fertility > 0) {
          plot.progress += 1;
        } else if (plot.slowBank) {
          // Exhausted soil: growth creeps, one stage every two nights.
          plot.progress += 1;
          plot.slowBank = false;
        } else {
          plot.slowBank = true;
          events.push({ plot: i, kind: 'slow', crop: plot.crop });
          plot.moisture = Math.max(0, plot.moisture - 1);
          continue;
        }
        plot.dryNights = 0;
        if (isMature(def, plot.progress)) events.push({ plot: i, kind: 'ripe', crop: plot.crop });
      } else {
        plot.dryNights += 1;
        if (plot.dryNights >= WILT_DRY_NIGHTS) {
          plot.wilted = true;
          events.push({ plot: i, kind: 'wilted', crop: plot.crop });
        }
      }
      plot.moisture = Math.max(0, plot.moisture - 1);
    }
    return events;
  }

  countPlanted() {
    return this.plots.filter((p) => p.crop && !p.wilted).length;
  }

  countRipe() {
    return this.plots.filter((p) => p.crop && !p.wilted && isMature(CROP_DEFS[p.crop], p.progress)).length;
  }

  countWilted() {
    return this.plots.filter((p) => p.wilted).length;
  }
}
