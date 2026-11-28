// KEYSTONE — the twist. Every block the player places must reach support: a natural
// block under it (the ground), a pillar above that, or a sideways span from one of
// those. Vertical support is free, sideways support costs one step per block, and a
// block that spends more steps than its own span is failing: it sags, cracks, and
// after a short grace falls out of the world as debris. Natural terrain is the mine's
// own settled mass and is never simulated.
import { BLOCKS } from './config.js';

export const UNSUPPORTED = 99;

/**
 * Compute, for each player-placed block, how many sideways steps of support it has
 * spent. Seeded at blocks resting on natural rock, relaxed to a fixpoint: a block
 * above a supported block inherits its distance, and a block beside one adds a step.
 */
export function createStructure(world) {
  const size = world.width * world.height;
  const lat = new Float32Array(size).fill(UNSUPPORTED);
  const span = new Float32Array(size);
  let placedCells = [];

  function recompute() {
    lat.fill(UNSUPPORTED);
    placedCells = [];
    const natural = (x, y) => {
      const id = world.get(x, y);
      return id !== 0 && !world.isPlaced(x, y);
    };
    for (let y = 0; y < world.height; y += 1) {
      for (let x = 0; x < world.width; x += 1) {
        if (!world.isPlaced(x, y)) continue;
        const i = y * world.width + x;
        placedCells.push(i);
        span[i] = BLOCKS[world.get(x, y)]?.span ?? 3;
        if (natural(x, y + 1) || y + 1 >= world.height) lat[i] = 0;
      }
    }
    // Relax until nothing improves. 28 sweeps is far more than a 168-wide world needs.
    for (let sweep = 0; sweep < 28; sweep += 1) {
      let changed = false;
      for (const i of placedCells) {
        const x = i % world.width;
        const y = (i / world.width) | 0;
        let best = lat[i];
        const below = (y + 1) * world.width + x;
        if (y + 1 < world.height && world.isPlaced(x, y + 1) && lat[below] < best) best = lat[below];
        if (x > 0 && world.isPlaced(x - 1, y) && lat[i - 1] + 1 < best) best = lat[i - 1] + 1;
        if (x + 1 < world.width && world.isPlaced(x + 1, y) && lat[i + 1] + 1 < best) best = lat[i + 1] + 1;
        if (best < lat[i]) {
          lat[i] = best;
          changed = true;
        }
      }
      if (!changed) break;
    }
  }

  function latAt(x, y) {
    if (x < 0 || y < 0 || x >= world.width || y >= world.height) return UNSUPPORTED;
    return lat[y * world.width + x];
  }

  function spanOf(x, y) {
    if (x < 0 || y < 0 || x >= world.width || y >= world.height) return 1;
    const s = span[y * world.width + x];
    return s || BLOCKS[world.get(x, y)]?.span || 1;
  }

  function ratioAt(x, y) {
    const l = latAt(x, y);
    if (l >= UNSUPPORTED) return 1.6;
    return l / Math.max(1, spanOf(x, y));
  }

  function isFailing(x, y) {
    return latAt(x, y) > spanOf(x, y);
  }

  function stableCount() {
    let n = 0;
    for (const i of placedCells) if (lat[i] <= span[i]) n += 1;
    return n;
  }

  function failingCount() {
    let n = 0;
    for (const i of placedCells) if (lat[i] > span[i]) n += 1;
    return n;
  }

  function failingCells() {
    const out = [];
    for (const i of placedCells) if (lat[i] > span[i]) out.push([i % world.width, (i / world.width) | 0]);
    return out;
  }

  function supportedNeighbours(x, y) {
    let n = 0;
    if (world.isPlaced(x, y + 1) && !isFailing(x, y + 1)) n += 1;
    if (world.isPlaced(x - 1, y) && !isFailing(x - 1, y)) n += 1;
    if (world.isPlaced(x + 1, y) && !isFailing(x + 1, y)) n += 1;
    return n;
  }

  recompute();
  return { lat, recompute, latAt, spanOf, ratioAt, isFailing, stableCount, failingCount, failingCells, supportedNeighbours, placedCells: () => placedCells };
}
