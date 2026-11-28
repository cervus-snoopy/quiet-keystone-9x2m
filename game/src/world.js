// KEYSTONE — the world. One seeded slice of rock: a mossy surface, loam, gneiss,
// umber depths, worm caves, ferrite and crystal pockets, and at the bottom a vault
// with a floating shrine arch whose keystone notch is the goal. The vault is lined
// with Vaultstone, the one material the support solver treats as bedrock.
import { AIR, CRYSTAL, FERRITE, GNEISS, LOAM, MOSS, SHRINE_DOOR, UMBER, VAULTSTONE, WORLD_H, WORLD_W } from './config.js';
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

  // Three crystal pockets, one crystal each, laid out on a descending diagonal so the
  // search keeps walking the climber deeper and toward the vault. Each pocket is a
  // small hollow with the crystal growing out of its floor: visible up close, and the
  // HUD's NEAREST arrow still points the way when it is not.
  const crystals = [];
  const baseX = rng.int(20, 34);
  const baseY = rng.int(34, 39);
  const spots = [
    { x: baseX, y: baseY },
    { x: baseX + rng.int(28, 34), y: baseY + rng.int(8, 11) },
    { x: baseX + rng.int(58, 66), y: baseY + rng.int(16, 19) },
  ];
  for (const spot of spots) {
    const x = Math.max(4, Math.min(WORLD_W - 5, spot.x | 0));
    const y = Math.max(33, Math.min(58, spot.y | 0));
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dy = -1; dy <= 0; dy += 1) {
        const cx = x + dx;
        const cy = y + dy;
        if (!inside(cx, cy) || cy <= heights[cx] + 3) continue;
        tiles[index(cx, cy)] = AIR;
      }
    }
    tiles[index(x, y)] = CRYSTAL;
    crystals.push([x, y]);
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
  // No buttresses: they used to sit exactly where a climber has to walk, and the arch
  // reads fine without them. What the shrine needs instead is a door.
  //
  // Doors: a three-block opening cut through each pillar. Without them the interior is
  // a sealed box of vaultstone and the notch can never be reached, so the game cannot
  // be won at all. The lintel, the pillars above the door and the arch outline stay.
  for (let y = shrine.platformY - 1; y >= shrine.platformY - SHRINE_DOOR; y -= 1) {
    tiles[index(shrine.left, y)] = AIR;
    tiles[index(shrine.left + 1, y)] = AIR;
    tiles[index(shrine.right, y)] = AIR;
    tiles[index(shrine.right - 1, y)] = AIR;
  }

  // Two natural chimneys break the vault roof, so the cavern can be entered by digging
  // straight down from the umber depths instead of being a sealed box.
  for (const ex of [54, 106]) {
    for (let x = ex; x <= ex + 1; x += 1) {
      for (let y = VAULT.y0 - 8; y <= VAULT.y0 + 1; y += 1) tiles[index(x, y)] = AIR;
    }
  }

  // Two permanent staircases of vaultstone, one each side of the shrine, rising from the
  // vault floor to the platform. They are the only way up: the arch is the goal, so the
  // climb to it must exist in the world and not be something the player has to invent
  // out of blocks with a limited span.
  const STAIR_STEPS = 8;
  for (let k = 0; k < STAIR_STEPS; k += 1) {
    const top = shrine.platformY + 1 + k; // 80 ... 87, one block per step
    const lx = shrine.left - 4 - k; // 75 ... 68
    const rx = shrine.right + 4 + k; // 93 ... 100
    for (let y = top; y <= VAULT.y1 - 1; y += 1) {
      markShrine(lx, y);
      markShrine(rx, y);
    }
  }

  // Ledges: a spiral of shelves up the vault walls every four blocks, so a climber who
  // drops off the platform lands on rock instead of the floor twenty blocks down.
  for (let i = 0; i < 5; i += 1) {
    const y = VAULT.y0 + 4 + i * 4; // 68, 72, 76, 80, 84
    for (let k = 0; k < 3; k += 1) {
      const x = i % 2 === 0 ? VAULT.x0 + 1 + k : VAULT.x1 - 1 - k;
      if (inside(x, y) && tiles[index(x, y)] === AIR) tiles[index(x, y)] = UMBER;
    }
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
