// Emberfall Vale — the wolves. They hunt only after dark, keep clear of
// campfire light, and fall to the axe. One wolf is a scare; three at once
// are the reason to build before nightfall.
import { CAMPFIRE, PLAYER, WALL, WOLF } from './config.js';

export class WolfPack {
  constructor(world, player) {
    this.world = world;
    this.player = player;
    this.wolves = [];
    this.spawnTimer = 0;
  }

  reset() {
    this.wolves = [];
    this.spawnTimer = 0;
  }

  spawnOne() {
    const edge = this.world.rng.int(0, 3);
    const margin = 60;
    let x = 0;
    let y = 0;
    if (edge === 0) {
      x = this.world.rng.range(0, 2400);
      y = margin;
    } else if (edge === 1) {
      x = this.world.rng.range(0, 2400);
      y = 1800 - margin;
    } else if (edge === 2) {
      x = margin;
      y = this.world.rng.range(0, 1800);
    } else {
      x = 2400 - margin;
      y = this.world.rng.range(0, 1800);
    }
    // Spawn near the player instead of a far edge: the hunt must arrive.
    const angle = this.world.rng.range(0, Math.PI * 2);
    const dist = this.world.rng.range(420, 560);
    x = Math.max(40, Math.min(2360, this.player.x + Math.cos(angle) * dist));
    y = Math.max(40, Math.min(1760, this.player.y + Math.sin(angle) * dist));
    this.wolves.push({
      x,
      y,
      health: WOLF.maxHealth,
      biteCooldown: 0,
      growl: this.world.rng.range(0, 2),
      phase: this.world.rng.range(0, Math.PI * 2),
    });
  }

  campfireNear(x, y) {
    return this.world.structures.some(
      (s) => s.kind === 'campfire' && Math.hypot(s.x - x, s.y - y) < WOLF.fearRadius,
    );
  }

  /** Apply the player's axe swing; returns wolves hit. */
  applyAttack() {
    const p = this.player;
    let hits = 0;
    for (const wolf of [...this.wolves]) {
      const d = Math.hypot(wolf.x - p.x, wolf.y - p.y);
      if (d > PLAYER.attackRange + WOLF.radius) continue;
      const angle = Math.atan2(wolf.y - p.y, wolf.x - p.x);
      let diff = Math.abs(angle - p.facing);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff > PLAYER.attackArc / 2 + 0.35) continue;
      wolf.health -= PLAYER.axeDamage;
      const push = 46;
      wolf.x += Math.cos(angle) * push;
      wolf.y += Math.sin(angle) * push;
      hits += 1;
      if (wolf.health <= 0) {
        const index = this.wolves.indexOf(wolf);
        if (index >= 0) this.wolves.splice(index, 1);
        p.inventory.meat += 1;
        p.inventory.pelt += 1;
        p.wolvesSlain += 1;
      }
    }
    return hits;
  }

  step(dt) {
    const phase = this.world.phase();
    const cap = Math.min(WOLF.nightCap + Math.floor(this.world.day / 2), 6);
    if (phase === 'night' && this.wolves.length < cap) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = 6;
        this.spawnOne();
      }
    } else if (phase !== 'night') {
      this.spawnTimer = 2;
    }
    const p = this.player;
    for (const wolf of this.wolves) {
      wolf.biteCooldown = Math.max(0, wolf.biteCooldown - dt);
      wolf.growl = Math.max(0, wolf.growl - dt);
      const dx = p.x - wolf.x;
      const dy = p.y - wolf.y;
      const d = Math.hypot(dx, dy) || 1;
      const scared = this.campfireNear(wolf.x, wolf.y);
      // A scared wolf circles the firelight instead of closing in.
      const dirX = scared ? -dy / d : dx / d;
      const dirY = scared ? dx / d : dy / d;
      const speed = scared ? WOLF.speed * 0.6 : WOLF.speed;
      wolf.x += dirX * speed * dt;
      wolf.y += dirY * speed * dt;
      // Walls stop wolves cold.
      for (const s of this.world.structures) {
        if (s.kind !== 'wall') continue;
        const half = WALL.size / 2;
        const cx = Math.max(s.x - half, Math.min(wolf.x, s.x + half));
        const cy = Math.max(s.y - half, Math.min(wolf.y, s.y + half));
        const wd = Math.hypot(wolf.x - cx, wolf.y - cy);
        if (wd < WOLF.radius && wd > 0.01) {
          wolf.x += ((wolf.x - cx) / wd) * (WOLF.radius - wd);
          wolf.y += ((wolf.y - cy) / wd) * (WOLF.radius - wd);
        }
      }
      if (!p.dead && d < WOLF.biteRange && wolf.biteCooldown <= 0) {
        wolf.biteCooldown = WOLF.biteCooldown;
        p.hurt(WOLF.biteDamage);
      }
    }
  }
}
