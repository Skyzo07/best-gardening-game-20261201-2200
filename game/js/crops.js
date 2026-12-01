// crops.js — every crop Moonpetal Garden grows: its cost, schedule, water
// need, look at each stage, and what it sells for. All names and art are
// original to this game; nothing here copies another gardening game.

export const CROP_IDS = ['rainmint', 'glowcarrot', 'moonberry', 'starbean', 'duskpumpkin'];

// days: nights of watered growth from seed to mature. water: moisture a
// plot must hold for the crop to drink each night (1 = a sprinkle).
// yield: how many of the crop one mature plot gives at harvest.
export const CROP_DEFS = {
  rainmint: {
    id: 'rainmint',
    name: 'Rainmint',
    blurb: 'One night and it is ready. Small coin, fast hands.',
    seedCost: 2,
    sellPrice: 5,
    days: 1,
    water: 1,
    yield: 2,
    leaf: '#3fae6a',
    fruit: '#7fe0a8',
    sprout: '#8fe3ae',
  },
  glowcarrot: {
    id: 'glowcarrot',
    name: 'Glowcarrot',
    blurb: 'Two nights underground, then a lantern-orange root.',
    seedCost: 4,
    sellPrice: 11,
    days: 2,
    water: 1,
    yield: 2,
    leaf: '#4c9e57',
    fruit: '#ff9a3d',
    sprout: '#7cc47f',
  },
  moonberry: {
    id: 'moonberry',
    name: 'Moonberry',
    blurb: 'Three nights. Pale berries that glow at dusk.',
    seedCost: 7,
    sellPrice: 20,
    days: 3,
    water: 2,
    yield: 3,
    leaf: '#5d8a4a',
    fruit: '#c9b8ff',
    sprout: '#a5d68f',
  },
  starbean: {
    id: 'starbean',
    name: 'Starbean',
    blurb: 'Four nights up a pole. Pods like little stars.',
    seedCost: 10,
    sellPrice: 30,
    days: 4,
    water: 2,
    yield: 3,
    leaf: '#3f8f5f',
    fruit: '#ffe066',
    sprout: '#93d17c',
  },
  duskpumpkin: {
    id: 'duskpumpkin',
    name: 'Dusk Pumpkin',
    blurb: 'Six nights for the festival prize. Thirsty, but worth it.',
    seedCost: 15,
    sellPrice: 55,
    days: 6,
    water: 3,
    yield: 1,
    leaf: '#4a7d3a',
    fruit: '#ff7b2f',
    sprout: '#86c06a',
  },
};

export const FESTIVAL_CROP = 'duskpumpkin';
export const FESTIVAL_BONUS_PER_CROP = 10;
export const VARIETY_BONUS_COINS = 25;
export const VARIETY_BONUS_COUNT = 4;

// Stage names shown in the plot tooltip, in growth order.
export const STAGE_NAMES = ['seed', 'sprout', 'growing', 'mature'];

// How many nights of watered growth move a crop one visible stage.
// A crop with `days` nights to mature shows stage = floor(progress /
// days * 3) while growing, so every crop is recognisable at each stage.
export function stageForCrop(def, progress) {
  if (progress <= 0) return 0;
  if (progress >= def.days) return 3;
  return Math.min(2, Math.floor((progress / def.days) * 3));
}

export function isMature(def, progress) {
  return progress >= def.days;
}

// Coins one harvested crop is worth at the market stall today. The
// market doubles the price of its wanted crop; the festival adds its
// bonus to the festival crop on the last day only.
export function salePrice(def, wantedId, festivalDay) {
  let price = def.sellPrice;
  if (def.id === wantedId) price *= 2;
  if (festivalDay && def.id === FESTIVAL_CROP) price += FESTIVAL_BONUS_PER_CROP;
  return price;
}

export function cropById(id) {
  return CROP_DEFS[id] || null;
}

// The seed pouch lists crops in planting order, cheapest first.
export function seedShopList() {
  return CROP_IDS.map((id) => CROP_DEFS[id]);
}

// The fastest crop, for the "what should I plant on the last day" hint.
export function fastestCrop() {
  return CROP_IDS.map((id) => CROP_DEFS[id]).reduce((a, b) => (a.days <= b.days ? a : b));
}

// Profit per night, for the seed pouch tooltip: what a plot earns per
// night of garden time if it is watered and sold at the plain price.
export function coinsPerNight(def) {
  return ((def.sellPrice * def.yield - def.seedCost) / def.days).toFixed(1);
}
