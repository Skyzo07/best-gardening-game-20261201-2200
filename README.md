# 🌙 Moonpetal Garden

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Skyzo07/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Skyzo07/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

A complete, original gardening game for the [best gardening game](https://make.fun/c/best-gardening-game-20261201-2200) bounty. Fourteen days of Leafseason, three beds, five invented crops — and a Harvest Festival that judges the whole season.

## The game

You inherit a little garden with 18 plots in 3 beds. Plant seeds, keep them watered, harvest when ripe, and sell at the market. Bring in **150 coins by the Harvest Festival on Day 14** to win.

**Five crops, five schedules** — every one original:

| Crop | Nights | Water | Sells for |
| --- | --- | --- | --- |
| Rainmint | 1 | 💧1 | 5c ×2 |
| Glowcarrot | 2 | 💧1 | 11c ×2 |
| Moonberry | 3 | 💧2 | 20c ×3 |
| Starbean | 4 | 💧2 | 30c ×3 |
| Dusk Pumpkin | 6 | 💧3 | 55c ×1 |

**The depth is in the choices:**

- **Water carries between days.** Soil holds 0–3 moisture and dries one step a night; a crop only grows on nights it drank enough. Two dry nights in a row and it wilts.
- **Soil carries too.** Every harvest drains a plot's fertility; at zero fertility a crop grows at half speed until you feed it compost.
- **The market wants one crop a day at double price** — plant for tomorrow's market, not today's. Rain waters every bed for free, so a rainy forecast changes what you plant.
- **The festival rewards the long game:** every Dusk Pumpkin harvested all season pays +10 coins, and harvesting 4 different crops earns a +25 variety ribbon.
- **The can is limited.** Ten pours, then a walk to the pond. Spend them where they matter.

## How to play

- **Click a bed** to work it with the current tool; **click a seed** in the pouch to pick it, **+** to buy one.
- **Click the pond** to refill the watering can.
- **Space / End day** ends the day: the basket sells, the crops grow overnight, and the morning brings the weather and the market.
- Keys: **1–5** pick seeds · **Q** plant · **W** water · **E** harvest · **C** compost · **S** sell basket · **M** mute · **R** new season.

## Screenshots

Real renders of the game in a browser: a mid-season garden with crops at every stage, a rainy day's watering, a harvest morning at the market, and the Harvest Festival itself.

## Structure

All art is drawn in code and all sound is synthesised live with WebAudio — the game loads nothing over the network.

- `game/index.html` — the page; one canvas, one module script.
- `game/js/main.js` — the game: screens, tools, actions, the gardener, the debug hook.
- `game/js/crops.js` — the five crops: cost, schedule, water need, prices.
- `game/js/garden.js` — beds and plots: plant, water, harvest, compost, overnight growth and wilting.
- `game/js/season.js` — the fourteen days: deterministic weather, the daily market, the festival goal and score.
- `game/js/render.js` — the garden scene: beds, crops at four stages, gardener with watering can, pond, rain, particles.
- `game/js/hud.js` — the panels: seed pouch, harvest basket, season calendar, market board, goal tracker, overlays.
- `game/js/layout.js` — where everything sits on the 1280×800 canvas.
- `game/js/input.js` — mouse and keyboard.
- `game/js/audio.js` — synthesised sound effects.

## Play it

Serve `game/` with any static server and open `index.html` in a desktop browser. No build step, no network.

## License

MIT — see [LICENSE](LICENSE).
