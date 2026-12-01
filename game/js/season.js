// season.js — the season itself: fourteen days of Leafseason, the weather
// that waters (or withers) the garden, the market that wants one crop a
// day, and the Harvest Festival that judges the season at its end.

import { CROP_IDS, FESTIVAL_CROP, FESTIVAL_BONUS_PER_CROP, VARIETY_BONUS_COINS, VARIETY_BONUS_COUNT, salePrice, CROP_DEFS } from './crops.js';

export const SEASON_DAYS = 14;
export const SEASON_NAME = 'Leafseason';
export const STARTING_COINS = 40;
export const FESTIVAL_GOAL_COINS = 150;

// A tiny deterministic weather roll: the same seed always gives the same
// fourteen days, so a playthrough can be replayed and probed exactly.
export function weatherForDay(day, seed) {
  let x = (seed * 2654435761 + day * 40503) >>> 0;
  x = (x ^ (x >>> 13)) >>> 0;
  x = (x * 1274126177) >>> 0;
  x = (x ^ (x >>> 16)) >>> 0;
  const roll = (x % 100) / 100;
  if (roll < 0.24) return 'rain';
  if (roll < 0.40) return 'cloud';
  return 'sun';
}

export function weatherLabel(weather) {
  return weather === 'rain' ? 'Rain' : weather === 'cloud' ? 'Clouds' : 'Sunshine';
}

export function weatherIcon(weather) {
  return weather === 'rain' ? '🌧' : weather === 'cloud' ? '☁' : '☀';
}

// The market wants one crop each day; it cycles through the crops in a
// shuffled-by-seed order so the player must watch the board, not memorise.
export function wantedCropForDay(day, seed) {
  let x = (seed * 40503 + day * 2654435761) >>> 0;
  x = (x ^ (x >>> 15)) >>> 0;
  x = (x * 2246822519) >>> 0;
  x = (x ^ (x >>> 13)) >>> 0;
  return CROP_IDS[x % CROP_IDS.length];
}

export class Season {
  constructor(seed = 20261201) {
    this.seed = seed;
    this.day = 1;
    this.coins = STARTING_COINS;
    this.basket = {}; // crop id -> count waiting at the stall
    this.harvestedKinds = new Set();
    this.festivalCropsHarvested = 0;
    this.soldTotal = 0;
    this.earnedTotal = 0;
    this.plantedTotal = 0;
    this.harvestedTotal = 0;
    this.over = false;
    this.won = false;
    this.finalScore = 0;
    this.lastSummary = null;
  }

  get weather() {
    return weatherForDay(this.day, this.seed);
  }

  get wantedCrop() {
    return wantedCropForDay(this.day, this.seed);
  }

  get isFestivalDay() {
    return this.day === SEASON_DAYS;
  }

  get isLastDay() {
    return this.day >= SEASON_DAYS;
  }

  // Forecast for the calendar: the next three days after today.
  forecast(days = 3) {
    const out = [];
    for (let d = 1; d <= days; d++) {
      const day = this.day + d;
      if (day > SEASON_DAYS) break;
      out.push({ day, weather: weatherForDay(day, this.seed), wanted: wantedCropForDay(day, this.seed) });
    }
    return out;
  }

  addToBasket(cropId, amount) {
    this.basket[cropId] = (this.basket[cropId] || 0) + amount;
    this.harvestedKinds.add(cropId);
    this.harvestedTotal += amount;
    if (cropId === FESTIVAL_CROP) this.festivalCropsHarvested += amount;
  }

  basketCount() {
    return Object.values(this.basket).reduce((a, b) => a + b, 0);
  }

  basketValue() {
    let total = 0;
    for (const [id, count] of Object.entries(this.basket)) {
      total += salePrice(CROP_DEFS[id], this.wantedCrop, this.isFestivalDay) * count;
    }
    return total;
  }

  // Sell everything in the basket at today's market prices.
  sellBasket() {
    const value = this.basketValue();
    const sold = { ...this.basket };
    this.basket = {};
    this.coins += value;
    this.soldTotal += value;
    this.earnedTotal += value;
    return { value, sold };
  }

  buySeeds(cost) {
    if (this.coins < cost) return false;
    this.coins -= cost;
    return true;
  }

  buyCompost(cost) {
    if (this.coins < cost) return false;
    this.coins -= cost;
    return true;
  }

  // End the day: sell the basket, then advance. On the festival day the
  // season ends instead and the festival judges the garden.
  endDay() {
    const sale = this.sellBasket();
    const festival = this.isFestivalDay;
    let festivalBonus = 0;
    let varietyBonus = 0;
    if (festival) {
      // The festival pays a bonus for every Dusk Pumpkin brought in all
      // season, and a ribbon for a varied harvest.
      festivalBonus = this.festivalCropsHarvested * FESTIVAL_BONUS_PER_CROP;
      this.coins += festivalBonus;
      if (this.harvestedKinds.size >= VARIETY_BONUS_COUNT) {
        varietyBonus = VARIETY_BONUS_COINS;
        this.coins += varietyBonus;
      }
      this.over = true;
      this.won = this.coins >= FESTIVAL_GOAL_COINS;
      // Score: the coins in hand at the festival plus everything the
      // season ever earned. Bonuses are already inside `coins`.
      this.finalScore = this.coins + this.earnedTotal;
      this.lastSummary = { sale, festivalBonus, varietyBonus, won: this.won, score: this.finalScore };
      return this.lastSummary;
    }
    this.day += 1;
    this.lastSummary = { sale, festivalBonus, varietyBonus, won: false, score: this.coins };
    return this.lastSummary;
  }
}
