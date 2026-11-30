// Emberfall Vale — the survivor: movement, gathering, fighting, eating and
// what they carry. The player is the only thing the camera follows, and the
// only inventory the game has.
import { FOOD, PLAYER, RECIPES, WALL } from './config.js';
import { KIND_BUSH, KIND_ROCK, KIND_TREE } from './world.js';

export class Player {
  constructor(world) {
    this.world = world;
    this.x = world.rng.range(900, 1500);
    this.y = world.rng.range(700, 1100);
    // Start on dry land, never in the pond.
    while (world.isWater(this.x, this.y)) {
      this.x = world.rng.range(900, 1500);
      this.y = world.rng.range(700, 1100);
    }
    this.radius = PLAYER.radius;
    this.facing = -Math.PI / 2;
    this.health = PLAYER.maxHealth;
    this.hunger = PLAYER.maxHunger;
    this.inventory = { wood: 0, stone: 0, berry: 2, fiber: 0, meat: 0, pelt: 0 };
    this.selected = 'campfire';
    this.gatherTarget = null;
    this.gatherProgress = 0;
    this.attackTimer = 0;
    this.attackCooldown = 0;
    this.swing = 0;
    this.hurtTimer = 0;
    this.dead = false;
    this.wolvesSlain = 0;
    this.daysSurvived = 0;
    this.moving = false;
  }

  move(dx, dy, dt) {
    if (this.dead) return;
    const len = Math.hypot(dx, dy);
    this.moving = len > 0.01;
    if (!this.moving) return;
    const nx = dx / len;
    const ny = dy / len;
    this.facing = Math.atan2(ny, nx);
    const step = PLAYER.speed * dt;
    const nextX = this.x + nx * step;
    const nextY = this.y + ny * step;
    if (!this.world.isWater(nextX, this.y)) this.x = nextX;
    if (!this.world.isWater(this.x, nextY)) this.y = nextY;
    this.x = Math.max(24, Math.min(2400 - 24, this.x));
    this.y = Math.max(24, Math.min(1800 - 24, this.y));
    for (const s of this.world.structures) {
      if (s.kind !== 'wall') continue;
      const half = WALL.size / 2;
      const cx = Math.max(s.x - half, Math.min(this.x, s.x + half));
      const cy = Math.max(s.y - half, Math.min(this.y, s.y + half));
      const d = Math.hypot(this.x - cx, this.y - cy);
      if (d < this.radius && d > 0.01) {
        this.x += ((this.x - cx) / d) * (this.radius - d);
        this.y += ((this.y - cy) / d) * (this.radius - d);
      }
    }
  }

  /** Hold-to-gather: returns the resource finished this tick, or null. */
  gather(dt) {
    if (this.dead) return null;
    const target = this.world.nearestResource(this.x, this.y, PLAYER.gatherRange);
    if (!target) {
      this.gatherTarget = null;
      this.gatherProgress = 0;
      return null;
    }
    if (this.gatherTarget !== target) {
      this.gatherTarget = target;
      this.gatherProgress = 0;
    }
    this.gatherProgress += dt / PLAYER.hitTime;
    if (this.gatherProgress < 1) return null;
    this.gatherProgress = 0;
    target.hits -= 1;
    const finished = target.hits <= 0;
    if (!finished) return { kind: target.kind, finished: false, hitsLeft: target.hits };
    const index = this.world.resources.indexOf(target);
    if (index >= 0) this.world.resources.splice(index, 1);
    this.gatherTarget = null;
    if (target.kind === KIND_TREE) {
      this.inventory.wood += 3;
      return { kind: KIND_TREE, finished: true, loot: 'wood', amount: 3 };
    }
    if (target.kind === KIND_ROCK) {
      this.inventory.stone += 3;
      return { kind: KIND_ROCK, finished: true, loot: 'stone', amount: 3 };
    }
    this.inventory.berry += 2;
    this.inventory.fiber += 1;
    return { kind: KIND_BUSH, finished: true, loot: 'berry', amount: 2 };
  }

  canAttack() {
    return this.attackCooldown <= 0 && !this.dead;
  }

  startAttack() {
    if (!this.canAttack()) return false;
    this.attackTimer = PLAYER.attackTime;
    this.attackCooldown = PLAYER.attackCooldown;
    this.swing = 1;
    return true;
  }

  eat(kind) {
    if (this.dead) return false;
    const food = FOOD[kind];
    if (!food || this.inventory[kind] <= 0) return false;
    this.inventory[kind] -= 1;
    this.hunger = Math.min(PLAYER.maxHunger, this.hunger + food.hunger);
    this.health = Math.min(PLAYER.maxHealth, this.health + food.health);
    return true;
  }

  canAfford(recipeName) {
    const recipe = RECIPES[recipeName];
    return Object.entries(recipe).every(([item, cost]) => {
      if (item === 'label' || item === 'key') return true;
      return (this.inventory[item] ?? 0) >= cost;
    });
  }

  pay(recipeName) {
    const recipe = RECIPES[recipeName];
    for (const [item, cost] of Object.entries(recipe)) {
      if (item === 'label' || item === 'key') continue;
      this.inventory[item] -= cost;
    }
  }

  /** Place the selected structure ahead of the player; returns it or null. */
  build() {
    if (this.dead) return null;
    const name = this.selected;
    if (!this.canAfford(name)) return null;
    const bx = this.x + Math.cos(this.facing) * 64;
    const by = this.y + Math.sin(this.facing) * 64;
    if (this.world.isWater(bx, by)) return null;
    if (this.world.structures.some((s) => Math.hypot(s.x - bx, s.y - by) < 60)) return null;
    this.pay(name);
    const structure = { kind: name, x: bx, y: by, lit: name !== 'wall' };
    this.world.structures.push(structure);
    return structure;
  }

  nearCampfire() {
    return this.world.structures.some(
      (s) => s.kind === 'campfire' && Math.hypot(s.x - this.x, s.y - this.y) < 200,
    );
  }

  hurt(amount) {
    if (this.dead) return;
    this.health -= amount;
    this.hurtTimer = 0.35;
    if (this.health <= 0) {
      this.health = 0;
      this.dead = true;
    }
  }

  step(dt) {
    if (this.dead) return;
    this.attackTimer = Math.max(0, this.attackTimer - dt);
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.hurtTimer = Math.max(0, this.hurtTimer - dt);
    this.swing = Math.max(0, this.swing - dt * 4);
    this.hunger = Math.max(0, this.hunger - PLAYER.hungerDrain * dt);
    if (this.hunger <= 0) {
      this.health -= PLAYER.starveDamage * dt;
      if (this.health <= 0) {
        this.health = 0;
        this.dead = true;
      }
    } else if (this.nearCampfire()) {
      this.health = Math.min(PLAYER.maxHealth, this.health + 1.6 * dt);
    } else if (this.world.phase() === 'day') {
      this.health = Math.min(PLAYER.maxHealth, this.health + 0.4 * dt);
    }
  }
}
