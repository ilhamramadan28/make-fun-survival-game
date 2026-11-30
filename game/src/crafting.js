// Emberfall Vale — crafting and the build panel: what a recipe costs, what
// the player can afford, and the short messages that explain what happened.
import { ITEM_LABELS, RECIPES } from './config.js';

export const BUILD_ORDER = ['campfire', 'torch', 'wall'];

export function recipeCostText(name) {
  const recipe = RECIPES[name];
  return Object.entries(recipe)
    .filter(([item]) => item !== 'label' && item !== 'key')
    .map(([item, cost]) => `${cost} ${ITEM_LABELS[item]}`)
    .join(' + ');
}

export function affordableRecipes(player) {
  return BUILD_ORDER.filter((name) => player.canAfford(name));
}

export class Toasts {
  constructor() {
    this.list = [];
  }

  push(text) {
    this.list.push({ text, life: 2.6 });
    if (this.list.length > 4) this.list.shift();
  }

  step(dt) {
    for (const toast of this.list) toast.life -= dt;
    this.list = this.list.filter((t) => t.life > 0);
  }
}

export class CraftPanel {
  constructor() {
    this.open = false;
  }

  toggle() {
    this.open = !this.open;
  }
}
