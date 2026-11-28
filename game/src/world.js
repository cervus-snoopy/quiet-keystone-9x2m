// KEYSTONE — the world. One seeded slice of rock: a mossy surface, loam, gneiss,
// umber depths, worm caves, ferrite and crystal pockets, and at the bottom a vault
// with a floating shrine arch whose keystone notch is the goal. The vault is lined
// with Vaultstone, the one material the support solver treats as bedrock.
import { AIR, CRYSTAL, FERRITE, GNEISS, LOAM, MOSS, UMBER, VAULTSTONE, WORLD_H, WORLD_W } from './config.js';
import { createRandom } from './random.js';

export const VAULT = { x0: 40, x1: 128, y0: 64, y1: 88 };
export const SHRINE = { x: 84, platformY: 79, socketX: 84, socketY: 72, left: 79, right: 89 };

export function createWorld(seed) {
  const rng = createRandom((seed ^ 0x9e3779b9) >>> 0);
  const tiles = new Uint8Array(WORLD_W * WORLD_H);
  const placed = new Uint8Array(WORLD_W * WORLD_H);
  const heights = new Uint8Array(WORLD_W);

  const index = (x, y) => y * WORLD_W + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < WORLD_W && y < WORLD_H;

  // A rolling surface: a random walk smoothed twice, never above y=20 or below y=30.
  let h = 26;
  const raw = [];
  for (let x = 0; x < WORLD_W; x += 1) {
    h += rng.int(-1, 1);
    if (h < 21) h = 21;
    if (h > 30) h = 30;
    raw.push(h);
  }
  for (let x = 0; x < WORLD_W; x += 1) {
    const a = raw[Math.max(0, x - 1)];
    const b = raw[x];
    const c = raw[Math.min(WORLD_W - 1, x + 1)];
    heights[x] = Math.round((a + b + b + c) / 4);
  }

  for (let x = 0; x < WORLD_W; x += 1) {
    for (let y = 0; y < WORLD_H; y += 1) {
      const top = heights[x];
      let id = AIR;
      if (y === top) id = MOSS;
      else if (y > top && y <= top + 5) id = LOAM;
      else if (y > top + 5) id = GNEISS;
      if (y > 58) id = UMBER;
      if (y === WORLD_H - 1) id = VAULTSTONE;
      tiles[index(x, y)] = id;
    }
  }

  // Worm caves: a few wandering tunnels, wider in the umber depths.
  for (let n = 0; n < 7; n += 1) {
    let cx = rng.int(8, WORLD_W - 8);
    let cy = rng.int(34, 58);
    let angle = rng.range(0, Math.PI * 2);
    const steps = rng.int(110, 200);
    for (let s = 0; s < steps; s += 1) {
      angle += rng.range(-0.45, 0.45);
      cx += Math.cos(angle) * 0.9;
      cy += Math.sin(angle) * 0.7;
      if (cx < 3 || cx > WORLD_W - 4) angle = Math.PI - angle;
      if (cy < 33) angle = Math.abs(angle);
      if (cy > 62) angle = -Math.abs(angle);
      const r = cy > 50 ? 2 : 1;
      for (let dx = -r; dx <= r; dx += 1) {
        for (let dy = -r; dy <= r; dy += 1) {
          if (dx * dx + dy * dy > r * r + 0.6) continue;
          const x = Math.round(cx + dx);
          const y = Math.round(cy + dy);
          if (!inside(x, y) || y <= heights[x] + 6 || tiles[index(x, y)] === VAULTSTONE) continue;
          tiles[index(x, y)] = AIR;
        }
      }
    }
  }

  // Ferrite veins: small clusters that make the depths worth digging through.
  for (let n = 0; n < 26; n += 1) {
    const cx = rng.int(6, WORLD_W - 6);
    const cy = rng.int(32, 60);
    for (let k = 0; k < rng.int(3, 7); k += 1) {
      const x = cx + rng.int(-2, 2);
      const y = cy + rng.int(-2, 2);
      if (inside(x, y) && tiles[index(x, y)] !== AIR && tiles[index(x, y)] !== VAULTSTONE && y > heights[x] + 3) tiles[index(x, y)] = FERRITE;
    }
  }

  // Three crystal hollows, each a pocket of glowing ore embedded in deep stone.
  const crystals = [];
  const spots = [
    { x: rng.int(22, 44), y: rng.int(37, 45) },
    { x: rng.int(68, 96), y: rng.int(44, 54) },
    { x: rng.int(120, 148), y: rng.int(50, 60) },
  ];
  for (const spot of spots) {
    for (let dx = 0; dx < 3; dx += 1) {
      for (let dy = 0; dy < 2; dy += 1) {
        const x = spot.x + dx;
        const y = spot.y + dy;
        if (!inside(x, y)) continue;
        tiles[index(x, y)] = CRYSTAL;
        crystals.push([x, y]);
      }
    }
  }

  // The vault: a cathedral of a cavern under the whole map, lined with bedrock.
  for (let x = VAULT.x0; x <= VAULT.x1; x += 1) {
    for (let y = VAULT.y0; y <= VAULT.y1; y += 1) {
      const wall = x === VAULT.x0 || x === VAULT.x1 || y === VAULT.y1;
      if (wall) tiles[index(x, y)] = VAULTSTONE;
      else if (y === VAULT.y0) tiles[index(x, y)] = UMBER; // the roof is diggable umber
      else tiles[index(x, y)] = AIR;
    }
  }
  // Rough it up: teeth of umber rock hanging from the vault roof and rising from its floor.
  for (let x = VAULT.x0 + 2; x < VAULT.x1 - 2; x += rng.int(4, 9)) {
    const down = rng.int(1, 4);
    const up = rng.int(1, 3);
    for (let k = 0; k < down; k += 1) tiles[index(x, VAULT.y0 + 1 + k)] = UMBER;
    for (let k = 0; k < up; k += 1) tiles[index(x, VAULT.y1 - 1 - k)] = UMBER;
  }

  // The shrine: a vaultstone arch standing in the dark, its notch empty at the top.
  const shrine = SHRINE;
  const markShrine = (x, y) => {
    if (!inside(x, y)) return;
    tiles[index(x, y)] = VAULTSTONE;
  };
  for (let x = shrine.left - 3; x <= shrine.right + 3; x += 1) markShrine(x, shrine.platformY);
  for (let y = shrine.platformY - 1; y >= shrine.socketY; y -= 1) {
    markShrine(shrine.left, y);
    markShrine(shrine.left + 1, y);
    markShrine(shrine.right, y);
    markShrine(shrine.right - 1, y);
  }
  for (let x = shrine.left; x <= shrine.right; x += 1) {
    if (x === shrine.socketX) continue; // the notch the keystone fills
    markShrine(x, shrine.socketY);
  }
  markShrine(shrine.socketX, shrine.socketY - 1);
  // Buttresses: a wider footing so the arch reads as a built landmark from below.
  for (const bx of [shrine.left - 2, shrine.right + 2]) {
    for (let y = shrine.platformY - 1; y >= shrine.platformY - 3; y -= 1) markShrine(bx, y);
  }

  // Two natural chimneys break the vault roof, so the cavern can be entered by digging
  // straight down from the umber depths instead of being a sealed box.
  for (const ex of [54, 106]) {
    for (let x = ex; x <= ex + 1; x += 1) {
      for (let y = VAULT.y0 - 8; y <= VAULT.y0 + 1; y += 1) tiles[index(x, y)] = AIR;
    }
  }

  // A few steps of vaultstone lead up to the shrine, so the arch reads as a landmark.
  for (let k = 0; k < 4; k += 1) {
    for (let x = shrine.left - 3 - k; x <= shrine.left - 2; x += 1) markShrine(x, shrine.platformY + 1 + k);
  }

  const spawn = { x: Math.round(WORLD_W * 0.36), y: heights[Math.round(WORLD_W * 0.36)] - 2 };

  const world = {
    width: WORLD_W,
    height: WORLD_H,
    seed,
    tiles,
    heights,
    placed,
    spawn,
    shrine,
    crystals,
    vault: VAULT,
    index,
    inside,
    get(x, y) {
      if (y < 0) return AIR;
      if (x < 0 || x >= WORLD_W || y >= WORLD_H) return VAULTSTONE;
      return tiles[index(x, y)];
    },
    set(x, y, id) {
      if (!inside(x, y)) return;
      tiles[index(x, y)] = id;
    },
    solid(x, y) {
      return world.get(x, y) !== AIR;
    },
    surfaceAt(x) {
      return heights[Math.max(0, Math.min(WORLD_W - 1, x | 0))];
    },
    isPlaced(x, y) {
      if (!inside(x, y)) return false;
      return placed[index(x, y)] === 1;
    },
    setPlaced(x, y, on) {
      if (!inside(x, y)) return;
      placed[index(x, y)] = on ? 1 : 0;
    },
  };
  return world;
}
