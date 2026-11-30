// Emberfall Vale — the screenshot scenes behind ?shot=day|night|build|storm.
// Each scene plays the real rules forward from a fresh seeded world with a
// simple autopilot (walk to the nearest thing worth gathering, gather it,
// build a fire before dark), so the frame is what a short game really looks
// like and the same seed always gives the same frame.
import { KIND_BUSH, KIND_ROCK, KIND_TREE } from './world.js';

const STEP = 1 / 30;
const DAY_SECONDS = 40;
const NIGHT_SECONDS = 36;
const BUILD_SECONDS = 42;
const STORM_SECONDS = 44;

/** Steer the player toward a point; returns the movement vector. */
function steerToward(player, x, y) {
  const dx = x - player.x;
  const dy = y - player.y;
  const d = Math.hypot(dx, dy);
  if (d < 8) return { x: 0, y: 0 };
  return { x: dx / d, y: dy / d };
}

/** The autopilot's current errand: wood first, then stone for the fire, then
 *  berries and fibre, then more wood for walls and torches. */
function pickErrand(game) {
  const { world, player } = game;
  const inv = player.inventory;
  const nearest = (kind) => world.resources.filter((r) => r.kind === kind)
    .sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))[0];
  if (inv.wood < 5) {
    const tree = nearest(KIND_TREE);
    if (tree) return { kind: 'gather', target: tree };
  }
  if (inv.stone < 3) {
    const rock = nearest(KIND_ROCK);
    if (rock) return { kind: 'gather', target: rock };
  }
  if (inv.berry < 4 || inv.fiber < 2) {
    const bush = nearest(KIND_BUSH);
    if (bush) return { kind: 'gather', target: bush };
  }
  if (inv.wood < 9) {
    const tree = nearest(KIND_TREE);
    if (tree) return { kind: 'gather', target: tree };
  }
  return { kind: 'idle' };
}

function autopilotStep(game, dt, errand) {
  const { player } = game;
  if (errand.kind === 'gather' && errand.target) {
    const d = Math.hypot(errand.target.x - player.x, errand.target.y - player.y);
    if (d > 46) {
      const move = steerToward(player, errand.target.x, errand.target.y);
      player.move(move.x, move.y, dt);
    } else {
      player.gather(dt);
    }
  }
}

/**
 * Run the game forward `seconds` of simulated play with the autopilot,
 * building a campfire as soon as it can afford one.
 */
function simulate(game, seconds, wantFire) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const errand = pickErrand(game);
    autopilotStep(game, STEP, errand);
    if (wantFire && game.player.canAfford('campfire')) {
      game.player.selected = 'campfire';
      const built = game.player.build();
      if (built) {
        game.toasts.push('Built a campfire — the dark stays back');
        wantFire = false;
      }
    }
    game.tick(STEP, { x: 0, y: 0 }, false, false);
    if (game.player.dead) break;
  }
}

function nightAmbush(game) {
  // Jump the clock to midnight and let the wolves close in.
  game.world.dayFraction = 0.72;
  game.wolves.spawnOne();
  game.wolves.spawnOne();
  game.wolves.spawnOne();
  for (const wolf of game.wolves.wolves) {
    const angle = game.world.rng.range(0, Math.PI * 2);
    wolf.x = game.player.x + Math.cos(angle) * game.world.rng.range(130, 200);
    wolf.y = game.player.y + Math.sin(angle) * game.world.rng.range(130, 200);
  }
  // The player is mid-swing at the nearest wolf.
  game.player.facing = Math.atan2(
    game.wolves.wolves[0].y - game.player.y,
    game.wolves.wolves[0].x - game.player.x,
  );
  game.player.startAttack();
  game.tick(STEP, { x: 0, y: 0 }, false, false);
}

/**
 * Set the game to the named scene and return the screen to draw. Any other
 * name is the day scene.
 */
export function stageShot(name, game) {
  game.reset(20261130);
  if (name === 'night') {
    simulate(game, NIGHT_SECONDS, true);
    game.player.selected = 'torch';
    if (game.player.canAfford('torch')) game.player.build();
    if (game.player.canAfford('torch')) game.player.build();
    nightAmbush(game);
    return { screen: 'play' };
  }
  if (name === 'build') {
    simulate(game, BUILD_SECONDS, true);
    game.player.selected = 'wall';
    if (game.player.canAfford('wall')) game.player.build();
    if (game.player.canAfford('wall')) game.player.build();
    game.player.selected = 'torch';
    if (game.player.canAfford('torch')) game.player.build();
    game.world.dayFraction = 0.56;
    game.craftPanel.open = true;
    game.tick(STEP, { x: 0, y: 0 }, false, false);
    return { screen: 'play' };
  }
  if (name === 'storm') {
    simulate(game, STORM_SECONDS, true);
    game.world.weather = 'rain';
    game.world.dayFraction = 0.58;
    game.player.health = 62;
    game.player.hunger = 48;
    nightAmbush(game);
    game.tick(STEP, { x: 0, y: 0 }, false, false);
    return { screen: 'play' };
  }
  simulate(game, DAY_SECONDS, true);
  return { screen: 'play' };
}
