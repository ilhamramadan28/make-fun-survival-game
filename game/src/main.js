// Emberfall Vale — the wiring: the game loop, keyboard and mouse input, and
// the screenshot mode. Play is WASD + E to gather, Space to swing the axe,
// 1/2/3 + F to build, Q/R to eat, C for the craft panel.
import { PLAYER, VIEW_H, VIEW_W } from './config.js';
import { SoundBank } from './audio.js';
import { CraftPanel, Toasts } from './crafting.js';
import { WolfPack } from './enemies.js';
import { Player } from './player.js';
import { Renderer } from './render.js';
import { stageShot } from './shots.js';
import { World } from './world.js';

const SHOT_SEED = 20261130;

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    this.sounds = new SoundBank();
    this.toasts = new Toasts();
    this.craftPanel = new CraftPanel();
    this.screen = 'title';
    this.keys = new Set();
    this.gatherHeld = false;
    this.attackHeld = false;
    this.lastPhase = 'day';
    this.reset(Math.floor(Math.random() * 1000000));
    this.screen = 'title';
  }

  reset(seed) {
    this.world = new World(seed);
    this.player = new Player(this.world);
    this.wolves = new WolfPack(this.world, this.player);
    this.toasts = new Toasts();
    this.craftPanel = new CraftPanel();
    this.screen = 'play';
    this.lastPhase = this.world.phase();
  }

  moveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;
    return { x, y };
  }

  tick(dt, move, gatherHeld, attackHeld) {
    const { world, player, wolves } = this;
    world.step(dt);
    const phase = world.phase();
    if (phase !== this.lastPhase) {
      if (phase === 'dusk') this.toasts.push('Dusk — night is coming. Light a fire.');
      if (phase === 'night') {
        this.toasts.push('Night falls — wolves hunt in the dark');
        this.sounds.growl();
      }
      if (phase === 'day' && this.lastPhase !== 'day') {
        player.daysSurvived = world.day - 1;
        this.toasts.push(`Day ${world.day} — you survived the night`);
      }
      this.lastPhase = phase;
    }
    player.move(move.x, move.y, dt);
    if (gatherHeld) {
      const result = player.gather(dt);
      if (result) {
        if (result.finished) {
          const label = { tree: 'Wood', rock: 'Stone', bush: 'Berries' }[result.kind] || 'loot';
          this.toasts.push(`Gathered +${result.amount} ${label}`);
          this.sounds.pickup();
        } else {
          this.sounds.chop();
        }
      }
    } else if (player.gatherTarget) {
      // Keep partial progress while the player stands by the same resource;
      // clear it only once they walk away, so the autopilot's gathering is
      // not wiped every tick by the live-play release path.
      const d = Math.hypot(player.gatherTarget.x - player.x, player.gatherTarget.y - player.y);
      if (d > PLAYER.gatherRange + 20) {
        player.gatherTarget = null;
        player.gatherProgress = 0;
      }
    }
    if (attackHeld && player.startAttack()) {
      this.sounds.swing();
      const hits = wolves.applyAttack();
      if (hits > 0) {
        this.sounds.hit();
        this.toasts.push(hits > 1 ? `Struck ${hits} wolves` : 'Struck the wolf');
      }
    }
    player.step(dt);
    wolves.step(dt);
    this.toasts.step(dt);
    if (player.hurtTimer > 0 && !this.hurtPlayed) {
      this.hurtPlayed = true;
      this.sounds.hurt();
    }
    if (player.hurtTimer <= 0) this.hurtPlayed = false;
  }

  frame(dt) {
    if (this.screen !== 'play' || this.player.dead) {
      this.renderer.draw(this);
      return;
    }
    this.tick(dt, this.moveVector(), this.gatherHeld || this.keys.has('KeyE'), this.attackHeld || this.keys.has('Space'));
    this.renderer.draw(this);
  }

  start() {
    this.screen = 'play';
    this.sounds.ensure();
  }

  restart() {
    this.reset(Math.floor(Math.random() * 1000000));
    this.screen = 'play';
  }

  keyDown(code) {
    if (code === 'Space') this.attackHeld = true;
    if (code === 'KeyE') this.gatherHeld = true;
    if (this.screen === 'title') {
      if (code === 'Enter' || code === 'Space') this.start();
      return;
    }
    if (this.player.dead) {
      if (code === 'KeyR') this.restart();
      return;
    }
    if (code === 'Digit1') this.player.selected = 'campfire';
    if (code === 'Digit2') this.player.selected = 'torch';
    if (code === 'Digit3') this.player.selected = 'wall';
    if (code === 'KeyF') {
      const built = this.player.build();
      if (built) {
        this.sounds.build();
        this.toasts.push(`Built a ${built.kind === 'wall' ? 'palisade' : built.kind}`);
      } else {
        this.sounds.denied();
        this.toasts.push(this.player.canAfford(this.player.selected) ? 'No room to build here' : 'Not enough resources');
      }
    }
    if (code === 'KeyQ') {
      if (this.player.eat('berry')) {
        this.sounds.eat();
        this.toasts.push('Ate a wild berry (+12 hunger)');
      }
    }
    if (code === 'KeyR') {
      if (this.player.eat('meat')) {
        this.sounds.eat();
        this.toasts.push('Ate roast wolf meat (+30 hunger)');
      }
    }
    if (code === 'KeyC') this.craftPanel.toggle();
    if (code === 'KeyM') this.sounds.muted = !this.sounds.muted;
    this.keys.add(code);
  }

  keyUp(code) {
    if (code === 'Space') this.attackHeld = false;
    if (code === 'KeyE') this.gatherHeld = false;
    this.keys.delete(code);
  }
}

function boot() {
  const canvas = document.getElementById('game');
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  const game = new Game(canvas);
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    stageShot(shot, game);
    game.screen = 'play';
    game.renderer.draw(game);
    window.__shotReady = true;
    document.title = 'shot-ready';
    return;
  }
  window.addEventListener('keydown', (event) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
    game.keyDown(event.code);
  });
  window.addEventListener('keyup', (event) => game.keyUp(event.code));
  canvas.addEventListener('mousedown', () => {
    if (game.screen === 'title') game.start();
  });
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    game.frame(dt);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

boot();
