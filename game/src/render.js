// KEYSTONE — everything the eye gets. All art is drawn here or generated into small
// pixel textures at boot: no images, no fonts, no network. The stress overlay paints
// each placed block by how far its support has been stretched, and stressed blocks
// carry a faint crack tint even when the overlay is off, so the twist reads in any shot.
import { AIR, BEAM, BLOCKS, CRYSTAL, FERRITE, GNEISS, KEYSTONE, LOAM, MAX_HP, MOSS, PALETTE, TILE, UMBER, VAULTSTONE } from './config.js';
import { cellNoise } from './random.js';

const TEX = 16;

function shade(hex, amount) {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (n & 255) + amount));
  return `rgb(${r},${g},${b})`;
}

function makeTexture(id) {
  const def = BLOCKS[id];
  const canvas = document.createElement('canvas');
  canvas.width = TEX;
  canvas.height = TEX;
  const c = canvas.getContext('2d');
  c.fillStyle = def.color;
  c.fillRect(0, 0, TEX, TEX);
  for (let y = 0; y < TEX; y += 1) {
    for (let x = 0; x < TEX; x += 1) {
      const n = cellNoise(x, y, id * 37 + 11);
      if (n < 0.18) c.fillStyle = def.dark;
      else if (n > 0.82) c.fillStyle = def.light;
      else continue;
      c.fillRect(x, y, 1, 1);
    }
  }
  // A soft top lip marks every block that grew in the open air.
  if (id === MOSS || id === LOAM) {
    c.fillStyle = id === MOSS ? '#86b45a' : '#96694a';
    for (let x = 0; x < TEX; x += 1) if (cellNoise(x, 0, 9) > 0.25) c.fillRect(x, 0, 1, 2);
  }
  if (id === MOSS) {
    c.fillStyle = '#5d8f42';
    for (let x = 0; x < TEX; x += 1) if (cellNoise(x, 2, 5) > 0.6) c.fillRect(x, 2, 1, 2);
  }
  if (id === GNEISS || id === UMBER) {
    c.strokeStyle = def.dark;
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(0, 6);
    c.lineTo(5, 5);
    c.lineTo(10, 7);
    c.lineTo(16, 6);
    c.stroke();
  }
  if (id === FERRITE) {
    for (let k = 0; k < 5; k += 1) {
      const x = 2 + ((k * 7 + 3) % 12);
      const y = 3 + ((k * 5 + 1) % 10);
      c.fillStyle = '#e09148';
      c.fillRect(x, y, 2, 2);
      c.fillStyle = '#ffc27a';
      c.fillRect(x, y, 1, 1);
    }
  }
  if (id === CRYSTAL) {
    c.fillStyle = '#131a30';
    c.fillRect(1, 1, 14, 14);
    for (let k = 0; k < 4; k += 1) {
      const x = 3 + k * 3;
      c.fillStyle = k % 2 === 0 ? '#6ef0ff' : '#ff7ad9';
      c.beginPath();
      c.moveTo(x, 13);
      c.lineTo(x + 1, 4 + (k % 2) * 2);
      c.lineTo(x + 3, 13);
      c.closePath();
      c.fill();
      c.fillStyle = '#ffffff';
      c.fillRect(x + 1, 5, 1, 3);
    }
  }
  if (id === VAULTSTONE) {
    c.strokeStyle = '#4a4370';
    c.beginPath();
    c.moveTo(1, 12);
    c.lineTo(6, 9);
    c.lineTo(11, 11);
    c.lineTo(15, 8);
    c.stroke();
    c.fillStyle = '#7a6bb0';
    c.fillRect(9, 3, 1, 1);
    c.fillRect(4, 6, 1, 1);
  }
  if (id === BEAM) {
    c.fillStyle = '#6b4623';
    c.fillRect(0, 5, 16, 1);
    c.fillRect(0, 11, 16, 1);
    c.fillStyle = '#d9b374';
    c.fillRect(2, 2, 1, 1);
    c.fillRect(13, 8, 1, 1);
    c.fillStyle = '#5b3a1d';
    c.fillRect(7, 1, 1, 2);
    c.fillRect(4, 13, 1, 2);
  }
  if (id === KEYSTONE) {
    c.fillStyle = '#2a1c40';
    c.fillRect(3, 3, 10, 10);
    c.fillStyle = '#ffd479';
    c.beginPath();
    c.moveTo(8, 3);
    c.lineTo(12, 8);
    c.lineTo(8, 13);
    c.lineTo(4, 8);
    c.closePath();
    c.fill();
    c.fillStyle = '#fff4c6';
    c.fillRect(7, 6, 2, 3);
    c.fillStyle = '#a06a2e';
    c.fillRect(3, 3, 10, 1);
  }
  return canvas;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function heart(ctx, x, y, filled, time) {
  ctx.save();
  ctx.translate(x, y);
  if (!filled) ctx.globalAlpha = 0.24;
  const pulse = filled ? 1 + Math.sin(time * 3 + x) * 0.03 : 1;
  ctx.scale(pulse, pulse);
  ctx.fillStyle = filled ? '#ff6c7a' : '#c9c2d8';
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-7, -2, -4, -8, 0, -4);
  ctx.bezierCurveTo(4, -8, 7, -2, 0, 5);
  ctx.fill();
  if (filled) {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(-3, -4, 2, 2);
  }
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const textures = {};
  for (let id = 1; id < BLOCKS.length; id += 1) textures[id] = makeTexture(id);
  const lightCanvas = document.createElement('canvas');
  const lightCtx = lightCanvas.getContext('2d');
  let width = 1;
  let height = 1;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    width = Math.max(320, window.innerWidth);
    height = Math.max(200, window.innerHeight);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lightCanvas.width = width;
    lightCanvas.height = height;
    ctx.imageSmoothingEnabled = false;
  }
  window.addEventListener('resize', resize);
  resize();

  const view = () => ({ w: width, h: height });

  function sky(game) {
    const p = game;
    const depth = Math.max(0, p.player.y - p.world.surfaceAt(p.player.x));
    const t = Math.min(1, depth / 10);
    const g = ctx.createLinearGradient(0, 0, 0, height);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, t > 0.5 ? '#171624' : PALETTE.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);

    if (t < 0.85) {
      // Stars and a low amber sun: the surface the climber leaves behind.
      const parallax = p.cam.x * 0.06;
      ctx.globalAlpha = 1 - t;
      for (let i = 0; i < 70; i += 1) {
        const sx = ((i * 197.3 - parallax) % (width + 40) + width + 40) % (width + 40) - 20;
        const sy = (i * 83.7) % Math.max(120, height * 0.6);
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(p.run.time * 0.8 + i));
        ctx.fillStyle = `rgba(232,236,255,${0.25 + tw * 0.5})`;
        ctx.fillRect(sx, sy, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1);
      }
      ctx.globalAlpha = 1;
      const sunX = width * 0.76 - p.cam.x * 0.05;
      const sunY = height * 0.28 - p.cam.y * 0.04;
      const sg = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
      sg.addColorStop(0, 'rgba(255,196,120,0.95)');
      sg.addColorStop(0.18, 'rgba(255,150,110,0.45)');
      sg.addColorStop(1, 'rgba(255,120,100,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
      ctx.fillStyle = '#ffc27f';
      ctx.beginPath();
      ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
      ctx.fill();

      // Two still ridgelines hang in the haze.
      const drawRidge = (base, amp, color, speed) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, height);
        for (let x = 0; x <= width; x += 16) {
          const wx = x + p.cam.x * speed;
          const y = base + Math.sin(wx * 0.004) * amp + Math.sin(wx * 0.011 + 1.7) * amp * 0.4;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fill();
      };
      drawRidge(height * 0.62, 34, PALETTE.hillFar, 0.12);
      drawRidge(height * 0.72, 24, PALETTE.hillNear, 0.26);
      ctx.globalAlpha = 1;
    }
  }

  function worldPixels(game) {
    const cam = game.cam;
    const x0 = Math.max(0, Math.floor(cam.x / TILE) - 1);
    const x1 = Math.min(game.world.width - 1, Math.ceil((cam.x + width) / TILE) + 1);
    const y0 = Math.max(0, Math.floor(cam.y / TILE) - 1);
    const y1 = Math.min(game.world.height - 1, Math.ceil((cam.y + height) / TILE) + 1);
    return { x0, x1, y0, y1 };
  }

  function drawTiles(game) {
    const { world, cam, structure } = game;
    const { x0, x1, y0, y1 } = worldPixels(game);
    const sag = (x, y) => {
      if (!structure || !world.isPlaced(x, y)) return 0;
      const ratio = structure.ratioAt(x, y);
      if (ratio <= 0.72) return 0;
      return Math.min(6, (ratio - 0.72) * 9) + Math.sin(game.run.time * 14 + x * 2.1) * (ratio > 1 ? 1.4 : 0.4);
    };
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const id = world.get(x, y);
        if (id === AIR) continue;
        const px = Math.round(x * TILE - cam.x);
        const py = Math.round(y * TILE - cam.y + sag(x, y));
        ctx.drawImage(textures[id], px, py, TILE, TILE);
        if (structure && world.isPlaced(x, y)) {
          const ratio = structure.ratioAt(x, y);
          // Scaffold beams are struts: they get a bright brace so the block that holds
          // an overhang never looks like the block that is part of it.
          if (id === BEAM) {
            ctx.fillStyle = 'rgba(255,206,120,0.13)';
            ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
            ctx.strokeStyle = 'rgba(255,214,138,0.66)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(px + 2, py + 2);
            ctx.lineTo(px + TILE - 2, py + TILE - 2);
            ctx.moveTo(px + TILE - 2, py + 2);
            ctx.lineTo(px + 2, py + TILE - 2);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(255,236,178,0.9)';
            ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
          }
          // Two-stage collapse telegraph: a hairline at first, then a split that widens
          // and glows red for the last second before the block lets go.
          const key = y * world.width + x;
          const tell = game.telegraph ? game.telegraph.get(key) : null;
          const left = game.collapseTimers ? game.collapseTimers.get(key) : null;
          const stage = tell && left != null ? (left > tell.total * 0.5 ? 1 : 2) : 0;
          if (ratio > 0.55 || stage > 0) {
            const a = Math.min(0.9, Math.max((ratio - 0.5) * 1.1, stage > 0 ? 0.35 + stage * 0.22 : 0));
            const shake = stage === 2 ? Math.sin(game.run.time * 40 + x) * 0.8 : 0;
            ctx.strokeStyle = `rgba(16,10,20,${a})`;
            ctx.lineWidth = stage === 2 ? 2 : 1;
            ctx.beginPath();
            const r = cellNoise(x, y, 3);
            ctx.moveTo(px + 3 + r * 4 + shake, py + 2);
            ctx.lineTo(px + 7 + r * 3 + shake, py + 7);
            ctx.lineTo(px + 4 + r * 5 + shake, py + 13);
            ctx.moveTo(px + 8, py + 5);
            ctx.lineTo(px + 13, py + 8);
            if (stage === 2) {
              // Stage two: the split runs clean across the block.
              ctx.moveTo(px + 1, py + 9 + shake);
              ctx.lineTo(px + TILE - 1, py + 7 + shake);
              ctx.moveTo(px + 9, py + 1);
              ctx.lineTo(px + 11, py + TILE - 1);
            } else {
              ctx.moveTo(px + 6, py + 11);
              ctx.lineTo(px + 11, py + 13);
            }
            ctx.stroke();
            if (stage === 2) {
              ctx.fillStyle = `rgba(255,70,90,${0.12 + Math.sin(game.run.time * 18 + x) * 0.06})`;
              ctx.fillRect(px, py, TILE, TILE);
            } else if (ratio > 1) {
              ctx.fillStyle = `rgba(255,70,90,${0.08 + Math.sin(game.run.time * 16 + x) * 0.04})`;
              ctx.fillRect(px, py, TILE, TILE);
            }
          }
        }
      }
    }
  }

  function drawSocket(game) {
    const { shrine } = game.world;
    if (game.world.get(shrine.socketX, shrine.socketY) === KEYSTONE) return;
    const px = shrine.socketX * TILE - game.cam.x + TILE / 2;
    const py = shrine.socketY * TILE - game.cam.y + TILE / 2;
    if (px < -60 || px > width + 60 || py < -60 || py > height + 60) return;
    const pulse = 0.5 + 0.5 * Math.sin(game.run.time * 2.4);
    const ready = game.run.crystals >= 3;
    ctx.save();
    ctx.globalAlpha = 0.3 + pulse * 0.35;
    ctx.strokeStyle = ready ? '#ffd479' : '#8b7fc4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, 9 + pulse * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = ready ? 'rgba(255,212,121,0.85)' : 'rgba(150,140,210,0.55)';
    ctx.beginPath();
    ctx.moveTo(px, py - 9);
    ctx.lineTo(px + 7, py);
    ctx.lineTo(px, py + 9);
    ctx.lineTo(px - 7, py);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawShrineDetail(game) {
    const { shrine } = game.world;
    const { cam } = game;
    const x0 = shrine.left - 4;
    const y0 = shrine.socketY - 3;
    for (let y = y0; y <= shrine.platformY; y += 1) {
      for (let x = x0; x <= shrine.right + 4; x += 1) {
        if (game.world.get(x, y) !== VAULTSTONE) continue;
        const px = x * TILE - cam.x;
        const py = y * TILE - cam.y;
        if (px < -TILE || px > width || py < -TILE || py > height) continue;
        ctx.fillStyle = 'rgba(255,186,96,0.10)';
        ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
        const n = cellNoise(x, y, 41);
        ctx.fillStyle = `rgba(255,206,126,${0.28 + n * 0.35})`;
        ctx.fillRect(px + 4 + (n > 0.5 ? 6 : 0), py + 6, 2, 4);
        ctx.fillRect(px + 8, py + 10, 2, 2);
      }
    }
    // The arch itself, drawn in light so the goal is visible from the vault floor.
    ctx.save();
    ctx.strokeStyle = 'rgba(255,196,104,0.4)';
    ctx.lineWidth = 2;
    const left = shrine.left * TILE - cam.x + TILE;
    const right = shrine.right * TILE - cam.x;
    const top = shrine.socketY * TILE - cam.y + TILE;
    const bottom = shrine.platformY * TILE - cam.y;
    ctx.beginPath();
    ctx.moveTo(left, bottom);
    ctx.lineTo(left, top);
    ctx.lineTo(right, top);
    ctx.lineTo(right, bottom);
    ctx.stroke();
    ctx.restore();
  }

  // The shrine is the goal, so it has to be the brightest thing in the vault: a column
  // of light rising out of the notch, gold fire on the platform corners, and a halo
  // that turns the arch into a landmark you can see from the far side of the cavern.
  function drawShrineLight(game) {
    const { shrine } = game.world;
    const cam = game.cam;
    const cx = shrine.socketX * TILE - cam.x + TILE / 2;
    const topY = (shrine.socketY - 15) * TILE - cam.y;
    const bottomY = shrine.platformY * TILE - cam.y;
    if (cx < -160 || cx > width + 160 || bottomY < -80 || topY > height + 80) return;
    const t = game.run.time;
    const pulse = 0.72 + 0.28 * Math.sin(t * 1.7);
    ctx.save();

    // Soft gold halo around the whole arch.
    const hy = (shrine.socketY + 3) * TILE - cam.y;
    const halo = ctx.createRadialGradient(cx, hy, 20, cx, hy, 190);
    halo.addColorStop(0, `rgba(255,196,110,${0.20 * pulse})`);
    halo.addColorStop(0.5, 'rgba(255,170,90,0.08)');
    halo.addColorStop(1, 'rgba(255,150,80,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(cx - 200, hy - 200, 400, 400);

    ctx.globalCompositeOperation = 'lighter';
    const col = ctx.createLinearGradient(0, topY, 0, bottomY);
    col.addColorStop(0, 'rgba(255,210,130,0)');
    col.addColorStop(0.5, `rgba(255,204,120,${0.10 * pulse})`);
    col.addColorStop(0.88, `rgba(255,220,150,${0.24 * pulse})`);
    col.addColorStop(1, `rgba(255,240,196,${0.36 * pulse})`);
    const colW = 44 + Math.sin(t * 2.1) * 7;
    ctx.fillStyle = col;
    ctx.fillRect(cx - colW / 2, topY, colW, bottomY - topY);
    const core = ctx.createLinearGradient(0, topY, 0, bottomY);
    core.addColorStop(0, 'rgba(255,248,220,0)');
    core.addColorStop(0.7, 'rgba(255,244,206,0.18)');
    core.addColorStop(1, 'rgba(255,250,228,0.5)');
    ctx.fillStyle = core;
    ctx.fillRect(cx - 13, topY, 26, bottomY - topY);

    // Motes drifting up the beam.
    for (let i = 0; i < 16; i += 1) {
      const k = (t * 0.28 + i / 16) % 1;
      const sy = bottomY - k * (bottomY - topY);
      const sx = cx + Math.sin(t * 1.3 + i * 2.1) * (7 + k * 16);
      ctx.fillStyle = `rgba(255,232,166,${(1 - k) * 0.6})`;
      ctx.fillRect(sx, sy, 2, 2);
    }

    // Braziers on the platform corners, inside the light.
    for (const bx of [shrine.left - 2, shrine.right + 2]) {
      const fx = bx * TILE - cam.x + TILE / 2;
      const fy = (shrine.platformY - 1) * TILE - cam.y + TILE;
      if (fx < -30 || fx > width + 30) continue;
      ctx.fillStyle = '#2a2233';
      ctx.fillRect(fx - 7, fy - 9, 14, 10);
      ctx.fillStyle = '#6a5a48';
      ctx.fillRect(fx - 8, fy - 11, 16, 3);
      const flick = 0.8 + 0.2 * Math.sin(t * 9 + bx);
      const fg = ctx.createRadialGradient(fx, fy - 14, 1, fx, fy - 14, 26 * flick);
      fg.addColorStop(0, 'rgba(255,240,190,0.95)');
      fg.addColorStop(0.35, 'rgba(255,170,80,0.5)');
      fg.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.ellipse(fx, fy - 15, 11 * flick, 15 * flick, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe9b0';
      ctx.beginPath();
      ctx.moveTo(fx - 3, fy - 10);
      ctx.quadraticCurveTo(fx, fy - 26 * flick, fx + 3, fy - 10);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawDebris(game) {
    const { debris, cam } = game;
    for (const d of debris) {
      const px = d.x * TILE - cam.x;
      const py = d.y * TILE - cam.y;
      ctx.save();
      ctx.translate(px + TILE / 2, py + TILE / 2);
      ctx.rotate(Math.sin(d.spin * 2) * 0.18);
      ctx.drawImage(textures[d.type], -TILE / 2, -TILE / 2, TILE, TILE);
      ctx.restore();
    }
  }

  function drawParticles(game) {
    for (const p of game.particles) {
      const a = Math.max(0, Math.min(1, p.life / p.max));
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      const s = p.size ?? 2;
      ctx.fillRect(p.x * TILE - game.cam.x, p.y * TILE - game.cam.y, s, s);
    }
    ctx.globalAlpha = 1;
  }

  function drawPlayer(game) {
    const { player, cam } = game;
    const x = player.x * TILE - cam.x;
    const y = player.y * TILE - cam.y;
    const w = player.w * TILE;
    const h = player.h * TILE;
    const bob = player.onGround ? Math.sin(player.stepPhase * 8) * 1.2 * Math.min(1, Math.abs(player.vx)) : 0;
    ctx.save();
    if (player.invuln > 0 && Math.floor(player.invuln * 16) % 2 === 0) ctx.globalAlpha = 0.55;

    // Lantern glow behind the body.
    const lg = ctx.createRadialGradient(x + w / 2 + player.facing * 7, y + h * 0.55, 2, x + w / 2, y + h * 0.55, 46);
    lg.addColorStop(0, 'rgba(255,198,112,0.34)');
    lg.addColorStop(1, 'rgba(255,198,112,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(x - 50, y - 40, w + 100, h + 80);

    // Legs.
    ctx.strokeStyle = '#2c2333';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.38, y + h - 4);
    ctx.lineTo(x + w * 0.34 + bob, y + h);
    ctx.moveTo(x + w * 0.62, y + h - 4);
    ctx.lineTo(x + w * 0.66 - bob, y + h);
    ctx.stroke();

    // Cloak and pack.
    ctx.fillStyle = '#b8563f';
    roundRect(ctx, x + w * 0.14, y + h * 0.3, w * 0.72, h * 0.56, 3);
    ctx.fill();
    ctx.fillStyle = '#8e3f31';
    ctx.fillRect(x + w * 0.14, y + h * 0.62, w * 0.72, 4);
    ctx.fillStyle = '#3b2f44';
    roundRect(ctx, x + w * 0.06, y + h * 0.42, w * 0.2, h * 0.3, 2);
    ctx.fill();

    // Head and hood.
    ctx.fillStyle = '#e2b48a';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h * 0.2, w * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7d3a2c';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h * 0.18, w * 0.36, Math.PI * 0.9, Math.PI * 2.1);
    ctx.fill();
    ctx.fillStyle = '#20161f';
    ctx.fillRect(x + w / 2 + player.facing * 3 - 1, y + h * 0.19, 2, 2);

    // Lantern in hand.
    ctx.fillStyle = '#ffcf6e';
    ctx.fillRect(x + w / 2 + player.facing * (w * 0.55) - 2, y + h * 0.52, 5, 6);
    ctx.fillStyle = '#6a4a25';
    ctx.fillRect(x + w / 2 + player.facing * (w * 0.55) - 2, y + h * 0.52 - 2, 5, 2);
    ctx.restore();
  }

  function drawLighting(game) {
    const { player, world, cam } = game;
    const depth = Math.max(0, player.y - world.surfaceAt(player.x));
    const dark = Math.min(0.8, 0.22 + depth * 0.05);
    lightCtx.clearRect(0, 0, width, height);
    lightCtx.fillStyle = `rgba(5,4,12,${dark})`;
    lightCtx.fillRect(0, 0, width, height);
    lightCtx.globalCompositeOperation = 'destination-out';

    const punch = (sx, sy, r, strength = 1) => {
      const g = lightCtx.createRadialGradient(sx, sy, r * 0.12, sx, sy, r);
      g.addColorStop(0, `rgba(0,0,0,${strength})`);
      g.addColorStop(0.55, `rgba(0,0,0,${strength * 0.55})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lightCtx.fillStyle = g;
      lightCtx.fillRect(sx - r, sy - r, r * 2, r * 2);
    };

    punch(player.x * TILE - cam.x + 10, player.y * TILE - cam.y + 8, 210, 1);
    const { x0, x1, y0, y1 } = worldPixels(game);
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const id = world.get(x, y);
        if (id !== CRYSTAL && id !== KEYSTONE) continue;
        punch(x * TILE - cam.x + TILE / 2, y * TILE - cam.y + TILE / 2, id === CRYSTAL ? 92 : 130, 0.9);
      }
    }
    const sh = world.shrine;
    punch(sh.socketX * TILE - cam.x + TILE / 2, sh.socketY * TILE - cam.y, 240, 1);
    punch(sh.left * TILE - cam.x, (sh.platformY - 2) * TILE - cam.y, 150, 0.85);
    punch(sh.right * TILE - cam.x, (sh.platformY - 2) * TILE - cam.y, 150, 0.85);
    // The light column itself carries through the dark to the vault roof.
    for (let i = 1; i <= 9; i += 1) {
      punch(
        sh.socketX * TILE - cam.x + TILE / 2,
        (sh.socketY - i * 3) * TILE - cam.y,
        120 - i * 7,
        0.42,
      );
    }
    lightCtx.globalCompositeOperation = 'source-over';
    ctx.drawImage(lightCanvas, 0, 0);
  }

  function drawStressOverlay(game) {
    if (!game.run.overlay || !game.structure) return;
    const { world, cam, structure } = game;
    const { x0, x1, y0, y1 } = worldPixels(game);
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        if (!world.isPlaced(x, y)) continue;
        const ratio = structure.ratioAt(x, y);
        const px = x * TILE - cam.x;
        const py = y * TILE - cam.y;
        let color;
        if (ratio <= 0.55) color = 'rgba(90,240,170,0.24)';
        else if (ratio <= 1) color = `rgba(255,196,90,${0.28 + (ratio - 0.55) * 0.4})`;
        else color = `rgba(255,72,92,${0.4 + 0.18 * Math.sin(game.run.time * 12 + x)})`;
        ctx.fillStyle = color;
        ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
        ctx.strokeStyle = ratio > 1 ? '#ff5f6d' : ratio > 0.55 ? '#ffd479' : '#5cf0aa';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
        // Little support pips: how many of the block's span steps are used.
        const span = structure.spanOf(x, y);
        const used = Math.min(span, Math.round(structure.latAt(x, y)));
        for (let i = 0; i < span; i += 1) {
          ctx.fillStyle = i < used ? (ratio > 1 ? '#ff5f6d' : ratio > 0.55 ? '#ffd479' : '#5cf0aa') : 'rgba(255,255,255,0.18)';
          ctx.fillRect(px + 2 + i * 2, py + TILE - 4, 1.5, 2);
        }
      }
    }
    // A halo on the block the mouse is over, and its support number.
    const h = game.hover;
    if (h && game.world.isPlaced(h.x, h.y)) {
      const px = h.x * TILE - cam.x;
      const py = h.y * TILE - cam.y;
      ctx.strokeStyle = '#f3ece0';
      ctx.strokeRect(px - 0.5, py - 0.5, TILE + 1, TILE + 1);
      const lat = Math.round(game.structure.latAt(h.x, h.y));
      const span = game.structure.spanOf(h.x, h.y);
      ctx.font = '600 11px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#0e101c';
      const label = `span ${lat}/${span}`;
      const tw = ctx.measureText(label).width + 8;
      ctx.fillRect(px, py - 18, tw, 14);
      ctx.fillStyle = lat > span ? '#ff5f6d' : '#ffd479';
      ctx.fillText(label, px + 4, py - 7);
    }
  }

  function drawBlockIcon(id, x, y, size) {
    const tex = textures[id];
    if (!tex) return;
    ctx.drawImage(tex, x, y, size, size);
  }

  function drawHud(game) {
    const { run, player } = game;
    ctx.save();
    // Top-left: identity, hearts, crystals, score. Big, high-contrast, one number per
    // row with a label you can read at a glance while a block is falling.
    const PX = 16;
    const PY = 14;
    const PW = 312;
    const PH = 118;
    ctx.fillStyle = 'rgba(9,10,20,0.9)';
    roundRect(ctx, PX, PY, PW, PH, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,207,110,0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.font = '700 16px ui-monospace, monospace';
    ctx.fillStyle = PALETTE.amber;
    ctx.fillText('KEYSTONE', PX + 14, PY + 24);
    ctx.font = '700 11px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(243,236,224,0.8)';
    ctx.textAlign = 'right';
    ctx.fillText(`DEPTH ${Math.max(0, Math.floor(player.y - game.world.surfaceAt(player.x)))}`, PX + PW - 14, PY + 24);
    ctx.textAlign = 'left';

    // Hearts.
    ctx.font = '700 10px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(243,236,224,0.5)';
    ctx.fillText('HEARTS', PX + 14, PY + 45);
    for (let i = 0; i < MAX_HP; i += 1) heart(ctx, PX + 24 + i * 25, PY + 64, i < player.hp, run.time);

    // Crystals, the objective, in its own column.
    ctx.fillStyle = 'rgba(243,236,224,0.5)';
    ctx.fillText('CRYSTALS', PX + 176, PY + 45);
    for (let i = 0; i < 3; i += 1) {
      ctx.globalAlpha = i < run.crystals ? 1 : 0.2;
      ctx.fillStyle = PALETTE.cyan;
      ctx.beginPath();
      const cx = PX + 182 + i * 18;
      ctx.moveTo(cx, PY + 54);
      ctx.lineTo(cx + 7, PY + 62);
      ctx.lineTo(cx, PY + 70);
      ctx.lineTo(cx - 7, PY + 62);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.font = '800 20px ui-monospace, monospace';
    ctx.fillStyle = run.crystals >= 3 ? PALETTE.amber : PALETTE.ink;
    ctx.textAlign = 'right';
    ctx.fillText(`${run.crystals}/3`, PX + PW - 14, PY + 68);

    // Score.
    ctx.textAlign = 'left';
    ctx.font = '700 10px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(243,236,224,0.5)';
    ctx.fillText('SCORE', PX + 14, PY + 100);
    ctx.font = '800 22px ui-monospace, monospace';
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(String(Math.floor(run.score)), PX + 74, PY + 103);
    if (run.overlay) {
      ctx.font = '700 10px ui-monospace, monospace';
      ctx.fillStyle = 'rgba(255,212,121,0.9)';
      ctx.textAlign = 'right';
      ctx.fillText('STRESS ON [H]', PX + PW - 14, PY + 103);
      ctx.textAlign = 'left';
    }

    // Bottom-center: the block belt.
    const slots = game.belt;
    const bw = 58;
    const total = slots.length * (bw + 8) - 8;
    const bx = width / 2 - total / 2;
    const by = height - 78;
    for (let i = 0; i < slots.length; i += 1) {
      const id = slots[i];
      const count = run.inventory[id] ?? 0;
      const x = bx + i * (bw + 8);
      const selected = i === run.selected;
      ctx.fillStyle = selected ? 'rgba(255,207,110,0.18)' : 'rgba(12,13,24,0.72)';
      roundRect(ctx, x, by, bw, bw, 7);
      ctx.fill();
      ctx.strokeStyle = selected ? PALETTE.amber : 'rgba(255,255,255,0.12)';
      ctx.lineWidth = selected ? 2 : 1;
      ctx.stroke();
      drawBlockIcon(id, x + 13, by + 9, 32);
      ctx.font = '700 11px ui-monospace, monospace';
      ctx.fillStyle = count > 0 ? PALETTE.ink : 'rgba(243,236,224,0.3)';
      ctx.textAlign = 'center';
      ctx.fillText(String(count), x + bw / 2, by + bw - 5);
      ctx.font = '600 9px ui-monospace, monospace';
      ctx.fillStyle = 'rgba(243,236,224,0.45)';
      ctx.fillText(String(i + 1), x + 9, by + 12);
    }
    ctx.textAlign = 'left';
    ctx.font = '600 10px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(243,236,224,0.5)';
    ctx.fillText(`${BLOCKS[slots[run.selected]]?.name ?? ''}  ·  SPAN ${BLOCKS[slots[run.selected]]?.span ?? '-'}`, bx, by - 8);

    // Bottom-left: a crystal sense arrow, so exploration has a direction.
    ctx.font = '600 11px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(243,236,224,0.5)';
    ctx.fillText('NEAREST', 20, height - 40);
    const sh = game.world.shrine;
    const nearShrine = Math.hypot(player.x - sh.socketX, player.y - sh.socketY) < 14;
    if (run.crystals >= 3 && nearShrine) {
      ctx.fillStyle = PALETTE.amber;
      ctx.fillText('PLACE THE KEYSTONE IN THE NOTCH', 20, height - 20);
    } else if (run.crystals >= 3) {
      ctx.fillStyle = PALETTE.amber;
      ctx.fillText('KEYSTONE READY — FIND THE VAULT SHRINE', 20, height - 20);
    } else if (game.nearest) {
      const nx = game.nearest.x - player.x;
      const ny = game.nearest.y - player.y;
      const arrow = Math.abs(ny) > Math.abs(nx) * 1.6 ? (ny < 0 ? '▲' : '▼') : nx < 0 ? '◀' : '▶';
      ctx.font = '700 15px ui-monospace, monospace';
      ctx.fillStyle = PALETTE.cyan;
      ctx.fillText(`${arrow} ${Math.round(game.nearest.dist)}m`, 20, height - 20);
    } else {
      ctx.fillStyle = 'rgba(243,236,224,0.6)';
      ctx.fillText('CRYSTALS FOUND', 20, height - 20);
    }

    // Bottom-right: the stress legend, always telling you what a colour means and how
    // a strut differs from ordinary masonry.
    const lw = 258;
    const lx = width - lw - 18;
    const ly = height - 124;
    ctx.fillStyle = 'rgba(9,10,20,0.86)';
    roundRect(ctx, lx, ly, lw, 76, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.stroke();
    ctx.font = '700 10px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(243,236,224,0.55)';
    ctx.fillText('STRESS LEGEND', lx + 12, ly + 18);
    const rows = [
      ['#5cf0aa', 'held'],
      ['#ffd479', 'near span'],
      ['#ff5f6d', 'failing'],
    ];
    rows.forEach(([color, label], i) => {
      ctx.fillStyle = color;
      ctx.fillRect(lx + 12 + i * 66, ly + 28, 10, 10);
      ctx.fillStyle = 'rgba(243,236,224,0.85)';
      ctx.fillText(label, lx + 26 + i * 66, ly + 37);
    });
    ctx.fillStyle = 'rgba(255,214,138,0.8)';
    ctx.fillRect(lx + 12, ly + 44, 10, 10);
    ctx.fillStyle = 'rgba(243,236,224,0.8)';
    ctx.fillText('gold cross = strut (beam)', lx + 26, ly + 53);
    ctx.fillStyle = 'rgba(243,236,224,0.45)';
    ctx.font = '600 9px ui-monospace, monospace';
    ctx.fillText('H overlay  ·  R restart  ·  ESC pause', lx + 12, ly + 68);
    const failing = game.structure ? game.structure.failingCount() : 0;
    if (failing > 0) {
      ctx.font = '700 12px ui-monospace, monospace';
      ctx.fillStyle = `rgba(255,95,109,${0.7 + 0.3 * Math.sin(run.time * 6)})`;
      ctx.textAlign = 'right';
      ctx.fillText(`${failing} FAILING`, width - 20, 30);
      ctx.textAlign = 'left';
    }

    if (run.messageTimer > 0) {
      ctx.globalAlpha = Math.min(1, run.messageTimer * 2);
      ctx.textAlign = 'center';
      ctx.font = '700 17px ui-monospace, monospace';
      const text = run.message;
      const tw = ctx.measureText(text).width + 36;
      ctx.fillStyle = 'rgba(10,11,20,0.82)';
      roundRect(ctx, width / 2 - tw / 2, 116, tw, 36, 18);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,207,110,0.4)';
      ctx.stroke();
      ctx.fillStyle = PALETTE.amber;
      ctx.fillText(text, width / 2, 139);
      ctx.globalAlpha = 1;
      ctx.textAlign = 'left';
    }
    if (game.screenFlash > 0) {
      ctx.fillStyle = `rgba(255,60,80,${game.screenFlash * 0.35})`;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
  }

  function drawCrosshair(game) {
    if (game.run.mode !== 'play') return;
    const h = game.hover;
    if (!h) return;
    const px = h.x * TILE - game.cam.x;
    const py = h.y * TILE - game.cam.y;
    const inReach = h.dist <= 6.2;
    ctx.save();
    ctx.strokeStyle = inReach ? 'rgba(255,255,255,0.85)' : 'rgba(255,110,110,0.5)';
    ctx.lineWidth = 1.5;
    const s = 5;
    ctx.beginPath();
    ctx.moveTo(px - s, py);
    ctx.lineTo(px + s, py);
    ctx.moveTo(px, py - s);
    ctx.lineTo(px, py + s);
    ctx.stroke();
    ctx.strokeRect(px - 8, py - 8, TILE + 16, TILE + 16);
    if (game.mineProgress > 0 && inReach) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(px, py + TILE + 4, TILE, 4);
      ctx.fillStyle = PALETTE.amber;
      ctx.fillRect(px, py + TILE + 4, TILE * Math.min(1, game.mineProgress), 4);
    }
    ctx.restore();
  }

  function panelButton(text, x, y, w, h, hot) {
    ctx.fillStyle = hot ? 'rgba(255,207,110,0.16)' : 'rgba(12,13,24,0.7)';
    roundRect(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.strokeStyle = hot ? PALETTE.amber : 'rgba(255,255,255,0.14)';
    ctx.stroke();
    ctx.fillStyle = hot ? PALETTE.amber : PALETTE.ink;
    ctx.font = '700 14px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(text, x + w / 2, y + h / 2 + 5);
    ctx.textAlign = 'left';
  }

  function drawTitle(game) {
    ctx.save();
    const g = ctx.createLinearGradient(0, 0, 0, height);
    g.addColorStop(0, '#0d1020');
    g.addColorStop(0.62, '#241f3d');
    g.addColorStop(1, '#3a2540');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);


    const vg = ctx.createRadialGradient(width / 2, height * 0.45, 40, width / 2, height * 0.45, width * 0.7);
    vg.addColorStop(0, 'rgba(8,8,16,0.72)');
    vg.addColorStop(1, 'rgba(8,8,16,0.2)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, width, height);

    ctx.textAlign = 'center';
    ctx.font = '800 86px Georgia, "Times New Roman", serif';
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillText('KEYSTONE', width / 2 + 6, height * 0.29 + 6);
    const tg = ctx.createLinearGradient(0, height * 0.2, 0, height * 0.32);
    tg.addColorStop(0, '#ffe4a8');
    tg.addColorStop(1, '#e9a05c');
    ctx.fillStyle = tg;
    ctx.fillText('KEYSTONE', width / 2, height * 0.29);
    ctx.font = '700 17px Georgia, "Times New Roman", serif';
    ctx.fillStyle = '#ffd479';
    ctx.fillText('Bangun atau runtuh — setiap blok punya beban', width / 2, height * 0.29 + 34);
    ctx.font = '600 13px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(243,236,224,0.66)';
    ctx.fillText('build, or fall — every block carries its own weight', width / 2, height * 0.29 + 56);

    const lines = [
      ['GOAL', 'mine the 3 crystals, climb the shrine steps, set the keystone'],
      ['TWIST', 'placed blocks need support: overhang past the span and they fall'],
      ['MOVE', 'A/D or ←/→ walk  ·  W/SPACE/↑ jump  ·  left-drag mine  ·  right-click place'],
      ['BELT', '1-6 or scroll picks a block  ·  H stress overlay  ·  ESC pause  ·  R restart'],
    ];
    const panelW = 800;
    const panelY = height * 0.5;
    ctx.fillStyle = 'rgba(10,11,20,0.62)';
    roundRect(ctx, width / 2 - panelW / 2, panelY, panelW, 116, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,207,110,0.18)';
    ctx.stroke();
    ctx.font = '600 12.5px ui-monospace, monospace';
    lines.forEach(([tag, text], i) => {
      const y = panelY + 28 + i * 26;
      ctx.textAlign = 'right';
      ctx.fillStyle = PALETTE.amber;
      ctx.fillText(tag, width / 2 - 286, y);
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(243,236,224,0.9)';
      ctx.fillText(text, width / 2 - 266, y);
    });

    const pulse = 0.6 + 0.4 * Math.sin(game.run.time * 2.6);
    ctx.globalAlpha = pulse;
    panelButton('PRESS ENTER OR CLICK TO DESCEND', width / 2 - 210, height * 0.8, 420, 46, true);
    ctx.globalAlpha = 1;
    ctx.font = '600 11px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(243,236,224,0.4)';
    ctx.fillText(`seed ${game.world.seed}  ·  best ${game.best ?? 0}`, width / 2, height - 22);
    ctx.restore();
  }

  function drawWin(game) {
    const { run } = game;
    ctx.fillStyle = 'rgba(6,7,14,0.66)';
    ctx.fillRect(0, 0, width, height);
    const w = 560;
    const h = 400;
    const x = width / 2 - w / 2;
    const y = height / 2 - h / 2;
    ctx.fillStyle = 'rgba(16,15,30,0.94)';
    roundRect(ctx, x, y, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,207,110,0.5)';
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = '800 56px Georgia, serif';
    ctx.shadowColor = 'rgba(255,190,90,0.55)';
    ctx.shadowBlur = 26;
    ctx.fillStyle = PALETTE.amber;
    ctx.fillText('KEYSTONE PLACED', width / 2, y + 70);
    ctx.shadowBlur = 0;
    ctx.font = '600 13px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(243,236,224,0.78)';
    ctx.fillText('the arch holds, and the vault remembers your name', width / 2, y + 96);
    ctx.strokeStyle = 'rgba(255,207,110,0.18)';
    ctx.beginPath();
    ctx.moveTo(x + 60, y + 112);
    ctx.lineTo(x + w - 60, y + 112);
    ctx.stroke();
    const rows = run.breakdown;
    ctx.font = '600 15px ui-monospace, monospace';
    rows.forEach(([label, value], i) => {
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(243,236,224,0.75)';
      ctx.fillText(label, x + 60, y + 140 + i * 27);
      ctx.textAlign = 'right';
      ctx.fillStyle = PALETTE.ink;
      ctx.fillText(String(value), x + w - 60, y + 140 + i * 27);
    });
    ctx.textAlign = 'center';
    ctx.font = '800 34px ui-monospace, monospace';
    ctx.fillStyle = PALETTE.amber;
    ctx.fillText(`SCORE ${Math.floor(run.score)}`, width / 2, y + 316);
    ctx.font = '600 11px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(243,236,224,0.55)';
    ctx.fillText(`seed ${game.world.seed}  ·  ${run.time.toFixed(1)}s  ·  ${run.crystals}/3 crystals`, width / 2, y + 336);
    panelButton('PRESS R TO DESCEND AGAIN', width / 2 - 170, y + 350, 340, 38, true);
    ctx.textAlign = 'left';
  }

  function drawLost(game) {
    ctx.fillStyle = 'rgba(18,4,10,0.7)';
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.font = '800 44px Georgia, serif';
    ctx.fillStyle = '#ff8b8b';
    ctx.fillText('THE ROCK WINS', width / 2, height / 2 - 30);
    ctx.font = '600 14px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(243,236,224,0.75)';
    ctx.fillText(game.run.deathReason || 'crushed by your own overhang', width / 2, height / 2 + 4);
    ctx.fillText(`crystals ${game.run.crystals}/3  ·  score ${Math.floor(game.run.score)}`, width / 2, height / 2 + 30);
    panelButton('PRESS R TO TRY AGAIN', width / 2 - 160, height / 2 + 56, 320, 42, true);
    ctx.textAlign = 'left';
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(6,7,14,0.7)';
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.font = '800 46px Georgia, serif';
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText('PAUSED', width / 2, height / 2 - 10);
    ctx.font = '600 13px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(243,236,224,0.65)';
    ctx.fillText('ESC to return to the rock', width / 2, height / 2 + 24);
    ctx.textAlign = 'left';
  }

  function draw(game) {
    ctx.clearRect(0, 0, width, height);
    sky(game);
    drawTiles(game);
    drawShrineDetail(game);
    drawShrineLight(game);
    drawSocket(game);
    drawDebris(game);
    drawParticles(game);
    if (game.run.mode !== 'lost') drawPlayer(game);
    drawLighting(game);
    drawStressOverlay(game);
    drawCrosshair(game);
    if (game.run.mode !== 'title') drawHud(game);
    if (game.run.mode === 'title') drawTitle(game);
    else if (game.run.mode === 'won') drawWin(game);
    else if (game.run.mode === 'lost') drawLost(game);
    else if (game.run.mode === 'paused') drawPaused();
  }

  return { draw, resize, view, textures };
}
