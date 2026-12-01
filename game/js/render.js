// render.js — draws the garden itself: sky, beds, soil, the crops at
// each of their four stages, the pond, the gardener with their watering
// can, weather, and the little bursts that answer every action. All art
// is drawn in code; the game loads no image files.

import { plotRect, POND, BED_AREA, GARDEN, CANVAS_W, CANVAS_H } from './layout.js';
import { CROP_DEFS, stageForCrop } from './crops.js';
import { MAX_MOISTURE, MAX_FERTILITY } from './garden.js';

export class Particles {
  constructor() {
    this.list = [];
  }

  spawn(x, y, kind) {
    const colors = { soil: ['#8a6a45', '#6b4f30', '#a9835a'], water: ['#7ec8ff', '#4aa8e8', '#bfe6ff'], leaf: ['#7ed07a', '#4c9e57', '#ffe066'], spark: ['#fff3a0', '#ffd94a', '#ffffff'] };
    const palette = colors[kind] || colors.soil;
    for (let i = 0; i < 10; i++) {
      this.list.push({
        x, y,
        vx: (Math.random() - 0.5) * 130,
        vy: kind === 'water' ? 60 + Math.random() * 80 : -40 - Math.random() * 90,
        life: 0.5 + Math.random() * 0.4,
        age: 0,
        r: 2 + Math.random() * 3.5,
        color: palette[i % palette.length],
      });
    }
  }

  update(dt) {
    for (const p of this.list) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 160 * dt;
    }
    this.list = this.list.filter((p) => p.age < p.life);
  }

  draw(ctx) {
    for (const p of this.list) {
      ctx.globalAlpha = 1 - p.age / p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function soilColor(moisture) {
  // Wet soil is dark and rich; dry soil is pale and dusty.
  const t = moisture / MAX_MOISTURE;
  const r = Math.round(122 - 52 * t);
  const g = Math.round(94 - 34 * t);
  const b = Math.round(58 - 18 * t);
  return `rgb(${r},${g},${b})`;
}

// One crop plant, drawn at the centre of its plot at a given stage.
export function drawCrop(ctx, def, stage, cx, cy, size, timeMs) {
  const s = size;
  const sway = Math.sin(timeMs / 700 + cx) * 2;
  if (stage === 0) {
    // A fresh seed mound with two seed dots.
    ctx.fillStyle = '#5d4126';
    ctx.beginPath();
    ctx.ellipse(cx, cy + s * 0.28, s * 0.34, s * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8d9b0';
    ctx.beginPath();
    ctx.arc(cx - s * 0.1, cy + s * 0.22, s * 0.045, 0, Math.PI * 2);
    ctx.arc(cx + s * 0.1, cy + s * 0.24, s * 0.045, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (stage === 1) {
    // Two plump sprout leaves on a short stem — a sprout, not a tick.
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = s * 0.06;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.3);
    ctx.lineTo(cx, cy + s * 0.02);
    ctx.stroke();
    ctx.fillStyle = def.sprout;
    ctx.beginPath();
    ctx.ellipse(cx - s * 0.17, cy - s * 0.02, s * 0.18, s * 0.1, -0.55, 0, Math.PI * 2);
    ctx.ellipse(cx + s * 0.17, cy - s * 0.02, s * 0.18, s * 0.1, 0.55, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Stages 2 and 3 share the plant body; stage 3 adds ripe fruit.
  const tall = def.id === 'starbean' || def.id === 'duskpumpkin';
  const h = tall ? s * 1.05 : s * 0.8;
  ctx.strokeStyle = def.leaf;
  ctx.lineWidth = s * 0.07;
  ctx.lineCap = 'round';
  if (def.id === 'starbean') {
    // A pole with a climbing vine.
    ctx.strokeStyle = '#8a6a45';
    ctx.lineWidth = s * 0.05;
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.32);
    ctx.lineTo(cx, cy - s * 0.7);
    ctx.stroke();
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = s * 0.06;
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.3);
    ctx.bezierCurveTo(cx - s * 0.3, cy, cx + s * 0.28, cy - s * 0.3, cx - s * 0.1, cy - s * 0.62);
    ctx.stroke();
  } else if (def.id === 'duskpumpkin') {
    // Sprawling leaves.
    for (const dx of [-0.34, -0.12, 0.14, 0.34]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * s + sway * 0.4, cy + s * 0.08, s * 0.2, s * 0.13, dx, 0, Math.PI * 2);
      ctx.fillStyle = def.leaf;
      ctx.fill();
    }
  } else {
    // Leafy bush: three leaves fanning out.
    for (const dx of [-0.26, 0, 0.26]) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + s * 0.3);
      ctx.quadraticCurveTo(cx + dx * s, cy - s * 0.25, cx + dx * s * 1.5 + sway * 0.3, cy - h * 0.55);
      ctx.stroke();
    }
    ctx.fillStyle = def.leaf;
    for (const dx of [-0.3, 0, 0.3]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * s, cy - s * 0.28, s * 0.17, s * 0.22, dx * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (stage === 2) {
    // Growing: one small unripe fruit.
    ctx.fillStyle = def.fruit;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(cx + s * 0.1, cy - s * 0.05, s * 0.09, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    return;
  }
  // Stage 3, mature: ripe fruit, unmistakable per crop.
  ctx.fillStyle = def.fruit;
  if (def.id === 'glowcarrot') {
    for (const dx of [-0.2, 0.05, 0.28]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * s - s * 0.09, cy + s * 0.18);
      ctx.lineTo(cx + dx * s + s * 0.09, cy + s * 0.18);
      ctx.lineTo(cx + dx * s, cy + s * 0.42);
      ctx.closePath();
      ctx.fill();
    }
  } else if (def.id === 'duskpumpkin') {
    ctx.beginPath();
    ctx.ellipse(cx + s * 0.08, cy + s * 0.22, s * 0.3, s * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c85a1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + s * 0.08, cy + s * 0.02);
    ctx.quadraticCurveTo(cx + s * 0.16, cy - s * 0.08, cx + s * 0.1, cy - s * 0.14);
    ctx.stroke();
  } else if (def.id === 'moonberry') {
    const glow = 0.5 + 0.3 * Math.sin(timeMs / 400);
    ctx.globalAlpha = glow;
    for (const [dx, dy] of [[-0.24, -0.28], [0.05, -0.42], [0.3, -0.2], [-0.05, -0.12]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, cy + dy * s, s * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (def.id === 'starbean') {
    for (const [dx, dy] of [[-0.16, -0.5], [0.12, -0.34], [-0.02, -0.62]]) {
      drawStar(ctx, cx + dx * s, cy + dy * s, s * 0.11);
    }
  } else {
    // Rainmint: pale flowers on the bush.
    ctx.fillStyle = '#eafaf0';
    for (const [dx, dy] of [[-0.3, -0.4], [0, -0.52], [0.3, -0.38]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, cy + dy * s, s * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawStar(ctx, x, y, r) {
  ctx.fillStyle = '#ffe066';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(ang) * rad;
    const py = y + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

// The gardener: straw hat, green apron, and the watering can in hand.
// They stand where they last worked and lean toward the mouse.
export function drawGardener(ctx, gx, gy, tool, mouseX, timeMs) {
  const lean = Math.max(-6, Math.min(6, (mouseX - gx) * 0.03));
  const bob = Math.sin(timeMs / 300) * 1.5;
  ctx.save();
  ctx.translate(gx + lean, gy + bob);
  // Legs and boots.
  ctx.fillStyle = '#5b4636';
  ctx.fillRect(-9, 16, 7, 14);
  ctx.fillRect(2, 16, 7, 14);
  // Apron body.
  ctx.fillStyle = '#3f7d4e';
  roundRect(ctx, -13, -8, 26, 26, 7);
  ctx.fill();
  ctx.fillStyle = '#7a5c3e';
  ctx.fillRect(-13, -8, 26, 6);
  // Head + straw hat.
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(0, -16, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath();
  ctx.ellipse(0, -21, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.arc(0, -23, 8, Math.PI, 0);
  ctx.fill();
  // The watering can, held out to the side the gardener faces.
  const dir = lean >= 0 ? 1 : -1;
  const canX = dir * 20;
  const tilt = tool === 'water' ? -0.5 : -0.15;
  ctx.save();
  ctx.translate(canX, 2);
  ctx.rotate(tilt * dir);
  ctx.fillStyle = '#5aa8d8';
  roundRect(ctx, -11, -6, 22, 13, 4);
  ctx.fill();
  ctx.fillStyle = '#3f8ab5';
  ctx.fillRect(-13, -9, 5, 5);
  ctx.strokeStyle = '#3f8ab5';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(11, -2);
  ctx.lineTo(20, 4);
  ctx.stroke();
  ctx.fillStyle = '#7ec8ff';
  ctx.beginPath();
  ctx.arc(21, 5, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

export function drawGardenScene(ctx, view) {
  const { garden, season, gardener, tool, hover, timeMs } = view;
  // Sky and grass.
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  sky.addColorStop(0, season.weather === 'rain' ? '#9db8c9' : '#bfe3ff');
  sky.addColorStop(0.5, '#dff3d8');
  sky.addColorStop(1, '#cfe8b8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#8fbf6f';
  ctx.fillRect(GARDEN.x, GARDEN.y, GARDEN.w, GARDEN.h);
  // Soft sun (or grey cloud light when raining).
  if (season.weather !== 'rain') {
    ctx.fillStyle = 'rgba(255, 236, 150, 0.85)';
    ctx.beginPath();
    ctx.arc(920, 96, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 236, 150, 0.25)';
    ctx.beginPath();
    ctx.arc(920, 96, 40, 0, Math.PI * 2);
    ctx.fill();
  }
  // Garden title over the beds.
  ctx.fillStyle = '#2f4a26';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌱  The Beds — click a plot to work it', BED_AREA.x, BED_AREA.y - 14);

  // Beds: timber frames with soil plots inside.
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 6; col++) {
      const r = plotRect(row, col);
      const plot = garden.plotAt(row, col);
      ctx.fillStyle = '#7a5c3e';
      roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 10);
      ctx.fill();
      ctx.fillStyle = soilColor(plot.moisture);
      roundRect(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.fill();
      // Furrows.
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 2;
      for (let f = 1; f < 4; f++) {
        ctx.beginPath();
        ctx.moveTo(r.x + 8, r.y + (r.h / 4) * f);
        ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 4) * f);
        ctx.stroke();
      }
      // Fertility: little golden dots along the top edge.
      for (let f = 0; f < MAX_FERTILITY; f++) {
        ctx.fillStyle = f < plot.fertility ? '#e8c85a' : 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.arc(r.x + 12 + f * 12, r.y + 10, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Moisture drops along the bottom edge.
      for (let m = 0; m < MAX_MOISTURE; m++) {
        ctx.fillStyle = m < plot.moisture ? '#5aa8d8' : 'rgba(255,255,255,0.25)';
        ctx.beginPath();
        ctx.arc(r.x + 12 + m * 12, r.y + r.h - 10, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      if (plot.wilted) {
        // A wilted plant: brown, drooping, with a skull of dry leaves.
        ctx.strokeStyle = '#6b4f30';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(r.x + r.w / 2, r.y + r.h - 18);
        ctx.quadraticCurveTo(r.x + r.w / 2 - 14, r.y + r.h / 2, r.x + r.w / 2 - 20, r.y + 30);
        ctx.stroke();
        ctx.fillStyle = '#8a6a45';
        ctx.font = 'bold 22px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🥀', r.x + r.w / 2, r.y + r.h / 2 + 8);
        ctx.font = 'bold 11px sans-serif';
        ctx.fillStyle = '#5d4126';
        ctx.fillText('WILTED — harvest to clear', r.x + r.w / 2, r.y + r.h - 26);
      } else if (plot.crop) {
        const def = CROP_DEFS[plot.crop];
        const stage = stageForCrop(def, plot.progress);
        drawCrop(ctx, def, stage, r.x + r.w / 2, r.y + r.h / 2 + 6, Math.min(r.w, r.h) * 0.5, timeMs);
        if (stage === 3) {
          // Ripe glow + label so a ripe crop reads at a glance.
          ctx.fillStyle = 'rgba(255, 240, 160, 0.35)';
          ctx.beginPath();
          ctx.arc(r.x + r.w / 2, r.y + r.h / 2, 34, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#2f4a26';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('RIPE!', r.x + r.w / 2, r.y + 24);
        }
      }
      // Hover ring on the plot under the mouse.
      if (hover && hover.row === row && hover.col === col) {
        ctx.strokeStyle = tool === 'water' ? '#5aa8d8' : tool === 'harvest' ? '#e8c85a' : '#ffffff';
        ctx.lineWidth = 3;
        roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 10);
        ctx.stroke();
      }
    }
  }

  // The pond, bottom-right of the garden.
  ctx.fillStyle = '#6b8f5a';
  roundRect(ctx, POND.x - 4, POND.y - 4, POND.w + 8, POND.h + 8, 16);
  ctx.fill();
  ctx.fillStyle = '#5aa8d8';
  roundRect(ctx, POND.x, POND.y, POND.w, POND.h, 12);
  ctx.fill();
  ctx.fillStyle = '#7ec8ff';
  ctx.beginPath();
  ctx.ellipse(POND.x + POND.w / 2, POND.y + 22, 46, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f4a26';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('💧 Pond — click to refill can', POND.x + POND.w / 2, POND.y + POND.h - 12);

  // The gardener, standing where they last worked.
  drawGardener(ctx, gardener.x, gardener.y, tool, view.mouseX || gardener.x, timeMs);

  // Rain streaks on rainy days.
  if (season.weather === 'rain') {
    ctx.strokeStyle = 'rgba(120, 170, 220, 0.55)';
    ctx.lineWidth = 2;
    const t = timeMs / 16;
    for (let i = 0; i < 40; i++) {
      const x = ((i * 137 + t * 3) % (CANVAS_W + 40)) - 20;
      const y = ((i * 89 + t * 9) % (CANVAS_H + 40)) - 20;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 16);
      ctx.stroke();
    }
  }
}
