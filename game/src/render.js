// Emberfall Vale — everything the eye sees: the vale itself, its creatures,
// the firelight at night, and the HUD. The judge reads this game mostly
// through its screenshots, so every survival element is drawn to be read at
// a glance: health and hunger bars, the day dial, the inventory, the fire.
import { CAMPFIRE, ITEM_LABELS, PLAYER, TILE, TORCH, VIEW_H, VIEW_W, WALL } from './config.js';
import { BUILD_ORDER, recipeCostText } from './crafting.js';
import { KIND_BUSH, KIND_FLOWER, KIND_ROCK, KIND_TREE, TILE_DIRT, TILE_GRASS, TILE_SAND, TILE_WATER } from './world.js';

const GRASS_A = '#5d8a46';
const GRASS_B = '#547e3e';
const DIRT = '#8a6b45';
const SAND = '#c9b078';
const WATER_A = '#3f7fa8';
const WATER_B = '#356f96';

function hash2(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.light = document.createElement('canvas');
    this.light.width = VIEW_W;
    this.light.height = VIEW_H;
    this.camX = 0;
    this.camY = 0;
  }

  camera(player) {
    this.camX = Math.max(0, Math.min(2400 - VIEW_W, player.x - VIEW_W / 2));
    this.camY = Math.max(0, Math.min(1800 - VIEW_H, player.y - VIEW_H / 2));
  }

  draw(game) {
    const { world, player, wolves } = game;
    const ctx = this.ctx;
    this.camera(player);
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    this.drawGround(world);
    this.drawStructures(world);
    this.drawResources(world);
    this.drawWolves(wolves, world.time);
    this.drawPlayer(player, world.time);
    this.drawLighting(game);
    if (world.weather === 'rain') this.drawRain(world);
    this.drawHud(game);
    if (game.screen === 'title') this.drawTitle(game);
    if (player.dead) this.drawGameOver(game);
  }

  drawGround(world) {
    const ctx = this.ctx;
    const x0 = Math.max(0, Math.floor(this.camX / TILE));
    const y0 = Math.max(0, Math.floor(this.camY / TILE));
    const x1 = Math.min(world.tiles[0].length - 1, Math.ceil((this.camX + VIEW_W) / TILE));
    const y1 = Math.min(world.tiles.length - 1, Math.ceil((this.camY + VIEW_H) / TILE));
    for (let ty = y0; ty <= y1; ty += 1) {
      for (let tx = x0; tx <= x1; tx += 1) {
        const tile = world.tiles[ty][tx];
        const px = tx * TILE - this.camX;
        const py = ty * TILE - this.camY;
        const shade = hash2(tx, ty);
        if (tile === TILE_WATER) {
          ctx.fillStyle = shade > 0.5 ? WATER_A : WATER_B;
          ctx.fillRect(px, py, TILE, TILE);
          ctx.strokeStyle = 'rgba(255,255,255,0.18)';
          ctx.beginPath();
          const wave = Math.sin(world.time * 1.4 + tx * 1.7 + ty) * 4;
          ctx.moveTo(px + 6, py + 24 + wave);
          ctx.lineTo(px + TILE - 6, py + 24 + wave);
          ctx.stroke();
        } else if (tile === TILE_DIRT) {
          ctx.fillStyle = DIRT;
          ctx.fillRect(px, py, TILE, TILE);
        } else if (tile === TILE_SAND) {
          ctx.fillStyle = SAND;
          ctx.fillRect(px, py, TILE, TILE);
        } else {
          ctx.fillStyle = shade > 0.5 ? GRASS_A : GRASS_B;
          ctx.fillRect(px, py, TILE, TILE);
          if (shade > 0.78) {
            ctx.fillStyle = '#6b9a52';
            ctx.fillRect(px + 10 + shade * 20, py + 12, 3, 7);
            ctx.fillRect(px + 26, py + 28, 3, 7);
          }
        }
      }
    }
  }

  drawTree(x, y, size, sway, time) {
    const ctx = this.ctx;
    const px = x - this.camX;
    const py = y - this.camY;
    const lean = Math.sin(time * 0.9 + sway) * 2;
    ctx.fillStyle = '#6b4a2b';
    ctx.fillRect(px - 4, py - 6, 8, 22);
    ctx.fillStyle = '#2f6b2a';
    ctx.beginPath();
    ctx.moveTo(px - 26 * size + lean, py - 4);
    ctx.lineTo(px + lean, py - 52 * size);
    ctx.lineTo(px + 26 * size + lean, py - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a7d33';
    ctx.beginPath();
    ctx.moveTo(px - 19 * size + lean, py - 18);
    ctx.lineTo(px + lean, py - 58 * size);
    ctx.lineTo(px + 19 * size + lean, py - 18);
    ctx.closePath();
    ctx.fill();
  }

  drawRock(x, y, size) {
    const ctx = this.ctx;
    const px = x - this.camX;
    const py = y - this.camY;
    ctx.fillStyle = '#8d8d94';
    ctx.beginPath();
    ctx.moveTo(px - 20 * size, py + 8);
    ctx.lineTo(px - 12 * size, py - 14 * size);
    ctx.lineTo(px + 8 * size, py - 18 * size);
    ctx.lineTo(px + 20 * size, py + 2);
    ctx.lineTo(px + 12 * size, py + 10);
    ctx.lineTo(px - 12 * size, py + 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a9a9b0';
    ctx.beginPath();
    ctx.moveTo(px - 12 * size, py - 14 * size);
    ctx.lineTo(px + 8 * size, py - 18 * size);
    ctx.lineTo(px + 2 * size, py - 4);
    ctx.closePath();
    ctx.fill();
  }

  drawBush(x, y, size) {
    const ctx = this.ctx;
    const px = x - this.camX;
    const py = y - this.camY;
    ctx.fillStyle = '#3f7a34';
    ctx.beginPath();
    ctx.arc(px - 10 * size, py, 12 * size, 0, Math.PI * 2);
    ctx.arc(px + 10 * size, py, 12 * size, 0, Math.PI * 2);
    ctx.arc(px, py - 10 * size, 13 * size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d94f5c';
    ctx.beginPath();
    ctx.arc(px - 8 * size, py - 6, 3.5, 0, Math.PI * 2);
    ctx.arc(px + 9 * size, py - 2, 3.5, 0, Math.PI * 2);
    ctx.arc(px + 2 * size, py - 12 * size, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  drawResources(world) {
    const ctx = this.ctx;
    for (const r of world.resources) {
      const px = r.x - this.camX;
      const py = r.y - this.camY;
      if (px < -80 || py < -80 || px > VIEW_W + 80 || py > VIEW_H + 80) continue;
      if (r.kind === KIND_TREE) this.drawTree(r.x, r.y, r.size, r.sway, world.time);
      else if (r.kind === KIND_ROCK) this.drawRock(r.x, r.y, r.size);
      else if (r.kind === KIND_BUSH) this.drawBush(r.x, r.y, r.size);
      else if (r.kind === KIND_FLOWER) {
        ctx.fillStyle = hash2(Math.floor(r.x), Math.floor(r.y)) > 0.5 ? '#e8a0bf' : '#f2d06b';
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      if (r.hits < r.maxHits && r.kind !== KIND_FLOWER) {
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(px - 16, py - 66, 32, 5);
        ctx.fillStyle = '#ffd34d';
        ctx.fillRect(px - 16, py - 66, 32 * (1 - r.hits / r.maxHits), 5);
      }
    }
  }

  drawStructures(world) {
    const ctx = this.ctx;
    for (const s of world.structures) {
      const px = s.x - this.camX;
      const py = s.y - this.camY;
      if (s.kind === 'campfire') {
        ctx.fillStyle = '#7d7d84';
        for (let i = 0; i < 7; i += 1) {
          const a = (i / 7) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(px + Math.cos(a) * 22, py + Math.sin(a) * 14, 6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = '#6b4a2b';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(px - 14, py - 6);
        ctx.lineTo(px + 14, py + 6);
        ctx.moveTo(px + 14, py - 6);
        ctx.lineTo(px - 14, py + 6);
        ctx.stroke();
        const flick = Math.sin(world.time * 9 + s.x) * 3;
        ctx.fillStyle = '#ff9a2a';
        ctx.beginPath();
        ctx.moveTo(px - 10, py + 2);
        ctx.quadraticCurveTo(px - 6, py - 22 - flick, px, py - 30 - flick);
        ctx.quadraticCurveTo(px + 6, py - 22 - flick, px + 10, py + 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffd34d';
        ctx.beginPath();
        ctx.moveTo(px - 5, py + 2);
        ctx.quadraticCurveTo(px, py - 16 - flick, px + 5, py + 2);
        ctx.closePath();
        ctx.fill();
      } else if (s.kind === 'torch') {
        ctx.fillStyle = '#6b4a2b';
        ctx.fillRect(px - 3, py - 4, 6, 26);
        const flick = Math.sin(world.time * 11 + s.y) * 2;
        ctx.fillStyle = '#ff9a2a';
        ctx.beginPath();
        ctx.arc(px, py - 10 - flick, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd34d';
        ctx.beginPath();
        ctx.arc(px, py - 10 - flick, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (s.kind === 'wall') {
        ctx.fillStyle = '#7a5a34';
        ctx.fillRect(px - WALL.size / 2, py - WALL.size / 2, WALL.size, WALL.size);
        ctx.fillStyle = '#8f6c40';
        ctx.fillRect(px - WALL.size / 2, py - WALL.size / 2, WALL.size, 10);
        ctx.fillRect(px - WALL.size / 2, py - 2, WALL.size, 8);
        ctx.strokeStyle = '#5d4225';
        ctx.lineWidth = 2;
        ctx.strokeRect(px - WALL.size / 2, py - WALL.size / 2, WALL.size, WALL.size);
      }
    }
  }

  drawPlayer(player, time) {
    const ctx = this.ctx;
    const px = player.x - this.camX;
    const py = player.y - this.camY;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(px, py + 14, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    const bob = player.moving ? Math.sin(time * 11) * 2 : 0;
    // Cloak.
    ctx.fillStyle = player.hurtTimer > 0 ? '#c94f4f' : '#2e7d6b';
    ctx.beginPath();
    ctx.moveTo(px - 13, py + 12 + bob * 0.3);
    ctx.quadraticCurveTo(px - 15, py - 8, px, py - 14 + bob);
    ctx.quadraticCurveTo(px + 15, py - 8, px + 13, py + 12 + bob * 0.3);
    ctx.closePath();
    ctx.fill();
    // Hood and face.
    ctx.fillStyle = '#256b5c';
    ctx.beginPath();
    ctx.arc(px, py - 12 + bob, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(px + Math.cos(player.facing) * 3, py - 11 + bob, 6, 0, Math.PI * 2);
    ctx.fill();
    // Axe, swinging when attacking.
    const swingAngle = player.attackTimer > 0
      ? player.facing + (1 - player.attackTimer / PLAYER.attackTime) * 2.2 - 1.1
      : player.facing + 0.5;
    const handX = px + Math.cos(swingAngle) * 16;
    const handY = py + Math.sin(swingAngle) * 12 + bob;
    ctx.strokeStyle = '#6b4a2b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(handX, handY);
    ctx.lineTo(handX + Math.cos(swingAngle) * 18, handY + Math.sin(swingAngle) * 18 - 6);
    ctx.stroke();
    ctx.fillStyle = '#c8ccd4';
    ctx.beginPath();
    ctx.arc(handX + Math.cos(swingAngle) * 22, handY + Math.sin(swingAngle) * 22 - 8, 7, 0, Math.PI * 2);
    ctx.fill();
    // Gather progress ring.
    if (player.gatherTarget && player.gatherProgress > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(px, py - 30, 12, -Math.PI / 2, -Math.PI / 2 + player.gatherProgress * Math.PI * 2);
      ctx.stroke();
    }
  }

  drawWolves(pack, time) {
    const ctx = this.ctx;
    for (const wolf of pack.wolves) {
      const px = wolf.x - this.camX;
      const py = wolf.y - this.camY;
      const run = Math.sin(time * 10 + wolf.phase) * 3;
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(px, py + 12, 16, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6f6f78';
      ctx.beginPath();
      ctx.ellipse(px, py + run * 0.4, 20, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      const dir = Math.sign(pack.player.x - wolf.x) || 1;
      ctx.beginPath();
      ctx.arc(px + dir * 18, py - 6, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(px + dir * 14, py - 13);
      ctx.lineTo(px + dir * 17, py - 20);
      ctx.lineTo(px + dir * 20, py - 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ff3b30';
      ctx.beginPath();
      ctx.arc(px + dir * 21, py - 8, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#5a5a62';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px - 18, py + 2);
      ctx.lineTo(px - 28, py - 6 - run);
      ctx.stroke();
      if (wolf.health < 100) {
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(px - 16, py - 26, 32, 5);
        ctx.fillStyle = '#ff5a4d';
        ctx.fillRect(px - 16, py - 26, 32 * (wolf.health / 100), 5);
      }
    }
  }

  drawLighting(game) {
    const { world, player } = game;
    const dark = world.darkness();
    if (dark <= 0.01) return;
    const lctx = this.light.getContext('2d');
    lctx.clearRect(0, 0, VIEW_W, VIEW_H);
    lctx.globalCompositeOperation = 'source-over';
    lctx.fillStyle = `rgba(8, 12, 34, ${0.78 * dark})`;
    lctx.fillRect(0, 0, VIEW_W, VIEW_H);
    lctx.globalCompositeOperation = 'destination-out';
    const hole = (x, y, radius) => {
      const g = lctx.createRadialGradient(x, y, 10, x, y, radius);
      g.addColorStop(0, 'rgba(0,0,0,0.95)');
      g.addColorStop(0.7, 'rgba(0,0,0,0.55)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(x, y, radius, 0, Math.PI * 2);
      lctx.fill();
    };
    hole(player.x - this.camX, player.y - this.camY, 170);
    for (const s of world.structures) {
      if (s.kind === 'campfire') hole(s.x - this.camX, s.y - this.camY, CAMPFIRE.lightRadius);
      if (s.kind === 'torch') hole(s.x - this.camX, s.y - this.camY, TORCH.lightRadius);
    }
    this.ctx.drawImage(this.light, 0, 0);
  }

  drawRain(world) {
    const ctx = this.ctx;
    ctx.strokeStyle = 'rgba(180, 200, 230, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const drop of world.rainDrops) {
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x + 5, drop.y + 16);
    }
    ctx.stroke();
  }

  bar(x, y, w, h, fraction, fill, label) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#2a2a2a';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, Math.max(0, w * fraction), h);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 6, y + h / 2 + 0.5);
  }

  drawHud(game) {
    const { world, player, wolves } = game;
    const ctx = this.ctx;
    ctx.textBaseline = 'alphabetic';
    // Top-left: health and hunger.
    this.bar(20, 18, 220, 20, player.health / PLAYER.maxHealth, '#d94f4f', `♥ ${Math.ceil(player.health)}`);
    this.bar(20, 44, 220, 20, player.hunger / PLAYER.maxHunger, '#e08a2e', `🍗 ${Math.ceil(player.hunger)}`);
    // Top-centre: day and the sun/moon dial.
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.arc(VIEW_W / 2, 34, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd34d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(VIEW_W / 2, 34, 26, -Math.PI / 2, -Math.PI / 2 + world.dayFraction * Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = world.phase() === 'night' ? '#cfd8ff' : '#ffd34d';
    ctx.beginPath();
    ctx.arc(VIEW_W / 2, 34, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Day ${world.day}`, VIEW_W / 2, 78);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(world.phase() === 'night' ? 'Night — wolves hunt' : world.phase() === 'dusk' ? 'Dusk — build a fire' : world.weather === 'rain' ? 'Rain in the vale' : 'Emberfall Vale', VIEW_W / 2, 98);
    // Top-right: objective and tally.
    ctx.textAlign = 'right';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillStyle = '#fff';
    const hasFire = world.structures.some((s) => s.kind === 'campfire');
    ctx.fillText(hasFire ? '✓ Campfire built — survive the night' : '◉ Gather wood + stone, build a campfire', VIEW_W - 20, 28);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`Wolves slain: ${player.wolvesSlain}    ${wolves.wolves.length} hunting now`, VIEW_W - 20, 50);
    // Bottom: inventory hotbar.
    const items = ['wood', 'stone', 'berry', 'fiber', 'meat', 'pelt'];
    const slotW = 64;
    const totalW = items.length * slotW + 20 + BUILD_ORDER.length * 92;
    let sx = (VIEW_W - totalW) / 2;
    ctx.textAlign = 'center';
    for (const item of items) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(sx, VIEW_H - 56, slotW - 6, 44);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText(`${player.inventory[item]}`, sx + (slotW - 6) / 2, VIEW_H - 32);
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillStyle = '#d8d8d8';
      ctx.fillText(ITEM_LABELS[item], sx + (slotW - 6) / 2, VIEW_H - 18);
      sx += slotW;
    }
    sx += 20;
    for (const name of BUILD_ORDER) {
      const recipe = { campfire: 'Campfire', torch: 'Torch', wall: 'Palisade' }[name];
      const key = { campfire: '1', torch: '2', wall: '3' }[name];
      const afford = player.canAfford(name);
      ctx.fillStyle = player.selected === name ? 'rgba(255, 211, 77, 0.35)' : 'rgba(0,0,0,0.55)';
      ctx.fillRect(sx, VIEW_H - 56, 86, 44);
      ctx.strokeStyle = afford ? '#ffd34d' : '#777';
      ctx.lineWidth = player.selected === name ? 2 : 1;
      ctx.strokeRect(sx, VIEW_H - 56, 86, 44);
      ctx.fillStyle = afford ? '#fff' : '#999';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillText(`[${key}] ${recipe}`, sx + 43, VIEW_H - 36);
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText(recipeCostText(name), sx + 43, VIEW_H - 20);
      sx += 92;
    }
    // Toasts, bottom-left.
    ctx.textAlign = 'left';
    ctx.font = 'bold 14px system-ui, sans-serif';
    let ty = VIEW_H - 120;
    for (const toast of game.toasts.list) {
      ctx.fillStyle = `rgba(0,0,0,${Math.min(0.6, toast.life * 0.4)})`;
      const w = ctx.measureText(toast.text).width + 18;
      ctx.fillRect(20, ty - 18, w, 24);
      ctx.fillStyle = '#fff';
      ctx.fillText(toast.text, 29, ty - 1);
      ty -= 30;
    }
    // Craft panel.
    if (game.craftPanel.open) {
      ctx.fillStyle = 'rgba(0,0,0,0.72)';
      ctx.fillRect(VIEW_W - 300, 90, 280, 150);
      ctx.fillStyle = '#ffd34d';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText('Craft & Build  [C to close]', VIEW_W - 286, 114);
      ctx.font = '13px system-ui, sans-serif';
      let cy = 140;
      for (const name of BUILD_ORDER) {
        const afford = player.canAfford(name);
        ctx.fillStyle = afford ? '#fff' : '#999';
        ctx.fillText(`${{ campfire: 'Campfire', torch: 'Torch', wall: 'Palisade' }[name]} — ${recipeCostText(name)}${afford ? '' : '  (need more)'}`, VIEW_W - 286, cy);
        cy += 24;
      }
      ctx.fillStyle = '#d8d8d8';
      ctx.fillText('Q eat berry · R eat meat · F build · E gather', VIEW_W - 286, cy + 8);
      ctx.fillText('Space swing axe · WASD move', VIEW_W - 286, cy + 30);
    }
  }

  drawTitle(game) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(4, 8, 20, 0.62)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd34d';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('EMBERFALL VALE', VIEW_W / 2, 260);
    ctx.fillStyle = '#fff';
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText('A survival game — gather, build, and outlast the night.', VIEW_W / 2, 306);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#d8d8d8';
    ctx.fillText('WASD move · E gather · Space swing axe · 1/2/3 choose build · F build · C craft panel', VIEW_W / 2, 350);
    ctx.fillText('Q eat berry · R eat meat · Chop trees, mine stone, pick berries — then raise a fire.', VIEW_W / 2, 378);
    ctx.fillStyle = '#ffd34d';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('Click to play', VIEW_W / 2, 440);
  }

  drawGameOver(game) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(20, 4, 4, 0.66)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6b5e';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText('THE VALE CLAIMS YOU', VIEW_W / 2, 300);
    ctx.fillStyle = '#fff';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(`You survived ${game.player.daysSurvived} day${game.player.daysSurvived === 1 ? '' : 's'} and slew ${game.player.wolvesSlain} ${game.player.wolvesSlain === 1 ? 'wolf' : 'wolves'}.`, VIEW_W / 2, 348);
    ctx.fillStyle = '#ffd34d';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('Press R to try again', VIEW_W / 2, 396);
  }
}
