// KEYSTONE — the scenes behind ?shot=. A shot starts a fresh world from the seed and
// builds/plays it forward with the real rules, so the same seed always gives the same
// frame. These are poses of the actual game, never a separate renderer.
import { AIR, BEAM, CRYSTAL, GNEISS, KEYSTONE, TILE } from './config.js';
import { MODE_PLAY, MODE_TITLE } from './game.js';

function carve(game, x0, y0, w, h) {
  for (let y = y0; y < y0 + h; y += 1) {
    for (let x = x0; x < x0 + w; x += 1) {
      if (game.world.get(x, y) !== AIR) {
        game.world.set(x, y, AIR);
        game.world.setPlaced(x, y, false);
      }
    }
  }
}

function put(game, x, y, id) {
  if (!game.world.inside(x, y)) return;
  game.world.set(x, y, id);
  game.world.setPlaced(x, y, true);
}

function stand(game, x, y) {
  game.player.x = x;
  game.player.y = y - game.player.h;
  game.player.vx = 0;
  game.player.vy = 0;
  game.player.hp = 5;
}

function aim(game, x, y, dist = 2.6) {
  game.hover = { x, y, dist, id: game.world.get(x, y) };
}

export function stageShot(name, game) {
  game.reset();
  if (name === 'start' || name === 'title') {
    game.run.mode = MODE_TITLE;
    return;
  }
  game.run.mode = MODE_PLAY;

  if (name === 'play') {
    // A deep tunnel with one crystal pocket at its face and a strut holding the roof:
    // the moment before the third crystal, mid-run, with the belt and HUD in shot.
    const sx = 100;
    const sy = 46;
    carve(game, sx - 7, sy - 2, 16, 5);
    put(game, sx + 5, sy + 1, CRYSTAL);
    for (let k = 0; k < 4; k += 1) put(game, sx - 6, sy - 1 + k, BEAM);
    put(game, sx - 5, sy - 1, BEAM);
    put(game, sx - 4, sy - 1, BEAM);
    stand(game, sx, sy + 2);
    game.run.crystals = 2;
    game.run.inventory[GNEISS] = 7;
    game.run.inventory[BEAM] = 19;
    game.run.message = 'the last crystal is right there';
    game.run.messageTimer = 3;
    game.run.maxDepth = 40;
    game.run.maxHeight = 1;
    game.run.score = 640;
    game.run.overlay = false;
    game.cam.x = (sx + 1) * TILE - game.view.w / 2;
    game.cam.y = (sy - 1) * TILE - game.view.h / 2;
    aim(game, sx + 5, sy + 1, 4.8);
    game.rebuildStructure();
    return;
  }

  if (name === 'arch') {
    const sx = 58;
    const sy = game.world.surfaceAt(sx);
    carve(game, sx - 17, sy - 22, 36, 21); // clear the air, keep the ground row at sy
    // Two piers of different heights, joined by a stepped arch.
    for (let k = 0; k < 14; k += 1) {
      put(game, sx - 7, sy - 1 - k, GNEISS);
      put(game, sx - 6, sy - 1 - k, GNEISS);
    }
    for (let k = 0; k < 11; k += 1) {
      put(game, sx + 6, sy - 1 - k, GNEISS);
      put(game, sx + 7, sy - 1 - k, GNEISS);
    }
    for (let i = 0; i <= 14; i += 1) {
      const row = 14 + Math.round(3.4 * Math.sin((Math.PI * i) / 14));
      put(game, sx - 7 + i, sy - row, BEAM);
      if (i > 2 && i < 12) put(game, sx - 7 + i, sy - row + 1, BEAM);
    }
    // A stone spur off the right pier, one block past its span: this is the block
    // that sags, cracks red under the overlay, and is about to come down.
    for (let i = 0; i < 7; i += 1) put(game, sx + 8 + i, sy - 7, GNEISS);
    // A second, shorter beam spur that is still holding.
    for (let i = 0; i < 5; i += 1) put(game, sx - 8 - i, sy - 4, BEAM);
    stand(game, sx - 3, sy - 15);
    game.run.crystals = 2;
    game.run.overlay = true;
    game.run.message = 'overlay on: red is past the span';
    game.run.messageTimer = 4;
    game.run.maxDepth = 38;
    game.run.maxHeight = 15;
    game.run.score = 1480;
    game.rebuildStructure();
    game.collapseTimers.clear();
    game.cam.x = (sx + 1) * TILE - game.view.w / 2;
    game.cam.y = (sy - 10) * TILE - game.view.h / 2;
    aim(game, sx + 12, sy - 7, 4.2);
    return;
  }

  if (name === 'end' || name === 'win') {
    const sh = game.world.shrine;
    game.run.crystals = 3;
    game.run.inventory[KEYSTONE] = 1;
    game.run.overlay = false;
    game.run.maxDepth = 64;
    game.run.maxHeight = 3;
    game.run.time = 142.4;
    // The shrine as it is in play: permanent vaultstone stair, open doors, the notch
    // overhead and the light column rising out of it.
    stand(game, sh.socketX - 2, sh.platformY);
    game.cam.x = sh.socketX * TILE - game.view.w / 2;
    game.cam.y = (sh.socketY + 2) * TILE - game.view.h / 2;
    if (name === 'win') {
      put(game, sh.socketX, sh.socketY, KEYSTONE);
      game.win();
      return;
    }
    game.run.message = 'set the keystone in the notch';
    game.run.messageTimer = 6;
    game.run.score = 2380;
    aim(game, sh.socketX, sh.socketY, 2.2);
    return;
  }

  stand(game, game.world.spawn.x, game.world.spawn.y);
  game.cam.x = game.player.x * TILE - game.view.w / 2;
  game.cam.y = game.player.y * TILE - game.view.h / 2;
}
