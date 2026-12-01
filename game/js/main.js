// main.js — Moonpetal Garden: the game itself. It owns the season, the
// garden, the gardener, the tools and the screens, and it ties the
// modules together: input feeds it clicks and keys, render draws the
// beds, hud draws the panels, season keeps the calendar and the market.

import { Garden } from './garden.js';
import { Season, SEASON_DAYS } from './season.js';
import { CROP_DEFS, CROP_IDS } from './crops.js';
import { GardenAudio } from './audio.js';
import { GardenInput } from './input.js';
import { drawGardenScene, Particles } from './render.js';
import {
  drawTopBar, drawLeftPanel, drawRightPanel, drawBottomBar,
  drawTitle, drawSummary, drawFestival, drawTooltip, seedBuyRect,
} from './hud.js';
import {
  CANVAS_W, CANVAS_H, plotRect, plotAtPoint, pointInRect, seedRowAt,
  POND, TOOL_BUTTONS, SEED_LIST, COMPOST_BUY, GARDEN,
} from './layout.js';

const STARTING_SEEDS = { rainmint: 3, glowcarrot: 2, moonberry: 2, starbean: 1, duskpumpkin: 1 };
const COMPOST_PRICE = 5;

export class MoonpetalGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = new GardenAudio();
    this.input = new GardenInput(canvas, this);
    this.particles = new Particles();
    this.screen = 'title'; // title | play | summary | win | lose
    this.summary = null;
    this.tool = 'plant';
    this.selectedSeed = 'rainmint';
    this.seedCounts = { ...STARTING_SEEDS };
    this.season = new Season();
    this.garden = new Garden();
    this.weatherOverride = null;
    this.gardener = { x: GARDEN.x + 90, y: GARDEN.y + GARDEN.h - 60, tx: GARDEN.x + 90, ty: GARDEN.y + GARDEN.h - 60 };
    this.mouseX = 0;
    this.mouseY = 0;
    this.hoverPlot = null;
    this.toast = '';
    this.toastUntil = 0;
    this.lastTime = performance.now();
    this.raf = 0;
  }

  weather() {
    return this.weatherOverride || this.season.weather;
  }

  start() {
    this.screen = 'play';
    this.audio.ensure();
    this.say('Welcome to Moonpetal Garden — plant something!');
  }

  restart() {
    this.season = new Season((Math.random() * 1e9) | 0);
    this.garden = new Garden();
    this.seedCounts = { ...STARTING_SEEDS };
    this.weatherOverride = null;
    this.selectedSeed = 'rainmint';
    this.tool = 'plant';
    this.screen = 'play';
    this.summary = null;
    this.say('A new season begins — fresh soil, fresh hopes.');
  }

  say(msg, ms = 2600) {
    this.toast = msg;
    this.toastUntil = Date.now() + ms;
  }

  setHover(x, y) {
    this.mouseX = x;
    this.mouseY = y;
    this.hoverPlot = plotAtPoint(x, y);
  }

  selectSeed(index) {
    const id = CROP_IDS[index];
    if (!id) return;
    this.selectedSeed = id;
    this.tool = 'plant';
    this.say(`${CROP_DEFS[id].name} selected — click an empty bed to plant.`);
  }

  setTool(tool) {
    if (tool === 'plant' || tool === 'water' || tool === 'harvest' || tool === 'compost') {
      this.tool = tool;
    }
  }

  toggleMute() {
    const muted = this.audio.toggleMute();
    this.say(muted ? 'Sound off.' : 'Sound on.');
  }

  dismissOverlay() {
    if (this.screen === 'summary') this.screen = 'play';
  }

  confirmKey() {
    if (this.screen === 'title') this.start();
    else if (this.screen === 'summary') this.screen = 'play';
    else if (this.screen === 'win' || this.screen === 'lose') this.restart();
    else if (this.screen === 'play') this.endDay();
  }

  buySeed(index) {
    const id = CROP_IDS[index];
    if (!id) return;
    const def = CROP_DEFS[id];
    if (!this.season.buySeeds(def.seedCost)) {
      this.audio.error();
      this.say(`Need ${def.seedCost} coins for a ${def.name} seed.`);
      return;
    }
    this.seedCounts[id] = (this.seedCounts[id] || 0) + 1;
    this.audio.coin();
    this.say(`Bought a ${def.name} seed.`);
  }

  buyCompost() {
    if (!this.season.buyCompost(COMPOST_PRICE)) {
      this.audio.error();
      this.say(`Need ${COMPOST_PRICE} coins for compost.`);
      return;
    }
    this.garden.compost += 1;
    this.audio.coin();
    this.say('Bought compost — click a bed with the compost tool to feed it.');
  }

  refillCan() {
    const res = this.garden.refillCan();
    if (!res.ok) {
      this.audio.error();
      this.say(res.reason);
      return;
    }
    this.audio.water();
    this.say('Can refilled — 10 fresh pours.');
  }

  sellBasket() {
    if (this.season.basketCount() === 0) {
      this.audio.error();
      this.say('The basket is empty — harvest something ripe first.');
      return;
    }
    const sale = this.season.sellBasket();
    this.audio.coin();
    this.say(`Sold the basket for ${sale.value} coins!`);
  }

  applyTool(row, col) {
    const plot = this.garden.plotAt(row, col);
    if (!plot) return;
    const rect = plotRect(row, col);
    this.gardener.tx = rect.x + rect.w / 2;
    this.gardener.ty = rect.y + rect.h + 26;
    if (this.tool === 'plant') {
      if ((this.seedCounts[this.selectedSeed] || 0) <= 0) {
        this.audio.error();
        this.say(`No ${CROP_DEFS[this.selectedSeed].name} seeds — buy one with +.`);
        return;
      }
      const res = this.garden.plant(row, col, this.selectedSeed);
      if (!res.ok) {
        this.audio.error();
        this.say(res.reason);
        return;
      }
      this.seedCounts[this.selectedSeed] -= 1;
      this.season.plantedTotal += 1;
      this.audio.plant();
      this.particles.spawn(rect.x + rect.w / 2, rect.y + rect.h / 2, 'soil');
      this.say(`${CROP_DEFS[this.selectedSeed].name} planted — keep it watered!`);
    } else if (this.tool === 'water') {
      const res = this.garden.water(row, col);
      if (!res.ok) {
        this.audio.error();
        this.say(res.reason);
        return;
      }
      this.audio.water();
      this.particles.spawn(rect.x + rect.w / 2, rect.y + rect.h / 2, 'water');
    } else if (this.tool === 'harvest') {
      const res = this.garden.harvest(row, col);
      if (!res.ok) {
        this.audio.error();
        this.say(res.reason);
        return;
      }
      if (res.cleared) {
        this.audio.plant();
        this.say('Wilted plant cleared — +1 compost.');
      } else {
        this.season.addToBasket(res.crop, res.amount);
        this.audio.harvest();
        this.particles.spawn(rect.x + rect.w / 2, rect.y + rect.h / 2, 'leaf');
        this.say(`Harvested ${CROP_DEFS[res.crop].name} ×${res.amount} — into the basket.`);
      }
    } else if (this.tool === 'compost') {
      const res = this.garden.compostPlot(row, col);
      if (!res.ok) {
        this.audio.error();
        this.say(res.reason);
        return;
      }
      this.audio.plant();
      this.particles.spawn(rect.x + rect.w / 2, rect.y + rect.h / 2, 'soil');
      this.say('Soil fed — this bed will grow strong again.');
    }
  }

  clickAt(x, y) {
    this.audio.ensure();
    if (this.screen === 'title') {
      this.start();
      return;
    }
    if (this.screen === 'summary') {
      this.screen = 'play';
      return;
    }
    if (this.screen === 'win' || this.screen === 'lose') {
      this.restart();
      return;
    }
    // In play: tool buttons first.
    const button = TOOL_BUTTONS.find((b) => pointInRect(x, y, b));
    if (button) {
      if (button.id === 'endday') this.endDay();
      else if (button.id === 'sell') this.sellBasket();
      else this.setTool(button.id);
      return;
    }
    // Seed rows: the + buys, the row itself selects.
    const seedIndex = seedRowAt(x, y);
    if (seedIndex >= 0) {
      if (pointInRect(x, y, seedBuyRect(seedIndex))) this.buySeed(seedIndex);
      else this.selectSeed(seedIndex);
      return;
    }
    if (pointInRect(x, y, COMPOST_BUY)) {
      this.buyCompost();
      return;
    }
    if (pointInRect(x, y, POND)) {
      this.refillCan();
      return;
    }
    const plot = plotAtPoint(x, y);
    if (plot) {
      this.applyTool(plot.row, plot.col);
      return;
    }
  }

  endDay() {
    if (this.screen !== 'play') return;
    const rain = this.weather() === 'rain';
    const events = this.garden.overnight(rain);
    const summary = this.season.endDay();
    summary.events = events;
    this.summary = summary;
    if (rain) this.audio.rain();
    else this.audio.dayEnd();
    if (events.some((e) => e.kind === 'wilted')) this.audio.wilt();
    if (this.season.over) {
      this.screen = this.season.won ? 'win' : 'lose';
      if (this.season.won) this.audio.win();
      else this.audio.lose();
    } else {
      this.screen = 'summary';
    }
  }

  update(dt) {
    const g = this.gardener;
    g.x += (g.tx - g.x) * Math.min(1, dt * 6);
    g.y += (g.ty - g.y) * Math.min(1, dt * 6);
    this.particles.update(dt);
  }

  draw(timeMs) {
    const ctx = this.ctx;
    const view = {
      garden: this.garden,
      season: { ...this.season, weather: this.weather() },
      gardener: this.gardener,
      tool: this.tool,
      hover: this.hoverPlot,
      mouseX: this.mouseX,
      timeMs,
    };
    drawGardenScene(ctx, view);
    drawTopBar(ctx, this.season, this.audio.muted);
    drawLeftPanel(ctx, this);
    drawRightPanel(ctx, this);
    drawBottomBar(ctx, this);
    drawTooltip(ctx, this);
    if (this.screen === 'title') drawTitle(ctx);
    else if (this.screen === 'summary' && this.summary) drawSummary(ctx, this.summary, this.season);
    else if (this.screen === 'win' || this.screen === 'lose') drawFestival(ctx, this.season);
  }

  loop = (timeMs) => {
    // Schedule the next frame first, so one bad frame can never freeze
    // the garden mid-season.
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (timeMs - this.lastTime) / 1000);
    this.lastTime = timeMs;
    this.update(dt);
    this.draw(timeMs);
  };

  run() {
    this.raf = requestAnimationFrame(this.loop);
  }
}

function boot() {
  const canvas = document.getElementById('game');
  const game = new MoonpetalGame(canvas);
  game.run();
  window.__moonpetal = makeDebugHook(game);
  return game;
}

// The probe and the screenshot stager drive the game through this hook:
// real clicks and keys where they can, direct state where a screenshot
// needs a garden no single session could grow in seconds.
function makeDebugHook(game) {
  return {
    game,
    state() {
      return {
        screen: game.screen,
        day: game.season.day,
        coins: game.season.coins,
        weather: game.weather(),
        wanted: game.season.wantedCrop,
        basket: { ...game.season.basket },
        basketValue: game.season.basketValue(),
        canWater: game.garden.canWater,
        compost: game.garden.compost,
        seedCounts: { ...game.seedCounts },
        selectedSeed: game.selectedSeed,
        tool: game.tool,
        planted: game.garden.countPlanted(),
        ripe: game.garden.countRipe(),
        wilted: game.garden.countWilted(),
        won: game.season.won,
        over: game.season.over,
        score: game.season.finalScore,
      };
    },
    plotState(row, col) {
      const p = game.garden.plotAt(row, col);
      return p ? { ...p } : null;
    },
    plotCenter(row, col) {
      const r = plotRect(row, col);
      return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
    },
    seedRowCenter(index) {
      return { x: SEED_LIST.x + SEED_LIST.w / 2, y: SEED_LIST.y + index * SEED_LIST.rowH + 30 };
    },
    seedBuyCenter(index) {
      const b = seedBuyRect(index);
      return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
    },
    pondCenter() {
      return { x: POND.x + POND.w / 2, y: POND.y + POND.h / 2 };
    },
    endDayCenter() {
      const b = TOOL_BUTTONS.find((x) => x.id === 'endday');
      return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
    },
    compostBuyCenter() {
      return { x: COMPOST_BUY.x + COMPOST_BUY.w / 2, y: COMPOST_BUY.y + COMPOST_BUY.h / 2 };
    },
    setPlot(row, col, patch) {
      const p = game.garden.plotAt(row, col);
      if (p) Object.assign(p, patch);
    },
    setDay(day) {
      game.season.day = day;
    },
    setWeather(weather) {
      game.weatherOverride = weather;
    },
    giveCoins(n) {
      game.season.coins += n;
    },
    giveSeeds(id, n) {
      game.seedCounts[id] = (game.seedCounts[id] || 0) + n;
    },
    giveCompost(n) {
      game.garden.compost += n;
    },
    drainCan() {
      game.garden.canWater = 0;
    },
    start() {
      game.start();
    },
    endDay() {
      game.endDay();
    },
    // Staged scenes for the screenshots: gardens a real player would
    // have on those days, built from the same state a season makes.
    stageDemo(kind) {
      game.screen = 'play';
      game.summary = null;
      const g = game.garden;
      const s = game.season;
      if (kind === 'midseason') {
        s.day = 6;
        s.coins = 86;
        game.weatherOverride = 'sun';
        game.seedCounts = { rainmint: 4, glowcarrot: 3, moonberry: 2, starbean: 2, duskpumpkin: 1 };
        g.canWater = 7;
        const plan = [
          [0, 0, 'rainmint', 1, 2, 3], [0, 1, 'glowcarrot', 2, 2, 3], [0, 2, 'moonberry', 1, 2, 2],
          [0, 3, 'moonberry', 3, 1, 3], [0, 4, 'starbean', 2, 2, 3], [0, 5, 'duskpumpkin', 2, 3, 3],
          [1, 0, 'rainmint', 0, 1, 3], [1, 1, 'glowcarrot', 1, 3, 2], [1, 2, 'starbean', 4, 2, 3],
          [1, 3, 'moonberry', 2, 2, 3], [1, 4, 'duskpumpkin', 5, 2, 3], [1, 5, 'rainmint', 1, 2, 1],
          [2, 0, 'glowcarrot', 0, 1, 3], [2, 1, 'moonberry', 0, 2, 3], [2, 2, 'starbean', 1, 1, 2],
          [2, 3, 'duskpumpkin', 1, 3, 3], [2, 4, 'rainmint', 1, 2, 3], [2, 5, 'glowcarrot', 2, 2, 3],
        ];
        for (const [row, col, crop, progress, moisture, fertility] of plan) {
          Object.assign(g.plotAt(row, col), { crop, progress, moisture, fertility, wilted: false, dryNights: 0 });
        }
        game.gardener.tx = 560;
        game.gardener.ty = 430;
        game.gardener.x = 560;
        game.gardener.y = 430;
        game.tool = 'water';
        game.selectedSeed = 'moonberry';
      } else if (kind === 'rain') {
        s.day = 4;
        s.coins = 52;
        game.weatherOverride = 'rain';
        game.seedCounts = { rainmint: 2, glowcarrot: 4, moonberry: 3, starbean: 1, duskpumpkin: 1 };
        g.canWater = 10;
        const plan = [
          [0, 0, 'rainmint', 1, 3, 3], [0, 1, 'glowcarrot', 1, 3, 3], [0, 2, 'moonberry', 2, 3, 3],
          [0, 3, 'starbean', 1, 3, 2], [0, 4, 'duskpumpkin', 3, 3, 3], [0, 5, 'rainmint', 0, 3, 3],
          [1, 0, 'glowcarrot', 2, 3, 3], [1, 1, 'moonberry', 3, 3, 3], [1, 2, 'starbean', 3, 3, 3],
          [1, 3, 'duskpumpkin', 1, 3, 3], [1, 4, 'rainmint', 1, 3, 3], [1, 5, 'glowcarrot', 0, 3, 2],
          [2, 2, 'moonberry', 1, 3, 3], [2, 3, 'starbean', 2, 3, 3],
        ];
        for (const [row, col, crop, progress, moisture, fertility] of plan) {
          Object.assign(g.plotAt(row, col), { crop, progress, moisture, fertility, wilted: false, dryNights: 0 });
        }
        game.gardener.tx = 480;
        game.gardener.ty = 330;
        game.gardener.x = 480;
        game.gardener.y = 330;
        game.tool = 'water';
        game.selectedSeed = 'glowcarrot';
        game.particles.spawn(480, 300, 'water');
      } else if (kind === 'harvest') {
        s.day = 10;
        s.coins = 118;
        game.weatherOverride = 'sun';
        game.seedCounts = { rainmint: 5, glowcarrot: 2, moonberry: 1, starbean: 3, duskpumpkin: 0 };
        g.canWater = 6;
        s.basket = { moonberry: 6, glowcarrot: 4, starbean: 3 };
        s.harvestedKinds = new Set(['moonberry', 'glowcarrot', 'starbean', 'rainmint']);
        s.harvestedTotal = 17;
        const plan = [
          [0, 0, 'moonberry', 3, 2, 2], [0, 1, 'glowcarrot', 2, 2, 3], [0, 2, 'starbean', 4, 1, 2],
          [0, 3, 'duskpumpkin', 6, 2, 3], [0, 4, 'rainmint', 1, 2, 3], [0, 5, 'moonberry', 3, 2, 3],
          [1, 0, 'glowcarrot', 2, 3, 1], [1, 1, 'starbean', 4, 2, 3], [1, 2, 'moonberry', 2, 2, 2],
          [1, 3, 'duskpumpkin', 4, 3, 3], [1, 4, 'rainmint', 1, 1, 3], [1, 5, 'glowcarrot', 2, 2, 3],
          [2, 0, 'starbean', 3, 2, 3], [2, 1, 'moonberry', 3, 3, 3], [2, 2, 'rainmint', 0, 1, 2],
          [2, 3, 'duskpumpkin', 2, 2, 3], [2, 4, 'glowcarrot', 1, 2, 3], [2, 5, 'starbean', 4, 2, 3],
        ];
        for (const [row, col, crop, progress, moisture, fertility] of plan) {
          Object.assign(g.plotAt(row, col), { crop, progress, moisture, fertility, wilted: false, dryNights: 0 });
        }
        game.gardener.tx = 700;
        game.gardener.ty = 300;
        game.gardener.x = 700;
        game.gardener.y = 300;
        game.tool = 'harvest';
        game.selectedSeed = 'starbean';
      } else if (kind === 'festival-win') {
        s.day = SEASON_DAYS;
        s.coins = 167;
        s.earnedTotal = 142;
        s.harvestedTotal = 31;
        s.harvestedKinds = new Set(['rainmint', 'glowcarrot', 'moonberry', 'starbean', 'duskpumpkin']);
        s.festivalCropsHarvested = 3;
        s.over = true;
        s.won = true;
        s.finalScore = 167 + 142;
        s.lastSummary = { sale: { value: 48, sold: { duskpumpkin: 1, moonberry: 3 } }, festivalBonus: 30, varietyBonus: 25, won: true, score: s.finalScore };
        game.weatherOverride = 'sun';
        game.screen = 'win';
      }
    },
  };
}

boot();
