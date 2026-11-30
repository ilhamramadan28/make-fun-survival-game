// Emberfall Vale — tuning constants. One place for every number the game
// balances on, so the rest of the code reads as rules, not magic numbers.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 2400;
export const WORLD_H = 1800;
export const TILE = 48;

// A full day lasts two and a half minutes of play.
export const DAY_LENGTH = 150;
export const DAY_START = 0.08;

export const PLAYER = {
  radius: 16,
  speed: 195,
  maxHealth: 100,
  maxHunger: 100,
  gatherRange: 62,
  gatherHits: 3,
  hitTime: 0.45,
  attackRange: 78,
  attackArc: 1.9,
  attackTime: 0.28,
  attackCooldown: 0.34,
  axeDamage: 34,
  hungerDrain: 100 / 240,
  starveDamage: 3,
};

export const WOLF = {
  radius: 15,
  speed: 128,
  maxHealth: 100,
  biteDamage: 12,
  biteCooldown: 1.0,
  biteRange: 34,
  fearRadius: 170,
  nightCap: 3,
};

export const RECIPES = {
  campfire: { wood: 5, stone: 3, label: 'Campfire', key: '1' },
  torch: { wood: 2, fiber: 1, label: 'Torch', key: '2' },
  wall: { wood: 4, label: 'Palisade', key: '3' },
};

export const CAMPFIRE = { lightRadius: 240, healPerSecond: 1.6 };
export const TORCH = { lightRadius: 130 };
export const WALL = { size: 48 };

export const FOOD = {
  berry: { hunger: 12, health: 0, label: 'Wild Berry' },
  meat: { hunger: 30, health: 6, label: 'Roast Wolf Meat' },
};

export const ITEM_LABELS = {
  wood: 'Wood',
  stone: 'Stone',
  berry: 'Berry',
  fiber: 'Fiber',
  meat: 'Meat',
  pelt: 'Pelt',
};
