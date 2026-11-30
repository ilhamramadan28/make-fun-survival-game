// Emberfall Vale — the world: terrain, resources, the day/night clock and
// the weather. Everything the player gathers, builds on or hides from lives
// here, and the clock decides what is safe.
import { DAY_LENGTH, TILE, WORLD_H, WORLD_W } from './config.js';
import { makeRng } from './random.js';

export const TILE_GRASS = 0;
export const TILE_DIRT = 1;
export const TILE_SAND = 2;
export const TILE_WATER = 3;

export const KIND_TREE = 'tree';
export const KIND_ROCK = 'rock';
export const KIND_BUSH = 'bush';
export const KIND_FLOWER = 'flower';

const TREE_HITS = 3;
const ROCK_HITS = 3;
const BUSH_HITS = 2;

/** Smooth value noise over a coarse grid, for rolling terrain variation. */
function makeNoise(rng, cells) {
  const grid = [];
  for (let y = 0; y <= cells; y += 1) {
    grid.push([]);
    for (let x = 0; x <= cells; x += 1) grid[y].push(rng.next());
  }
  const smooth = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const gx = x * cells;
    const gy = y * cells;
    const x0 = Math.floor(gx);
    const y0 = Math.floor(gy);
    const x1 = Math.min(cells, x0 + 1);
    const y1 = Math.min(cells, y0 + 1);
    const fx = smooth(gx - x0);
    const fy = smooth(gy - y0);
    const a = grid[y0][x0] + (grid[y0][x1] - grid[y0][x0]) * fx;
    const b = grid[y1][x0] + (grid[y1][x1] - grid[y1][x0]) * fx;
    return a + (b - a) * fy;
  };
}

export class World {
  constructor(seed) {
    this.seed = seed;
    this.rng = makeRng(seed);
    this.time = 0;
    this.day = 1;
    this.dayFraction = 0.08;
    this.weather = 'clear';
    this.weatherTimer = 45;
    this.rainDrops = [];
    this.tiles = [];
    this.resources = [];
    this.structures = [];
    this.generate();
  }

  generate() {
    const rng = this.rng;
    const cols = Math.ceil(WORLD_W / TILE);
    const rows = Math.ceil(WORLD_H / TILE);
    const noise = makeNoise(rng, 9);
    const pondX = 0.72;
    const pondY = 0.3;
    for (let y = 0; y < rows; y += 1) {
      this.tiles.push([]);
      for (let x = 0; x < cols; x += 1) {
        const cx = (x + 0.5) / cols;
        const cy = (y + 0.5) / rows;
        const pond = Math.hypot(cx - pondX, (cy - pondY) * 1.25);
        const n = noise(cx, cy);
        let tile = TILE_GRASS;
        if (pond < 0.11) tile = TILE_WATER;
        else if (pond < 0.15) tile = TILE_SAND;
        else if (n > 0.62) tile = TILE_DIRT;
        this.tiles[y].push(tile);
      }
    }
    const clearOfWater = (x, y) => {
      const tx = Math.floor(x / TILE);
      const ty = Math.floor(y / TILE);
      if (tx < 1 || ty < 1 || tx >= cols - 1 || ty >= rows - 1) return false;
      return this.tiles[ty][tx] !== TILE_WATER;
    };
    const scatter = (kind, count, minGap) => {
      let placed = 0;
      let guard = 0;
      while (placed < count && guard < count * 40) {
        guard += 1;
        const x = rng.range(90, WORLD_W - 90);
        const y = rng.range(90, WORLD_H - 90);
        if (!clearOfWater(x, y)) continue;
        if (Math.hypot(x - WORLD_W / 2, y - WORLD_H / 2) < 120) continue;
        if (this.resources.some((r) => Math.hypot(r.x - x, r.y - y) < minGap)) continue;
        const hits = kind === KIND_TREE ? TREE_HITS : kind === KIND_ROCK ? ROCK_HITS : BUSH_HITS;
        this.resources.push({
          kind,
          x,
          y,
          hits,
          maxHits: hits,
          sway: rng.range(0, Math.PI * 2),
          size: rng.range(0.85, 1.25),
        });
        placed += 1;
      }
    };
    scatter(KIND_TREE, 95, 70);
    scatter(KIND_ROCK, 48, 80);
    scatter(KIND_BUSH, 42, 70);
    scatter(KIND_FLOWER, 70, 46);
  }

  tileAt(x, y) {
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);
    if (tx < 0 || ty < 0 || ty >= this.tiles.length || tx >= this.tiles[0].length) return TILE_GRASS;
    return this.tiles[ty][tx];
  }

  isWater(x, y) {
    return this.tileAt(x, y) === TILE_WATER;
  }

  nearestResource(x, y, range) {
    let best = null;
    let bestD = range;
    for (const r of this.resources) {
      if (r.kind === KIND_FLOWER) continue;
      const d = Math.hypot(r.x - x, r.y - y);
      if (d < bestD) {
        bestD = d;
        best = r;
      }
    }
    return best;
  }

  /** 0 = dawn, 0.25 = noon, 0.5 = dusk, 0.6..0.95 = night, 1 = dawn. */
  phase() {
    const f = this.dayFraction;
    if (f < 0.5) return 'day';
    if (f < 0.6) return 'dusk';
    if (f < 0.95) return 'night';
    return 'dawn';
  }

  /** 0 at noon, 1 at deep night. */
  darkness() {
    const f = this.dayFraction;
    if (f < 0.45) return 0;
    if (f < 0.6) return (f - 0.45) / 0.15;
    if (f < 0.95) return 1;
    return 1 - (f - 0.95) / 0.05;
  }

  sunAngle() {
    return this.dayFraction * Math.PI * 2 - Math.PI / 2;
  }

  step(dt) {
    this.time += dt;
    this.dayFraction += dt / DAY_LENGTH;
    if (this.dayFraction >= 1) {
      this.dayFraction -= 1;
      this.day += 1;
    }
    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      this.weatherTimer = this.rng.range(30, 70);
      this.weather = this.rng.chance(0.28) ? 'rain' : 'clear';
      if (this.weather === 'rain') {
        this.rainDrops = [];
        for (let i = 0; i < 90; i += 1) {
          this.rainDrops.push({
            x: this.rng.range(0, 1280),
            y: this.rng.range(0, 720),
            speed: this.rng.range(520, 760),
          });
        }
      }
    }
    if (this.weather === 'rain') {
      for (const drop of this.rainDrops) {
        drop.y += drop.speed * dt;
        drop.x -= drop.speed * dt * 0.18;
        if (drop.y > 720) {
          drop.y = -20;
          drop.x = this.rng.range(0, 1400);
        }
      }
    }
  }

  reset(seed) {
    const fresh = new World(seed);
    this.seed = fresh.seed;
    this.rng = fresh.rng;
    this.time = 0;
    this.day = 1;
    this.dayFraction = 0.08;
    this.weather = 'clear';
    this.weatherTimer = 45;
    this.rainDrops = [];
    this.tiles = fresh.tiles;
    this.resources = fresh.resources;
    this.structures = [];
  }
}
