// KEYSTONE — boot and the one loop. Input is read once a frame, the world advances in
// fixed 1/60 s steps and the renderer paints it. ?seed=N fixes the world; ?shot=start,
// play, arch or end stages a screenshot scene, paints twice and sets window.__shotReady.
import { STEP, TILE } from './config.js';
import { createAudio } from './audio.js';
import { createGame, MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const game = createGame(seed);
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const audio = createAudio();
game.setAudio(audio);
game.setView(renderer.view().w, renderer.view().h);
window.__keystone = game;
document.title = `KEYSTONE — seed ${seed}`;

function restart() {
  game.reset();
  game.startRun();
  game.setView(renderer.view().w, renderer.view().h);
}

function runShot(name) {
  game.setView(renderer.view().w, renderer.view().h);
  stageShot(name, game);
  if (game.run.mode === MODE_PLAY) {
    game.senseCrystals();
    // Aim at whatever the scene is about: the shrine notch or the ready block.
    const sh = game.world.shrine;
    const focus = name === 'end' ? { x: sh.socketX, y: sh.socketY } : { x: Math.floor(game.player.x) + 3, y: Math.floor(game.player.y) + 2 };
    game.hover = { x: focus.x, y: focus.y, dist: 2.4, id: game.world.get(focus.x, focus.y) };
  }
  let painted = 0;
  function paint() {
    renderer.draw(game);
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let accumulator = 0;
  let last = performance.now();
  game.setView(renderer.view().w, renderer.view().h);

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    game.setView(renderer.view().w, renderer.view().h);

    const actions = input.read();
    const run = game.run;
    window.__keystoneMode = run.mode;
    window.__keystoneScore = run.score;

    if (actions.confirm || actions.restart || actions.minePressed) audio.unlock();
    if (actions.overlay && run.mode !== MODE_TITLE) run.overlay = !run.overlay;
    if (actions.slots.length) game.selectSlot(actions.slots);
    if (run.mode === MODE_TITLE && (actions.confirm || actions.minePressed)) {
      game.startRun();
      accumulator = 0;
    } else if ((run.mode === MODE_WON || run.mode === MODE_LOST) && (actions.confirm || actions.restart)) {
      restart();
      accumulator = 0;
    } else if (run.mode === MODE_PLAY && (actions.pause || actions.restart)) {
      if (actions.restart) restart();
      else run.mode = MODE_PAUSED;
      accumulator = 0;
    } else if (run.mode === MODE_PAUSED && (actions.pause || actions.confirm)) {
      run.mode = MODE_PLAY;
      accumulator = 0;
    }

    const canAct = game.run.mode === MODE_PLAY;
    // A backgrounded tab hands back one huge delta. The accumulator is already clamped
    // per frame; the step count is capped too so a slow machine cannot fall into a
    // spiral of catch-up steps it will never finish.
    let steps = 0;
    while (accumulator >= STEP && steps < 8) {
      steps += 1;
      game.step(STEP, {
        move: canAct ? actions.move : 0,
        jump: canAct ? actions.jump : false,
        mine: canAct ? actions.mine : false,
        place: canAct ? actions.place : false,
        minePressed: actions.minePressed,
        placePressed: actions.placePressed,
        slots: [],
        overlay: false,
        mouse: game.run.mode === MODE_TITLE ? null : input.mouse,
      });
      accumulator -= STEP;
    }
    if (steps >= 8) accumulator = 0;
    renderer.draw(game);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.run.mode === MODE_PLAY) game.run.mode = MODE_PAUSED;
  });
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
