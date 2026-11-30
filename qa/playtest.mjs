// KEYSTONE — automated playtest. Drives the real game (createGame + game.step at the
// real 1/60 s step) with nothing but the controls a player has: walk, jump, mine the
// block under the cursor, pick a belt slot, place. The bot never writes to the world,
// never teleports, and never raises hp. If the win path is broken it will not win.
//
//   node qa/playtest.mjs 23 7 1984
//
// Prints one line per seed: time, hp left, score, and WIN/LOSS.
import { AIR, BEAM, CRYSTAL, GNEISS, KEYSTONE, REACH, STEP, TILE } from '../game/src/config.js';
import { createGame, MODE_LOST, MODE_PLAY, MODE_WON } from '../game/src/game.js';

const BELT_KEYSTONE = 5;

function controls() {
  return {
    move: 0,
    jump: false,
    mine: false,
    place: false,
    minePressed: false,
    placePressed: false,
    slots: [],
    overlay: false,
    mouse: null,
  };
}

function crystalTiles(world) {
  const out = [];
  for (let y = 0; y < world.height; y += 1) {
    for (let x = 0; x < world.width; x += 1) if (world.get(x, y) === CRYSTAL) out.push({ x, y });
  }
  return out.sort((a, b) => a.x - b.x);
}

function cleanShaft(world, col, targetY) {
  if (col < 4 || col > world.width - 5) return false;
  const top = world.surfaceAt(col);
  for (let y = top + 1; y <= targetY + 1; y += 1) {
    const id = world.get(col, y);
    if (id === AIR) return false; // a hole would turn digging into an uncontrolled fall
  }
  return true;
}

function cleanRun(world, x0, x1, y) {
  const a = Math.min(x0, x1);
  const b = Math.max(x0, x1);
  for (let x = a; x <= b; x += 1) {
    if (world.get(x, y + 1) === AIR) return false; // the tunnel needs a floor
    if (world.get(x, y) === 0 && world.surfaceAt(x) + 2 > y) return false;
  }
  return true;
}

function pickShaft(world, targetX, targetY) {
  for (let off = 4; off <= 10; off += 1) {
    for (const side of [-1, 1]) {
      const col = targetX + side * off;
      if (!cleanShaft(world, col, targetY)) continue;
      if (!cleanRun(world, col, targetX, targetY)) continue;
      return col;
    }
  }
  for (let off = 4; off <= 12; off += 1) {
    const col = targetX - off;
    if (cleanShaft(world, col, targetY) && cleanRun(world, col, targetX, targetY)) return col;
  }
  return targetX - 4;
}

function run(seed, verbose = false) {
  const game = createGame(seed);
  game.startRun();
  const ctrl = controls();
  const world = game.world;
  const crystals = crystalTiles(world);
  const order = crystals.slice();
  let index = 0;
  let phase = 'crystals';
  let shaft = order.length ? pickShaft(world, order[0].x, order[0].y) : 0;
  let placeTries = 0;
  let stuck = 0;
  let lastKey = '';
  const MAX_TICKS = 60 * 300; // the 300 s budget, in real steps

  const centerX = () => game.player.x + game.player.w / 2;
  const feetRow = () => Math.floor(game.player.y + game.player.h - 0.001);
  const groundRow = () => Math.floor(game.player.y + game.player.h + 0.06);

  function aim(tx, ty) {
    ctrl.mouse = {
      x: (tx + 0.5) * TILE - game.cam.x,
      y: (ty + 0.5) * TILE - game.cam.y,
      inside: true,
    };
  }

  function reach(tx, ty) {
    const cx = game.player.x + game.player.w / 2;
    const cy = game.player.y + game.player.h / 2;
    return Math.hypot(tx + 0.5 - cx, ty + 0.5 - cy) <= REACH - 0.02;
  }

  for (let tick = 0; tick < MAX_TICKS; tick += 1) {
    ctrl.move = 0;
    ctrl.jump = false;
    ctrl.mine = false;
    ctrl.place = false;
    ctrl.minePressed = false;
    ctrl.placePressed = false;
    ctrl.slots = [];

    if (game.run.mode === MODE_WON || game.run.mode === MODE_LOST) break;
    if (game.run.mode !== MODE_PLAY) break;

    const p = game.player;
    const cx = Math.floor(centerX());
    const feet = feetRow();
    const ground = groundRow();

    // Walk one block sideways. Hop over a single step instead of cutting it out: a cut
    // in a surface shelf leaves a hole to fall through.
    function advance(dir) {
      const ahead = dir > 0 ? Math.floor(p.x + p.w + 0.02) : Math.floor(p.x - 0.02);
      const bFeet = game.world.get(ahead, feet);
      const bHead = game.world.get(ahead, feet - 1);
      if (bFeet === AIR && bHead === AIR) {
        ctrl.move = dir;
        return;
      }
      if (bFeet !== AIR && bHead === AIR && game.world.get(ahead, feet - 2) === AIR) {
        ctrl.move = dir;
        if (p.onGround) ctrl.jump = true;
        return;
      }
      const ty = bFeet !== AIR ? feet : feet - 1;
      if (reach(ahead, ty)) {
        aim(ahead, ty);
        ctrl.mine = true;
        return;
      }
      ctrl.move = dir;
      if (p.onGround) ctrl.jump = true;
    }

    // Move one cell toward the target at the current depth. When the floor runs out
    // (a cavern under the surface) lay a beam across the gap instead of stepping off
    // the lip; when a wall is in the way, cut it.
    function crossOrClimb(dir) {
      const ahead = dir > 0 ? Math.floor(p.x + p.w + 0.02) : Math.floor(p.x - 0.02);
      const wallA = game.world.get(ahead, feet);
      const wallB = game.world.get(ahead, feet - 1);
      if (wallA !== AIR || wallB !== AIR) {
        if (wallB !== AIR && reach(ahead, feet - 1)) {
          aim(ahead, feet - 1);
          ctrl.mine = true;
          return;
        }
        if (wallA !== AIR && reach(ahead, feet)) {
          aim(ahead, feet);
          ctrl.mine = true;
          return;
        }
        ctrl.move = dir;
        if (p.onGround) ctrl.jump = true;
        return;
      }
      if (game.world.get(ahead, feet + 1) === AIR) {
        // No floor ahead: bridge it. The place cell sits under the body box, so the
        // game accepts it even while we stand on the edge.
        ctrl.slots = [0]; // scaffold beam
        if ((game.run.inventory[8] ?? 0) > 0 && reach(ahead, feet + 1)) {
          aim(ahead, feet + 1);
          ctrl.place = true;
          ctrl.placePressed = true;
        }
        return;
      }
      ctrl.move = dir;
    }

    // Progress watchdog: if nothing about the body or the target changed for a while,
    // shift the digging column a little and keep going.
    const key = `${phase}:${index}:${Math.round(p.x * 2)}:${Math.round(p.y * 2)}:${game.run.crystals}`;
    if (key === lastKey) stuck += 1;
    else {
      stuck = 0;
      lastKey = key;
    }
    if (stuck > 60 * 6) {
      shaft += 1;
      stuck = 0;
      if (game.world.get(shaft, ground) === AIR) shaft += 1;
    }

    if (phase === 'crystals') {
      // Anything glowing within reach is the whole job: mine it.
      const near = crystals.find((c) => game.world.get(c.x, c.y) === CRYSTAL && reach(c.x, c.y));
      if (near) {
        aim(near.x, near.y);
        ctrl.mine = true;
        ctrl.minePressed = tick % 12 === 0;
      } else {
        const target = order[index];
        if (!target || game.world.get(target.x, target.y) !== CRYSTAL) {
          index += 1;
          if (index >= order.length) {
            phase = 'vault';
            shaft = 55;
          } else {
            shaft = pickShaft(world, order[index].x, order[index].y);
          }
        } else {
          const stopRow = target.y; // stand with feet on the crystal's row
          const far = Math.abs(target.x - cx) > 4;
          const underGround = feet > world.surfaceAt(cx) + 1;
          if (far && underGround) {
            // Heading for a crystal across the map while still down a shaft: travel at
            // this depth, bridging any cavern floor that runs out (a plain walk runs
            // off the lip at x≈43 and drops into the vault).
            crossOrClimb(target.x > cx ? 1 : -1);
          } else if (ground < stopRow + 1) {
            // Walk over the chosen column, then eat the floor one block at a time.
            const want = shaft + 0.5;
            const dx = want - centerX();
            if (Math.abs(dx) > 0.14) advance(Math.sign(dx));
            else {
              // Align, then mine straight down.
              const id = game.world.get(shaft, ground);
              if (id !== AIR) {
                aim(shaft, ground);
                ctrl.mine = true;
              }
            }
          } else if (cx !== target.x) {
            advance(target.x > cx ? 1 : -1);
          }
        }
      }
    } else if (phase === 'vault') {
      // Drop down the natural chimney at x=55 into the vault.
      if (Math.abs(shaft - cx) > 10) shaft = cx; // already far along: dig down here
      if (p.y < world.vault.y0 - 1) {
        const want = shaft + 0.5;
        const dx = want - centerX();
        if (Math.abs(dx) > 0.14) {
          const dir = Math.sign(dx);
          ctrl.move = dir;
          const ahead = dir > 0 ? Math.floor(p.x + p.w + 0.02) : Math.floor(p.x - 0.02);
          if (p.onGround && game.world.solid(ahead, feet)) ctrl.jump = true;
        } else {
          const id = game.world.get(shaft, ground);
          if (id !== AIR && id !== 7) {
            aim(shaft, ground);
            ctrl.mine = true;
          }
        }
      } else {
        phase = 'climb';
      }
    } else if (phase === 'climb') {
      // Walk right along the vault floor, up the permanent stair, into the shrine bay,
      // stopping left of the notch so the support can be built at arm's length.
      const shrine = world.shrine;
      // A shaft dug above the shrine drops the climber on the arch roof. Keep walking
      // until they are down on the deck (through the notch or off the arch), because the
      // support column has to be built from the platform, not from the roof.
      const aboveDeck = p.y < shrine.platformY - 3;
      if (aboveDeck || centerX() < shrine.socketX - 1.6) {
        const ahead = Math.floor(p.x + p.w + 0.02);
        const blockA = game.world.get(ahead, feet);
        const blockB = game.world.get(ahead, feet - 1);
        if (blockA !== AIR || blockB !== AIR) {
          const ty = blockA !== AIR ? feet : feet - 1;
          // Vaultstone is bedrock; everything else in the way can be cut out.
          if (game.world.get(ahead, ty) !== 7 && reach(ahead, ty)) {
            aim(ahead, ty);
            ctrl.mine = true;
          } else {
            ctrl.move = 1;
            if (p.onGround) ctrl.jump = true;
          }
        } else {
          ctrl.move = 1;
        }
      } else {
        phase = 'build';
      }
    } else if (phase === 'build') {
      // The notch only accepts a keystone with real support beneath it, so raise a
      // column of beams from the shrine platform up to the cell under the socket,
      // bottom-up so every block rests on the one below. Legal controls only.
      const shrine = world.shrine;
      // Beams first; if earlier bridges used them up, any light block stacks vertically.
      const stackSlot = (game.run.inventory[BEAM] ?? 0) > 0 ? 0 : 1;
      const stackId = stackSlot === 0 ? BEAM : GNEISS;
      ctrl.slots = [stackSlot]; // applied before the next tick's placement
      const far = centerX() > shrine.socketX - 0.7;
      const near = centerX() < shrine.socketX - 2.2;
      if (far || near) {
        ctrl.move = far ? -1 : 1;
        const ahead = ctrl.move > 0 ? Math.floor(p.x + p.w + 0.02) : Math.floor(p.x - 0.02);
        if (p.onGround && (game.world.solid(ahead, feet) || game.world.solid(ahead, feet - 1))) ctrl.jump = true;
      } else {
        let row = shrine.platformY - 1;
        while (row > shrine.socketY + 1 && game.world.get(shrine.socketX, row) !== AIR) row -= 1;
        const cell = game.world.get(shrine.socketX, row);
        if (cell === AIR && game.run.selected === stackSlot && (game.run.inventory[stackId] ?? 0) > 0 && reach(shrine.socketX, row)) {
          aim(shrine.socketX, row);
          ctrl.place = true;
          ctrl.placePressed = true;
        }
        let filled = true;
        for (let yy = shrine.platformY - 1; yy >= shrine.socketY + 1; yy -= 1) {
          if (game.world.get(shrine.socketX, yy) === AIR) filled = false;
        }
        if (filled) phase = 'keystone';
      }
    } else if (phase === 'keystone') {
      const shrine = world.shrine;
      // Line up under the notch before reaching for it: after a long walk the body can
      // coast a little, and the socket sits at the edge of arm's length.
      const want = shrine.socketX - 1.5;
      const far = centerX() > want + 0.2;
      const near = centerX() < want - 0.2;
      if (far || near) {
        ctrl.move = far ? -1 : 1;
        const ahead = ctrl.move > 0 ? Math.floor(p.x + p.w + 0.02) : Math.floor(p.x - 0.02);
        if (p.onGround && (game.world.solid(ahead, feet) || game.world.solid(ahead, feet - 1))) ctrl.jump = true;
      } else {
        ctrl.move = 0;
      }
      ctrl.slots = [BELT_KEYSTONE]; // applied before the next tick's placement
      if (
        game.run.selected === BELT_KEYSTONE &&
        game.run.inventory[KEYSTONE] > 0 &&
        reach(shrine.socketX, shrine.socketY)
      ) {
        aim(shrine.socketX, shrine.socketY);
        ctrl.place = true;
        ctrl.placePressed = true;
        placeTries += 1;
      }
    }

    game.step(STEP, ctrl);

    if (verbose && tick % 600 === 0) {
      console.log(
        `  t=${game.run.time.toFixed(0)}s phase=${phase} hp=${game.player.hp} ` +
          `pos=${game.player.x.toFixed(1)},${game.player.y.toFixed(1)} crystals=${game.run.crystals}`,
      );
    }
  }

  return {
    seed,
    won: game.run.mode === MODE_WON,
    mode: game.run.mode,
    time: game.run.time,
    hp: game.player.hp,
    crystals: game.run.crystals,
    score: Math.floor(game.run.score),
    placeTries,
    // How much of the winning build is actually carrying load: placed blocks whose
    // support distance is within their span. Zero here means the integrity twist was
    // bypassed, however the run happened to end.
    supported: game.structure ? game.structure.stableCount() : 0,
    // Stable player-built blocks inside the shrine bay itself (not the bot's earlier
    // surface bridges): this is the build the winning path used to skip entirely.
    shrineSupport: (() => {
      if (!game.structure) return 0;
      const sh = game.world.shrine;
      let n = 0;
      for (const i of game.structure.placedCells()) {
        const bx = i % game.world.width;
        const by = (i / game.world.width) | 0;
        if (bx < sh.left - 4 || bx > sh.right + 4 || by < sh.socketY || by > sh.platformY) continue;
        if (!game.structure.isFailing(bx, by)) n += 1;
      }
      return n;
    })(),
  };
}

const seeds = process.argv.slice(2).map((s) => Number.parseInt(s, 10)).filter(Number.isInteger);
const list = seeds.length ? seeds : [23, 7, 1984];
let wins = 0;
const results = [];
for (const seed of list) {
  const r = run(seed, process.env.VERBOSE === '1');
  if (r.won) wins += 1;
  results.push(r);
  console.log(
    `${r.won ? 'WIN ' : 'LOSS'} seed=${r.seed} time=${r.time.toFixed(1)}s hp=${r.hp}/5 ` +
      `crystals=${r.crystals}/3 score=${r.score} supported=${r.supported} shrine_support=${r.shrineSupport} place_tries=${r.placeTries} mode=${r.mode}`,
  );
}
console.log(`\n${wins}/${results.length} WIN  ·  under 300s: ${results.filter((r) => r.won && r.time < 300).length}/${results.length}`);
process.exit(wins === results.length ? 0 : 1);
