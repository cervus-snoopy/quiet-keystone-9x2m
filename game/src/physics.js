// KEYSTONE — bodies in the rock. The climber is a box that collides with tiles one
// axis at a time; debris from a collapse is a box that falls until it finds a cell,
// then becomes rock again, crushing anything under it on the way down.
import { MAX_HP } from './config.js';

export const GRAVITY = 58;
export const JUMP = 18.6;
export const RUN = 7.1;
export const MAX_FALL = 32;

export function createPlayer(world) {
  return {
    x: world.spawn.x,
    y: world.spawn.y,
    w: 0.64,
    h: 1.78,
    vx: 0,
    vy: 0,
    onGround: false,
    coyote: 0,
    hp: MAX_HP,
    facing: 1,
    crushTimer: 0,
    invuln: 0,
    stepPhase: 0,
  };
}

function overlapCells(player) {
  return {
    x0: Math.floor(player.x + 0.001),
    x1: Math.floor(player.x + player.w - 0.001),
    y0: Math.floor(player.y + 0.001),
    y1: Math.floor(player.y + player.h - 0.001),
  };
}

/**
 * Lift a body out of solid rock. A block that lands on the climber, or a wall placed
 * where they stand, can leave them embedded; a body inside a tile has no face to mine,
 * so without this a run could be lost to geometry rather than to a decision.
 */
export function unstick(player, world) {
  for (let i = 0; i < 3; i += 1) {
    const cells = overlapCells(player);
    const stuck =
      world.solid(cells.x0, cells.y0) ||
      world.solid(cells.x1, cells.y0) ||
      world.solid(cells.x0, cells.y1) ||
      world.solid(cells.x1, cells.y1);
    if (!stuck) return i > 0;
    player.y -= 1;
  }
  return true;
}

/**
 * Move the player for one step. Returns the speed it hit the ground with (0 when it did
 * not land) so the game can charge fall damage, and whether it is standing on rock.
 */
export function stepPlayer(player, world, dt, move, jump) {
  if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
  if (player.crushTimer > 0) player.crushTimer = Math.max(0, player.crushTimer - dt);

  const accel = player.onGround ? 62 : 34;
  if (move !== 0) {
    player.vx += move * accel * dt;
    player.vx = Math.max(-RUN, Math.min(RUN, player.vx));
    player.facing = move;
  } else {
    const drag = player.onGround ? 14 : 2.2;
    player.vx -= Math.sign(player.vx) * Math.min(Math.abs(player.vx), drag * dt);
  }

  if (jump && (player.onGround || player.coyote > 0)) {
    player.vy = -JUMP;
    player.onGround = false;
    player.coyote = 0;
  } else if (!jump && player.vy < -6) {
    player.vy += GRAVITY * 1.9 * dt; // letting go early cuts the jump short
  }
  player.vy = Math.min(MAX_FALL, player.vy + GRAVITY * dt);
  if (player.vy > 0) player.coyote = 0;

  // Horizontal, then vertical, so a body never wedges itself in a corner.
  player.x += player.vx * dt;
  const cells = overlapCells(player);
  if (player.vx > 0) {
    for (let y = cells.y0; y <= cells.y1; y += 1) {
      if (world.solid(cells.x1, y)) {
        player.x = cells.x1 - player.w - 0.001;
        player.vx = 0;
        break;
      }
    }
  } else if (player.vx < 0) {
    for (let y = cells.y0; y <= cells.y1; y += 1) {
      if (world.solid(cells.x0, y)) {
        player.x = cells.x0 + 1 + 0.001;
        player.vx = 0;
        break;
      }
    }
  }

  let impact = 0;
  player.y += player.vy * dt;
  const cells2 = overlapCells(player);
  if (player.vy > 0) {
    for (let x = cells2.x0; x <= cells2.x1; x += 1) {
      if (world.solid(x, cells2.y1)) {
        impact = player.vy;
        player.y = cells2.y1 - player.h - 0.001;
        player.vy = 0;
        player.onGround = true;
        break;
      }
    }
    if (impact === 0) player.onGround = false;
  } else if (player.vy < 0) {
    for (let x = cells2.x0; x <= cells2.x1; x += 1) {
      if (world.solid(x, cells2.y0)) {
        player.y = cells2.y0 + 1 + 0.001;
        player.vy = 0;
        break;
      }
    }
  }

  // Standing check for a body resting exactly on a surface.
  const feet = Math.floor(player.y + player.h + 0.002);
  const left = Math.floor(player.x + 0.05);
  const right = Math.floor(player.x + player.w - 0.05);
  const standing = world.solid(left, feet) || world.solid(right, feet);
  if (standing && player.vy >= 0) player.onGround = true;
  else if (player.vy > 0.05) player.onGround = false;
  if (player.onGround) {
    player.coyote = 0.1;
    player.stepPhase += Math.abs(player.vx) * dt * 2.2;
  } else {
    player.coyote = Math.max(0, player.coyote - dt);
  }
  if (unstick(player, world)) player.vy = Math.min(0, player.vy);
  return impact;
}

/** A block torn loose by the support solver: falls, settles, or shatters on a full cell. */
export function createDebris(x, y, type, vy = 0) {
  return { x: x + 0.12, y, w: 0.76, h: 0.76, vy, type, life: 0, spin: 0 };
}

/**
 * Advance debris. `onCrush` is called with the crushing box when it overlaps the player.
 * `onLand` is called when it settles (and the game writes the block back into the world).
 */
export function stepDebris(list, world, player, dt, onCrush, onLand, onShatter) {
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const d = list[i];
    d.life += dt;
    d.spin += dt * (d.vy > 0 ? 3 : 1);
    d.vy = Math.min(38, d.vy + 52 * dt);
    d.y += d.vy * dt;

    if (player && player.invuln <= 0 && d.life > 0.02) {
      const px = player.x;
      const py = player.y;
      if (d.x < px + player.w && d.x + d.w > px && d.y < py + player.h && d.y + d.h > py) {
        onCrush(d);
        player.invuln = 0.7;
      }
    }

    const cellX = Math.floor(d.x + d.w / 2);
    const cellY = Math.floor(d.y + d.h);
    if (world.solid(cellX, cellY) || d.y + d.h > world.height) {
      const targetY = cellY - 1;
      if (world.get(cellX, targetY) === 0 && d.y > 0) {
        onLand(cellX, targetY, d.type);
      } else {
        onShatter(d.x + d.w / 2, d.y + d.h, d.type);
      }
      list.splice(i, 1);
    }
  }
}
