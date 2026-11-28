// KEYSTONE — the hands. Keyboard on the left, mouse on the right: the canvas is the
// whole window, so a mouse position is stored in CSS pixels and converted to tiles by
// the loop with the camera it just drew. Queued presses last one frame, never longer.
export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, inside: false };
  const queued = { mine: false, place: false, slots: [], overlay: false, confirm: false, pause: false, restart: false };
  let mineHeld = false;
  let placeHeld = false;

  const down = (event) => {
    if (event.repeat) {
      if (event.code === 'Space') event.preventDefault();
      return;
    }
    keys.add(event.code);
    if (event.code === 'KeyH') queued.overlay = true;
    if (event.code === 'Escape') queued.pause = true;
    if (event.code === 'KeyR') queued.restart = true;
    // Q/E step the belt too, so the game is playable without a wheel or a number row.
    if (event.code === 'KeyQ') queued.slots.push('prev');
    if (event.code === 'KeyE') queued.slots.push('next');
    if (event.code === 'Enter' || event.code === 'NumpadEnter') queued.confirm = true;
    if (/^Digit[1-9]$/.test(event.code)) queued.slots.push(Number(event.code.slice(5)) - 1);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
  };
  const up = (event) => {
    keys.delete(event.code);
  };
  const move = (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = event.clientX - rect.left;
    mouse.y = event.clientY - rect.top;
    mouse.inside = true;
  };
  const leave = () => {
    mouse.inside = false;
    mineHeld = false;
    placeHeld = false;
  };
  const press = (event) => {
    if (event.button === 0) {
      mineHeld = true;
      queued.mine = true;
      queued.confirm = true;
    }
    if (event.button === 2) {
      placeHeld = true;
      queued.place = true;
    }
  };
  const release = (event) => {
    if (event.button === 0) mineHeld = false;
    if (event.button === 2) placeHeld = false;
  };
  const wheel = (event) => {
    event.preventDefault();
    queued.slots.push(event.deltaY > 0 ? 'next' : 'prev');
  };
  const blur = () => {
    keys.clear();
    mineHeld = false;
    placeHeld = false;
  };

  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('mousemove', move);
  canvas.addEventListener('mouseleave', leave);
  canvas.addEventListener('mousedown', press);
  window.addEventListener('mouseup', release);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('wheel', wheel, { passive: false });
  window.addEventListener('blur', blur);

  return {
    mouse,
    keys,
    read() {
      const moveAxis = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
      const jump = keys.has('KeyW') || keys.has('Space') || keys.has('ArrowUp');
      const out = {
        move: moveAxis,
        jump,
        mine: mineHeld,
        place: placeHeld,
        minePressed: queued.mine,
        placePressed: queued.place,
        slots: queued.slots.slice(),
        overlay: queued.overlay,
        confirm: queued.confirm,
        pause: queued.pause,
        restart: queued.restart,
      };
      queued.mine = false;
      queued.place = false;
      queued.slots.length = 0;
      queued.overlay = false;
      queued.confirm = false;
      queued.pause = false;
      queued.restart = false;
      return out;
    },
  };
}
