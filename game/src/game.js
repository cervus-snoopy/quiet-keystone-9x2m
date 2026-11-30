// KEYSTONE — the rules. One loop of a climber in a seeded mine: move, mine, place,
// read the supports, find three crystal pockets, then raise a stable way to the vault
// shrine and fill its notch. Mining a crystal is the only way to earn the keystone;
// the shrine only accepts it once all three are in hand.
import { AIR, BEAM, BLOCKS, CRYSTAL, FALL_DAMAGE_CAP, FALL_DAMAGE_THRESHOLD, GNEISS, KEYSTONE, MAX_HP, REACH, TELL_SECONDS, TILE, VAULTSTONE } from './config.js';
import { createDebris, createPlayer, stepDebris, stepPlayer } from './physics.js';
import { createStructure } from './structure.js';
import { createWorld } from './world.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

const BELT = [BEAM, GNEISS, 2, 4, 5, KEYSTONE];

export function createGame(seed) {
  const audio = null;
  const game = {
    seed,
    view: { w: 1280, h: 720 },
    world: null,
    player: null,
    run: null,
    debris: [],
    particles: [],
    cam: { x: 0, y: 0, shake: 0 },
    hover: null,
    mineProgress: 0,
    mineTarget: null,
    belt: BELT,
    best: 0,
    screenFlash: 0,
    structure: null,
    collapseTimers: new Map(),
    telegraph: new Map(),
    audio: null,
  };

  game.reset = function reset(nextSeed) {
    if (Number.isInteger(nextSeed)) game.seed = nextSeed;
    game.world = createWorld(game.seed);
    game.player = createPlayer(game.world);
    game.debris = [];
    game.particles = [];
    game.mineProgress = 0;
    game.mineTarget = null;
    game.hover = null;
    game.nearest = null;
    game.senseTimer = 0;
    game.vaultSeen = false;
    game.structure = createStructure(game.world);
    game.collapseTimers = new Map();
    game.telegraph = new Map();
    game.lastFailWarning = 0;
    game.screenFlash = 0;
    game.run = {
      mode: MODE_TITLE,
      time: 0,
      score: 0,
      crystals: 0,
      inventory: { [BEAM]: 26, [GNEISS]: 10 },
      selected: 0,
      message: '',
      messageTimer: 0,
      overlay: false,
      maxDepth: 0,
      maxHeight: 0,
      breakdown: [],
      deathReason: '',
      won: false,
    };
    game.cam.x = Math.max(0, game.player.x * TILE - game.view.w / 2);
    game.cam.y = Math.max(0, game.player.y * TILE - game.view.h / 2);
  };

  game.startRun = function startRun() {
    game.run.mode = MODE_PLAY;
    game.run.time = 0;
    game.say('mine 3 keystone crystals', 3.5);
  };

  game.selectSlot = function selectSlot(slots) {
    for (const slot of slots) {
      if (slot === 'next') game.run.selected = (game.run.selected + 1) % BELT.length;
      else if (slot === 'prev') game.run.selected = (game.run.selected + BELT.length - 1) % BELT.length;
      else if (slot >= 0) game.run.selected = Math.min(BELT.length - 1, slot);
    }
  };

  game.senseCrystals = function senseCrystals() {
    const p = game.player;
    let best = null;
    for (let y = 0; y < game.world.height; y += 1) {
      for (let x = 0; x < game.world.width; x += 1) {
        if (game.world.get(x, y) !== CRYSTAL) continue;
        const d = Math.hypot(x - p.x, y - p.y);
        if (!best || d < best.dist) best = { x, y, dist: d };
      }
    }
    game.nearest = best;
    return best;
  };

  game.say = function say(text, seconds = 2.6) {
    game.run.message = text;
    game.run.messageTimer = seconds;
  };

  game.setView = function setView(w, h) {
    game.view.w = w;
    game.view.h = h;
  };

  game.audio = null;
  game.setAudio = function setAudio(a) {
    game.audio = a;
  };

  game.mouseTile = function mouseTile(mx, my) {
    return {
      x: Math.floor((mx + game.cam.x) / TILE),
      y: Math.floor((my + game.cam.y) / TILE),
    };
  };

  game.updateHover = function updateHover(mx, my) {
    const t = game.mouseTile(mx, my);
    if (!game.world.inside(t.x, t.y)) {
      game.hover = null;
      return;
    }
    const cx = game.player.x + game.player.w / 2;
    const cy = game.player.y + game.player.h / 2;
    const dist = Math.hypot(t.x + 0.5 - cx, t.y + 0.5 - cy);
    game.hover = { x: t.x, y: t.y, dist, id: game.world.get(t.x, t.y) };
  };

  game.particleBurst = function particleBurst(x, y, color, count = 8, spread = 2.4) {
    for (let i = 0; i < count; i += 1) {
      game.particles.push({
        x: x + Math.random() * 0.6,
        y: y + Math.random() * 0.6,
        vx: (Math.random() - 0.5) * spread,
        vy: -Math.random() * 2.2,
        life: 0.4 + Math.random() * 0.5,
        max: 0.9,
        color,
        size: Math.random() > 0.6 ? 2 : 1,
      });
    }
  };

  game.damage = function damage(amount, reason) {
    if (game.run.mode !== MODE_PLAY) return;
    game.player.hp -= amount;
    game.screenFlash = 1;
    game.audio?.hurt();
    game.player.invuln = 0.9;
    if (game.player.hp <= 0) {
      game.player.hp = 0;
      game.run.mode = MODE_LOST;
      game.run.deathReason = reason || 'the rock took you back';
      game.audio?.lose();
    }
  };

  game.rebuildStructure = function rebuildStructure() {
    const structure = game.structure;
    if (!structure) return;
    structure.recompute();
    const failing = new Set(structure.failingCells().map(([x, y]) => y * game.world.width + x));
    // A block that just lost its support starts (or keeps) its warning; a block that
    // found support again (you braced it) loses its warning and stops shaking.
    for (const key of [...game.collapseTimers.keys()]) {
      if (!failing.has(key)) {
        game.collapseTimers.delete(key);
        game.telegraph.delete(key);
      }
    }
    for (const key of failing) {
      if (!game.collapseTimers.has(key)) {
        const total = TELL_SECONDS + ((key * 7) % 23) / 40;
        game.collapseTimers.set(key, total);
        game.telegraph.set(key, { total, creak: false, dust: 0 });
        const x = key % game.world.width;
        const y = (key / game.world.width) | 0;
        game.spawnCollapseDust(x, y, 3);
        game.audio?.creak(0);
      }
    }
    if (failing.size > 0) {
      const now = game.run.time;
      if (!game.lastFailWarning || now - game.lastFailWarning > 2.4) {
        game.lastFailWarning = now;
        game.say(`${failing.size} block${failing.size === 1 ? '' : 's'} past the span — brace it or run`, 2.8);
      }
    }
    // Bracing counts: a keystone placed on an unsupported span starts the normal
    // collapse tell, and if the player builds real support under it before it falls
    // the arch closes and the run is won. A keystone that is still failing never wins.
    const shrine = game.world.shrine;
    if (
      game.run &&
      !game.run.won &&
      game.world.get(shrine.socketX, shrine.socketY) === KEYSTONE &&
      game.keystoneSupported(shrine.socketX, shrine.socketY)
    ) {
      game.win();
    }
  };

  // The notch is not a free win: the keystone has to sit on a block that the support
  // solver itself considers safe, be anchored on both sides (the shrine's own bedrock
  // arch counts), and have no failing block in the chain beneath it. Natural rock is
  // bedrock; a placed block qualifies only while its support distance is within span.
  game.keystoneSupported = function keystoneSupported(x, y) {
    const structure = game.structure;
    if (!structure) return false;
    const anchored = (bx, by) => {
      if (game.world.get(bx, by) === AIR) return false;
      return !game.world.isPlaced(bx, by) || !structure.isFailing(bx, by);
    };
    if (!anchored(x, y + 1)) return false;
    if (!anchored(x - 1, y) || !anchored(x + 1, y)) return false;
    return !structure.isFailing(x, y);
  };

  game.collapseBlock = function collapseBlock(x, y) {
    const id = game.world.get(x, y);
    if (id === AIR) return;
    game.world.set(x, y, AIR);
    game.world.setPlaced(x, y, false);
    game.debris.push(createDebris(x, y, id, 0.6));
    game.spawnCollapseDust(x, y, 10);
    game.cam.shake = Math.min(1.2, game.cam.shake + 0.35);
    game.audio?.collapse();
  };

  game.stepCollapses = function stepCollapses(dt) {
    if (!game.collapseTimers.size) return;
    let dropped = 0;
    for (const [key, timer] of [...game.collapseTimers]) {
      const next = timer - dt;
      const tell = game.telegraph.get(key);
      if (next > 0) {
        game.collapseTimers.set(key, next);
        // Telegraph: dust trickles out of the cracks, and at the halfway point the
        // block creaks loudly so the warning is audible as well as visible.
        if (tell) {
          tell.dust -= dt;
          if (tell.dust <= 0) {
            tell.dust = 0.26;
            const x = key % game.world.width;
            const y = (key / game.world.width) | 0;
            game.spawnCollapseDust(x, y, 2);
            if (!tell.creak && next < tell.total * 0.5) {
              tell.creak = true;
              game.audio?.creak(1);
            }
          }
        }
        continue;
      }
      game.telegraph.delete(key);
      game.collapseTimers.delete(key);
      const x = key % game.world.width;
      const y = (key / game.world.width) | 0;
      if (game.world.isPlaced(x, y) && game.structure.isFailing(x, y)) {
        game.collapseBlock(x, y);
        dropped += 1;
      }
      if (dropped >= 10) break;
    }
    if (dropped > 0) game.rebuildStructure();
  };

  game.breakBlock = function breakBlock(x, y) {
    const id = game.world.get(x, y);
    if (id === AIR) return;
    if (id === VAULTSTONE) {
      game.say('vaultstone: too hard to cut', 1.4);
      game.audio?.mine(true);
      return;
    }
    game.world.set(x, y, AIR);
    game.world.setPlaced(x, y, false);
    const def = BLOCKS[id];
    game.particleBurst(x, y, def.light, 10, 3);
    game.audio?.breakBlock();
    if (id === CRYSTAL) {
      game.run.crystals = Math.min(3, game.run.crystals + 1);
      game.audio?.crystal();
      game.particleBurst(x, y, '#6ef0ff', 18, 4);
      if (game.run.crystals >= 3 && !game.run.inventory[KEYSTONE]) {
        game.run.inventory[KEYSTONE] = 1;
        game.run.selected = BELT.indexOf(KEYSTONE);
        game.say('3 crystals: the keystone is yours — reach the shrine', 4.4);
      } else if (game.run.crystals < 3) {
        game.say(`keystone crystal ${game.run.crystals}/3`, 2.2);
      }
    } else if (def.drop) {
      game.run.inventory[def.drop] = (game.run.inventory[def.drop] ?? 0) + 1;
    }
    game.rebuildStructure();
    if (x === game.world.shrine.socketX && y === game.world.shrine.socketY) {
      // Nothing can remove the notch but the player's own keystone below.
    }
  };

  game.placeBlock = function placeBlock(x, y) {
    const id = BELT[game.run.selected];
    if (!id) return;
    if ((game.run.inventory[id] ?? 0) <= 0) {
      game.say(`no ${BLOCKS[id].name.toLowerCase()} left`, 1.3);
      return;
    }
    if (!game.world.inside(x, y) || game.world.get(x, y) !== AIR) return;
    if (Math.hypot(x + 0.5 - (game.player.x + 0.32), y + 0.5 - (game.player.y + 0.89)) > REACH) return;
    if (x + 1 > game.player.x && x < game.player.x + game.player.w && y + 1 > game.player.y && y < game.player.y + game.player.h) {
      return; // never wall yourself in
    }
    game.world.set(x, y, id);
    game.world.setPlaced(x, y, true);
    game.run.inventory[id] -= 1;
    game.audio?.place();
    game.particleBurst(x, y, BLOCKS[id].light, 5, 1.4);
    const shrine = game.world.shrine;
    if (id === KEYSTONE && x === shrine.socketX && y === shrine.socketY) {
      // The notch only accepts a keystone the support check passes. An unsupported
      // attempt is still placed, so it gets the usual crack/creak/dust warning and
      // then falls; it never counts as the win.
      game.rebuildStructure();
      if (game.keystoneSupported(x, y)) {
        game.win();
      } else {
        game.say('the notch will not hold it — the keystone needs support beneath', 3.4);
      }
      return;
    }
    game.rebuildStructure();
    const ratio = game.structure.ratioAt(x, y);
    if (ratio > 1) {
      game.say('that block is past its span — it will sag and fall', 2.6);
    } else if (ratio > 0.62) {
      game.say('near the span limit — one more step and it fails', 2.2);
    }
  };

  game.win = function win() {
    if (game.run.won) return;
    game.run.won = true;
    game.run.mode = MODE_WON;
    game.audio?.win();
    const stable = game.structure ? game.structure.stableCount() : 0;
    const crystalScore = Math.min(3, game.run.crystals) * 150;
    const depthScore = Math.floor(game.run.maxDepth) * 6;
    const heightScore = Math.floor(game.run.maxHeight) * 9;
    const stabilityScore = stable * 5;
    const timeScore = Math.round(Math.max(0, 300 - game.run.time) * 0.8);
    game.run.breakdown = [
      ['crystals 3 x 150', crystalScore],
      ['deepest dig', depthScore],
      ['highest climb', heightScore],
      ['stable blocks', stabilityScore],
      ['time left', timeScore],
    ];
    game.run.score = crystalScore + depthScore + heightScore + stabilityScore + timeScore;
  };

  game.reset(seed);

  game.step = function step(dt, controls) {
    const run = game.run;
    run.time += dt;
    if (run.messageTimer > 0) run.messageTimer = Math.max(0, run.messageTimer - dt);
    if (game.screenFlash > 0) game.screenFlash = Math.max(0, game.screenFlash - dt * 2.2);
    if (game.cam.shake > 0) game.cam.shake = Math.max(0, game.cam.shake - dt * 2.4);

    if (controls.overlay && run.mode !== MODE_TITLE) {
      run.overlay = !run.overlay;
    }
    if (run.mode !== MODE_PLAY) {
      game.updateParticles(dt);
      return;
    }

    const p = game.player;
    const beforeVy = p.vy;
    const impact = stepPlayer(p, game.world, dt, controls.move, controls.jump);
    // Any landing past the threshold costs one heart, and only one: a long drop in the
    // vault hurts, but it can never take the run away in a single fall.
    if (impact > FALL_DAMAGE_THRESHOLD) game.damage(Math.min(FALL_DAMAGE_CAP, MAX_HP), 'a long way down');
    if (controls.jump && beforeVy > 2 && p.onGround) game.audio?.jump();

    if (!game.vaultSeen && p.y > game.world.vault.y0 + 1) {
      game.vaultSeen = true;
      game.say('the vault: build a supported way to the shrine notch', 4.4);
    }

    game.stepCollapses(dt);

    // Sense the nearest crystal now and then, so the HUD can point at one.
    game.senseTimer = (game.senseTimer ?? 0) - dt;
    if (game.senseTimer <= 0) {
      game.senseTimer = 0.35;
      game.senseCrystals();
    }

    // Reach and the block under the cursor.
    if (controls.mouse) game.updateHover(controls.mouse.x, controls.mouse.y);
    const hover = game.hover;
    const inReach = hover && hover.dist <= REACH;

    // Mining: hold to grind, the bar fills by the block's hardness.
    if (controls.mine && inReach && hover.id !== AIR) {
      if (hover.id === VAULTSTONE) {
        if (game.mineProgress === 0) game.say('vaultstone: too hard to cut', 1.2);
        game.mineProgress = 0;
      } else {
        if (!game.mineTarget || game.mineTarget.x !== hover.x || game.mineTarget.y !== hover.y) {
          game.mineProgress = 0;
          game.mineTarget = { x: hover.x, y: hover.y };
        }
        const hardness = BLOCKS[hover.id].hardness;
        game.mineProgress += dt / hardness;
        if (Math.random() < dt * 9) {
          game.particleBurst(hover.x, hover.y, BLOCKS[hover.id].light, 2, 1.6);
        }
        if (Math.random() < dt * 3.2) game.audio?.mine(BLOCKS[hover.id].weight > 3);
        if (game.mineProgress >= 1) {
          game.breakBlock(hover.x, hover.y);
          game.mineProgress = 0;
          game.mineTarget = null;
        }
      }
    } else {
      game.mineProgress = Math.max(0, game.mineProgress - dt * 3);
      if (game.mineProgress === 0) game.mineTarget = null;
      if (controls.minePressed && inReach && hover.id !== AIR) game.audio?.mine(false);
    }

    if (controls.placePressed && inReach) {
      game.placeBlock(hover.x, hover.y);
    }

    if (controls.slots.length) {
      for (const slot of controls.slots) {
        if (slot === 'next') run.selected = (run.selected + 1) % BELT.length;
        else if (slot === 'prev') run.selected = (run.selected + BELT.length - 1) % BELT.length;
        else if (slot >= 0) run.selected = Math.min(BELT.length - 1, slot);
      }
    }

    // Debris falls and either settles back into the world or shatters.
    stepDebris(
      game.debris,
      game.world,
      p,
      dt,
      (d) => {
        game.damage(1, 'crushed by a falling block');
        game.cam.shake = Math.min(1, game.cam.shake + 0.6);
        game.say('crushed!', 1.2);
      },
      (x, y, type) => {
        // A keystone that lost its span breaks free and returns to the belt instead of
        // becoming a dead lump of rock: the run stays winnable after a failed notch.
        if (type === KEYSTONE) {
          game.run.inventory[KEYSTONE] = (game.run.inventory[KEYSTONE] ?? 0) + 1;
          game.particleBurst(x, y, BLOCKS[KEYSTONE].light, 8, 2);
          game.say('the keystone slips free — build real support under the notch', 3.2);
          return;
        }
        if (game.world.get(x, y) !== AIR) {
          game.particleBurst(x, y, BLOCKS[type].light, 8, 2);
          return;
        }
        game.world.set(x, y, type);
        game.world.setPlaced(x, y, true);
        game.particleBurst(x, y, BLOCKS[type].light, 5, 1.4);
        game.rebuildStructure();
      },
      (x, y, type) => {
        if (type === KEYSTONE) {
          game.run.inventory[KEYSTONE] = (game.run.inventory[KEYSTONE] ?? 0) + 1;
          game.say('the keystone slips free — build real support under the notch', 3.2);
          return;
        }
        game.particleBurst(x - 0.3, y - 0.6, BLOCKS[type].light, 8, 2.4);
      },
    );

    game.updateParticles(dt);

    // Depth and height records feed the score.
    const depth = p.y - game.world.surfaceAt(p.x);
    if (depth > run.maxDepth) run.maxDepth = depth;
    const height = game.world.surfaceAt(p.x) - p.y;
    if (height > run.maxHeight) run.maxHeight = height;
    run.score = Math.floor(run.crystals * 150 + run.maxDepth * 6 + run.maxHeight * 9);

    // Camera: follow the climber, clamped to the slice of world there is.
    const targetX = p.x * TILE + (p.w * TILE) / 2 - game.view.w / 2;
    const targetY = p.y * TILE + (p.h * TILE) / 2 - game.view.h / 2;
    const maxX = game.world.width * TILE - game.view.w;
    const maxY = game.world.height * TILE - game.view.h;
    const lerp = Math.min(1, dt * 7);
    game.cam.x += (Math.max(0, Math.min(maxX, targetX)) - game.cam.x) * lerp;
    game.cam.y += (Math.max(0, Math.min(maxY, targetY)) - game.cam.y) * lerp;
    if (game.cam.shake > 0) {
      game.cam.x += (Math.random() - 0.5) * game.cam.shake * 9;
      game.cam.y += (Math.random() - 0.5) * game.cam.shake * 9;
    }
  };

  game.updateParticles = function updateParticles(dt) {
    for (let i = game.particles.length - 1; i >= 0; i -= 1) {
      const q = game.particles[i];
      q.life -= dt;
      if (q.life <= 0) {
        game.particles.splice(i, 1);
        continue;
      }
      q.vy += 12 * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      if (game.world.solid(Math.floor(q.x), Math.floor(q.y))) q.vy *= -0.3;
    }
  };

  game.spawnCollapseDust = function spawnCollapseDust(x, y, count = 14) {
    for (let i = 0; i < count; i += 1) {
      game.particles.push({
        x: x + Math.random() * 1.2 - 0.1,
        y: y + Math.random() * 1.2,
        vx: (Math.random() - 0.5) * 3.4,
        vy: -Math.random() * 2.6,
        life: 0.5 + Math.random() * 0.8,
        max: 1.3,
        color: 'rgba(190,180,200,0.85)',
        size: 2,
      });
    }
  };

  return game;
}
