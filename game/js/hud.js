// hud.js — everything around the beds: the top bar, the seed pouch and
// harvest basket, the season calendar, the market board, the goal
// tracker, the tool buttons, and the title / day-summary / festival
// cards. The beds stay the hero; the panels stay tidy and readable.

import {
  CANVAS_W, CANVAS_H, TOP_H, BOTTOM_H, LEFT_W, RIGHT_X,
  SEED_LIST, CAN_GAUGE, COMPOST_ROW, COMPOST_BUY, TOOL_BUTTONS, MARKET_BOX, GOAL_BOX,
  CALENDAR, TITLE_CARD, SUMMARY_CARD, FESTIVAL_CARD,
} from './layout.js';
import { CROP_DEFS, seedShopList, salePrice, FESTIVAL_CROP, coinsPerNight } from './crops.js';
import { SEASON_DAYS, SEASON_NAME, FESTIVAL_GOAL_COINS, weatherForDay, wantedCropForDay, weatherIcon } from './season.js';
import { CAN_CAPACITY } from './garden.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = '#fdf8ec') {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = '#d8c9a3';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function sectionTitle(ctx, x, y, text) {
  ctx.fillStyle = '#2f4a26';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(text, x, y);
}

// The "+" button at the right end of a seed row: buy one seed.
export function seedBuyRect(index) {
  return { x: SEED_LIST.x + SEED_LIST.w - 34, y: SEED_LIST.y + index * SEED_LIST.rowH + 8, w: 28, h: 28 };
}

export function drawTopBar(ctx, season, muted) {
  ctx.fillStyle = '#2f4a26';
  ctx.fillRect(0, 0, CANVAS_W, TOP_H);
  ctx.fillStyle = '#fdf8ec';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌙 Moonpetal Garden', 14, 36);
  ctx.font = '16px Georgia, serif';
  ctx.fillText(`${SEASON_NAME} — Day ${season.day} / ${SEASON_DAYS}`, 320, 35);
  ctx.fillText(`${season.weather === 'rain' ? '🌧 Rain' : season.weather === 'cloud' ? '☁ Clouds' : '☀ Sunshine'}`, 560, 35);
  ctx.fillStyle = '#ffe066';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(`🪙 ${season.coins} coins`, 700, 36);
  ctx.fillStyle = '#fdf8ec';
  ctx.font = '15px Georgia, serif';
  ctx.fillText(`Festival goal: ${FESTIVAL_GOAL_COINS} coins`, 880, 35);
  ctx.fillStyle = muted ? '#ff9a9a' : '#9fd6a8';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(muted ? '🔇 muted [M]' : '🔊 sound [M]', CANVAS_W - 14, 35);
  ctx.textAlign = 'left';
}

export function drawLeftPanel(ctx, game) {
  const { season, garden, selectedSeed, tool, seedCounts } = game;
  panel(ctx, 0, TOP_H, LEFT_W, CANVAS_H - TOP_H - BOTTOM_H, '#f7efdc');
  sectionTitle(ctx, 12, TOP_H + 26, '🌱 Seed Pouch');
  ctx.fillStyle = '#6b5a3e';
  ctx.font = '12px sans-serif';
  ctx.fillText('Click a seed to pick it, + to buy one.', 12, TOP_H + 44);

  seedShopList().forEach((def, i) => {
    const y = SEED_LIST.y + i * SEED_LIST.rowH;
    const selected = selectedSeed === def.id;
    ctx.fillStyle = selected ? '#dcefc3' : '#fffdf4';
    roundRect(ctx, SEED_LIST.x, y, SEED_LIST.w, SEED_LIST.rowH - 6, 9);
    ctx.fill();
    ctx.strokeStyle = selected ? '#4c9e57' : '#d8c9a3';
    ctx.lineWidth = selected ? 2.5 : 1;
    ctx.stroke();
    // Colour dot for the crop.
    ctx.fillStyle = def.fruit;
    ctx.beginPath();
    ctx.arc(SEED_LIST.x + 14, y + 18, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#2f4a26';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(def.name, SEED_LIST.x + 28, y + 17);
    ctx.fillStyle = '#6b5a3e';
    ctx.font = '12px sans-serif';
    ctx.fillText(`${def.days}d · 💧${def.water} · sells ${def.sellPrice}c`, SEED_LIST.x + 28, y + 35);
    ctx.fillText(`~${coinsPerNight(def)}c/night if watered`, SEED_LIST.x + 28, y + 52);
    // Owned count.
    ctx.fillStyle = '#2f4a26';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`×${seedCounts[def.id] || 0}`, SEED_LIST.x + SEED_LIST.w - 42, y + 22);
    // Buy button.
    const b = seedBuyRect(i);
    ctx.fillStyle = '#4c9e57';
    roundRect(ctx, b.x, b.y, b.w, b.h, 7);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('+', b.x + b.w / 2, b.y + 20);
    ctx.fillStyle = '#6b5a3e';
    ctx.font = '11px sans-serif';
    ctx.fillText(`${def.seedCost}c`, b.x + b.w / 2, b.y + b.h + 11);
    ctx.textAlign = 'left';
  });

  // Watering can gauge.
  const g = CAN_GAUGE;
  sectionTitle(ctx, 12, g.y - 4, '💧 Watering Can');
  ctx.fillStyle = '#e8f2fa';
  roundRect(ctx, g.x, g.y + 4, g.w, 18, 9);
  ctx.fill();
  ctx.fillStyle = '#5aa8d8';
  const fillW = (g.w * garden.canWater) / CAN_CAPACITY;
  if (fillW > 2) {
    roundRect(ctx, g.x, g.y + 4, fillW, 18, 9);
    ctx.fill();
  }
  ctx.fillStyle = '#2f4a26';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`${garden.canWater} / ${CAN_CAPACITY} pours — refill at the pond`, g.x, g.y + 40);

  // Compost.
  const c = COMPOST_ROW;
  sectionTitle(ctx, 12, c.y + 6, `🍂 Compost ×${garden.compost}`);
  ctx.fillStyle = '#6b5a3e';
  ctx.font = '12px sans-serif';
  ctx.fillText('Compost feeds tired soil (+2 fertility).', 12, c.y + 24);
  const cb = COMPOST_BUY;
  ctx.fillStyle = '#4c9e57';
  roundRect(ctx, cb.x, cb.y, cb.w, cb.h, 7);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Buy compost — 5 coins', cb.x + cb.w / 2, cb.y + 18);
  ctx.textAlign = 'left';

  // Harvest basket.
  const by = c.y + 30 + 26 + 26;
  sectionTitle(ctx, 12, by, '🧺 Harvest Basket');
  const entries = Object.entries(season.basket);
  if (entries.length === 0) {
    ctx.fillStyle = '#6b5a3e';
    ctx.font = '12px sans-serif';
    ctx.fillText('Empty — harvest ripe crops,', 12, by + 20);
    ctx.fillText('then sell at the end of the day.', 12, by + 36);
  } else {
    entries.forEach(([id, count], i) => {
      const def = CROP_DEFS[id];
      const price = salePrice(def, season.wantedCrop, season.isFestivalDay);
      ctx.fillStyle = '#2f4a26';
      ctx.font = '13px sans-serif';
      ctx.fillText(`${def.name} ×${count}  ·  ${price}c each`, 12, by + 20 + i * 18);
    });
    ctx.fillStyle = '#2f4a26';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(`Basket value: ${season.basketValue()} coins`, 12, by + 20 + entries.length * 18 + 6);
  }
  // Tool hint.
  ctx.fillStyle = '#6b5a3e';
  ctx.font = '12px sans-serif';
  ctx.fillText(`Tool: ${tool}  ·  1–5 seeds · Q/W/E/C tools`, 12, CANVAS_H - BOTTOM_H - 12);
}

export function drawRightPanel(ctx, game) {
  const { season } = game;
  panel(ctx, RIGHT_X, TOP_H, CANVAS_W - RIGHT_X, CANVAS_H - TOP_H - BOTTOM_H, '#f7efdc');
  sectionTitle(ctx, RIGHT_X + 12, TOP_H + 26, '📅 Season Calendar');
  ctx.fillStyle = '#6b5a3e';
  ctx.font = '12px sans-serif';
  ctx.fillText(`${SEASON_NAME} · ${SEASON_DAYS} days · Festival Day ${SEASON_DAYS}`, RIGHT_X + 12, TOP_H + 44);
  for (let d = 1; d <= SEASON_DAYS; d++) {
    const col = (d - 1) % 7;
    const row = Math.floor((d - 1) / 7);
    const x = CALENDAR.x + col * (CALENDAR.cellW + CALENDAR.gap);
    const y = CALENDAR.y + row * (CALENDAR.cellH + CALENDAR.gap);
    const isToday = d === season.day;
    const isPast = d < season.day;
    ctx.fillStyle = isToday ? '#ffe066' : isPast ? '#e8e0cc' : '#fffdf4';
    roundRect(ctx, x, y, CALENDAR.cellW, CALENDAR.cellH, 7);
    ctx.fill();
    ctx.strokeStyle = isToday ? '#c9a227' : '#d8c9a3';
    ctx.lineWidth = isToday ? 2.5 : 1;
    ctx.stroke();
    ctx.fillStyle = isPast ? '#9a8a6a' : '#2f4a26';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${d}`, x + CALENDAR.cellW / 2, y + 16);
    ctx.font = '13px sans-serif';
    ctx.fillText(weatherIcon(weatherForDay(d, season.seed)), x + CALENDAR.cellW / 2, y + 33);
    if (d === SEASON_DAYS) {
      ctx.fillStyle = '#c85a1a';
      ctx.font = 'bold 10px sans-serif';
      ctx.fillText('★', x + CALENDAR.cellW - 7, y + 11);
    }
    ctx.textAlign = 'left';
  }
  // Forecast.
  let fy = CALENDAR.y + 2 * CALENDAR.cellH + 22;
  sectionTitle(ctx, RIGHT_X + 12, fy, '🔮 Forecast');
  season.forecast(3).forEach((f, i) => {
    ctx.fillStyle = '#2f4a26';
    ctx.font = '12px sans-serif';
    ctx.fillText(`Day ${f.day}: ${f.weather} · wants ${CROP_DEFS[f.wanted].name}`, RIGHT_X + 12, fy + 18 + i * 16);
  });

  // Market board.
  const m = MARKET_BOX;
  const wanted = CROP_DEFS[season.wantedCrop];
  panel(ctx, m.x, m.y, m.w, m.h, '#fff3d6');
  sectionTitle(ctx, m.x + 10, m.y + 20, '🛒 Market Today');
  ctx.fillStyle = '#2f4a26';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`Wants: ${wanted.name} — 2× price!`, m.x + 10, m.y + 44);
  ctx.fillStyle = '#6b5a3e';
  ctx.font = '12px sans-serif';
  ctx.fillText(`${wanted.name} sells for ${wanted.sellPrice * 2}c today`, m.x + 10, m.y + 62);
  ctx.fillText(`(plain price ${wanted.sellPrice}c)`, m.x + 10, m.y + 78);
  ctx.fillStyle = '#c85a1a';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(`Festival crop: ${CROP_DEFS[FESTIVAL_CROP].name} +10c each`, m.x + 10, m.y + 100);

  // Goal tracker.
  const gb = GOAL_BOX;
  panel(ctx, gb.x, gb.y, gb.w, gb.h, '#e8f5e0');
  sectionTitle(ctx, gb.x + 10, gb.y + 20, '🏆 Festival Goal');
  ctx.fillStyle = '#2f4a26';
  ctx.font = '13px sans-serif';
  ctx.fillText(`${season.coins} / ${FESTIVAL_GOAL_COINS} coins`, gb.x + 10, gb.y + 40);
  ctx.fillStyle = '#d8e8cc';
  roundRect(ctx, gb.x + 10, gb.y + 48, gb.w - 20, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#4c9e57';
  const gw = Math.min(1, season.coins / FESTIVAL_GOAL_COINS) * (gb.w - 20);
  if (gw > 2) {
    roundRect(ctx, gb.x + 10, gb.y + 48, gw, 14, 7);
    ctx.fill();
  }
  ctx.fillStyle = '#6b5a3e';
  ctx.font = '12px sans-serif';
  ctx.fillText(`Variety ribbon: ${season.harvestedKinds.size}/4 kinds (+25c)`, gb.x + 10, gb.y + 80);
}

export function drawBottomBar(ctx, game) {
  ctx.fillStyle = '#2f4a26';
  ctx.fillRect(0, CANVAS_H - BOTTOM_H, CANVAS_W, BOTTOM_H);
  for (const b of TOOL_BUTTONS) {
    const active = (b.id === game.tool) || (b.id === 'endday' && false);
    const isEndDay = b.id === 'endday';
    ctx.fillStyle = isEndDay ? '#c9a227' : active ? '#7ed07a' : '#fdf8ec';
    roundRect(ctx, b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    ctx.fillStyle = isEndDay ? '#2f1a00' : '#2f4a26';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + 24);
    ctx.textAlign = 'left';
  }
  // Toast message above the bar.
  if (game.toast && game.toastUntil > Date.now()) {
    const msg = game.toast;
    ctx.font = 'bold 15px sans-serif';
    const w = ctx.measureText(msg).width + 28;
    const x = (CANVAS_W - w) / 2;
    const y = CANVAS_H - BOTTOM_H - 38;
    ctx.fillStyle = 'rgba(47, 74, 38, 0.92)';
    roundRect(ctx, x, y, w, 28, 14);
    ctx.fill();
    ctx.fillStyle = '#fdf8ec';
    ctx.textAlign = 'center';
    ctx.fillText(msg, CANVAS_W / 2, y + 19);
    ctx.textAlign = 'left';
  }
}

function dim(ctx) {
  ctx.fillStyle = 'rgba(30, 40, 25, 0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
}

export function drawTitle(ctx) {
  dim(ctx);
  const c = TITLE_CARD;
  panel(ctx, c.x, c.y, c.w, c.h, '#fdf8ec');
  ctx.fillStyle = '#2f4a26';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌙 Moonpetal Garden', CANVAS_W / 2, c.y + 62);
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillStyle = '#6b5a3e';
  ctx.fillText('Fourteen days of Leafseason. One little garden.', CANVAS_W / 2, c.y + 92);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#2f4a26';
  const lines = [
    'Plant seeds in the beds, water them, and harvest',
    'when they are ripe. Rain waters for free — but a',
    'thirsty crop wilts after two dry nights.',
    '',
    'Each day the market wants one crop at double',
    'price. Feed the soil with compost, and bring',
    `in ${FESTIVAL_GOAL_COINS} coins by the Harvest Festival on Day ${SEASON_DAYS}.`,
    '',
    'Click a bed to work it · 1–5 pick seeds · Q/W/E/C tools',
    'Space ends the day · M mutes the music of the soil',
  ];
  lines.forEach((line, i) => ctx.fillText(line, CANVAS_W / 2, c.y + 128 + i * 22));
  ctx.fillStyle = '#4c9e57';
  roundRect(ctx, CANVAS_W / 2 - 110, c.y + c.h - 62, 220, 42, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('▶  Start gardening', CANVAS_W / 2, c.y + c.h - 35);
  ctx.textAlign = 'left';
}

export function drawSummary(ctx, summary, season) {
  dim(ctx);
  const c = SUMMARY_CARD;
  panel(ctx, c.x, c.y, c.w, c.h, '#fdf8ec');
  ctx.fillStyle = '#2f4a26';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`🌙 Night ${season.day - 1} falls…`, CANVAS_W / 2, c.y + 48);
  ctx.font = '15px Georgia, serif';
  const sale = summary.sale;
  const soldLines = Object.entries(sale.sold).map(([id, n]) => `${CROP_DEFS[id].name} ×${n}`);
  const lines = [];
  if (soldLines.length > 0) lines.push(`Sold at the stall: ${soldLines.join(', ')}`);
  else lines.push('Nothing sold today — the basket was empty.');
  lines.push(`Coins from the market: +${sale.value}`);
  if (summary.events) {
    const ripe = summary.events.filter((e) => e.kind === 'ripe').length;
    const wilted = summary.events.filter((e) => e.kind === 'wilted').length;
    const slow = summary.events.filter((e) => e.kind === 'slow').length;
    if (ripe > 0) lines.push(`🌼 ${ripe} crop${ripe > 1 ? 's' : ''} ripened overnight.`);
    if (wilted > 0) lines.push(`🥀 ${wilted} crop${wilted > 1 ? 's' : ''} wilted — clear it for compost.`);
    if (slow > 0) lines.push(`🍂 ${slow} crop${slow > 1 ? 's' : ''} grew slowly on tired soil.`);
  }
  lines.push('');
  lines.push(`Tomorrow (Day ${season.day}): ${season.weather === 'rain' ? '🌧 Rain — free water!' : season.weather === 'cloud' ? '☁ Cloudy' : '☀ Sunny'}`);
  lines.push(`Market will want: ${CROP_DEFS[season.wantedCrop].name}`);
  lines.push(`Coins: ${season.coins}  ·  Goal: ${FESTIVAL_GOAL_COINS} by Day ${SEASON_DAYS}`);
  lines.forEach((line, i) => ctx.fillText(line, CANVAS_W / 2, c.y + 88 + i * 24));
  ctx.fillStyle = '#4c9e57';
  roundRect(ctx, CANVAS_W / 2 - 110, c.y + c.h - 62, 220, 42, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('☀  Begin Day ' + season.day, CANVAS_W / 2, c.y + c.h - 35);
  ctx.textAlign = 'left';
}

export function drawFestival(ctx, season) {
  dim(ctx);
  const c = FESTIVAL_CARD;
  panel(ctx, c.x, c.y, c.w, c.h, season.won ? '#fff8dc' : '#f7efdc');
  ctx.fillStyle = '#2f4a26';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(season.won ? '🎉 Harvest Festival!' : '🌙 The Festival Ends…', CANVAS_W / 2, c.y + 58);
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillStyle = '#6b5a3e';
  ctx.fillText(
    season.won ? 'The garden sang, the baskets overflowed.' : 'The garden did its best — the goal slipped away.',
    CANVAS_W / 2, c.y + 86,
  );
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#2f4a26';
  const s = season.lastSummary || { festivalBonus: 0, varietyBonus: 0, score: season.coins };
  const lines = [
    `Final coins: ${season.coins}  (goal ${FESTIVAL_GOAL_COINS})`,
    `Dusk Pumpkins for the festival: ${season.festivalCropsHarvested}  (+${s.festivalBonus} coins)`,
    `Variety ribbon: ${season.harvestedKinds.size} kinds  (+${s.varietyBonus} coins)`,
    `Crops harvested: ${season.harvestedTotal}  ·  Coins earned: ${season.earnedTotal}`,
    '',
    `Score: ${s.score}`,
    season.won ? 'You win! The village feasts on your harvest. 🏆' : 'Not quite — press R to plant a new season.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, CANVAS_W / 2, c.y + 126 + i * 26));
  ctx.fillStyle = '#4c9e57';
  roundRect(ctx, CANVAS_W / 2 - 130, c.y + c.h - 62, 260, 42, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('↻  Plant a new season  [R]', CANVAS_W / 2, c.y + c.h - 35);
  ctx.textAlign = 'left';
}

export function drawTooltip(ctx, game) {
  const { hoverPlot, tool } = game;
  if (!hoverPlot || game.screen !== 'play') return;
  const plot = game.garden.plotAt(hoverPlot.row, hoverPlot.col);
  if (!plot) return;
  let lines;
  if (plot.wilted) lines = ['Wilted plant', 'Harvest it to clear (+1 compost)'];
  else if (plot.crop) {
    const def = CROP_DEFS[plot.crop];
    const stage = ['seed', 'sprout', 'growing', 'mature'][Math.min(3, Math.floor((plot.progress / def.days) * 3))];
    const ripe = plot.progress >= def.days;
    lines = [`${def.name} — ${ripe ? 'RIPE!' : stage}`, `Growth ${Math.min(plot.progress, def.days)}/${def.days} nights · 💧${plot.moisture}/3 · soil ${plot.fertility}/3`];
  } else {
    lines = ['Empty bed', `Soil 💧${plot.moisture}/3 · fertility ${plot.fertility}/3`, `Tool: ${tool} — click to ${tool === 'plant' ? 'plant' : tool}`];
  }
  ctx.font = '13px sans-serif';
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 20;
  const x = Math.min(game.mouseX + 16, CANVAS_W - w - 8);
  const y = Math.min(game.mouseY + 16, CANVAS_H - 60);
  ctx.fillStyle = 'rgba(30, 40, 25, 0.92)';
  roundRect(ctx, x, y, w, lines.length * 18 + 12, 8);
  ctx.fill();
  ctx.fillStyle = '#fdf8ec';
  ctx.textAlign = 'left';
  lines.forEach((line, i) => ctx.fillText(line, x + 10, y + 20 + i * 18));
}
